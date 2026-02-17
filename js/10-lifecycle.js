// ============================================================
// Space Forager — Game Lifecycle
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.init = function() {
    // Populate DOM refs
    Game.dom.canvas = document.getElementById('canvas');
    Game.dom.ctx = Game.dom.canvas.getContext('2d');
    Game.dom.hud = document.getElementById('hud');
    Game.dom.scoreVal = document.getElementById('score-val');
    Game.dom.phaseLabel = document.getElementById('phase-label');
    Game.dom.timerVal = document.getElementById('timer-val');
    Game.dom.startScreen = document.getElementById('start-screen');
    Game.dom.endScreen = document.getElementById('end-screen');
    Game.dom.finalScoreEl = document.getElementById('final-score');
    Game.dom.uploadStatus = document.getElementById('upload-status');
    Game.dom.btnStart = document.getElementById('btn-start');
    Game.dom.btnFinish = document.getElementById('btn-finish');
    Game.dom.narrativeOverlay = document.getElementById('narrative-overlay');
    Game.dom.narrativeTitle = document.getElementById('narrative-title');
    Game.dom.narrativeText = document.getElementById('narrative-text');
    Game.dom.zoneTooltip = document.getElementById('zone-tooltip');

    S.participantId = Game.uuid();
    S.prolificPid = Game.getUrlParam(CONFIG.prolific.pidParam);
    S.studyId = Game.getUrlParam(CONFIG.prolific.studyParam);
    S.sessionId = Game.getUrlParam(CONFIG.prolific.sessionParam);

    // Generate stars
    S.stars = [];
    for (var i = 0; i < CONFIG.game.starCount; i++) {
      S.stars.push({
        x: Math.random() * Game.dom.canvas.width,
        y: Math.random() * Game.dom.canvas.height,
        r: Math.random() * 1.5 + 0.3,
        brightness: Math.random() * 0.6 + 0.4,
        twinkleSpeed: Math.random() * 2 + 1,
      });
    }

    // Bind events
    Game.dom.btnStart.addEventListener('click', Game.startGame);
    Game.dom.btnFinish.addEventListener('click', Game.finishStudy);
    Game.dom.canvas.addEventListener('click', Game.onCanvasClick);
    Game.dom.canvas.addEventListener('mousemove', Game.onCanvasMouseMove);

    // Start render loop (for start screen background)
    requestAnimationFrame(Game.renderLoop);
  };

  Game.startGame = function() {
    Game.dom.startScreen.classList.remove('active');
    Game.dom.hud.style.display = 'flex';
    S.gameRunning = true;
    S.gameStartTime = performance.now();
    S.score = 0;
    S.currentPhaseIndex = -1;
    S.eventLog = [];
    Game.resolvePhaseOrder();
    Game.advancePhase();
  };

  Game.advancePhase = function() {
    // Finalize zone time for previous phase
    if (S.currentZone && S.currentPhaseIndex >= 0) {
      var now = Game.gameTime();
      S.zoneTimeAccum[S.currentZone] = (S.zoneTimeAccum[S.currentZone] || 0) + (now - (S.zoneEntryTime[S.currentZone] || now));
    }
    // Log zone times for completed phase
    if (S.currentPhaseIndex >= 0) {
      Game.logPhaseSummary();
    }

    S.currentPhaseIndex++;
    var phases = Game.getPhases();
    if (S.currentPhaseIndex >= phases.length) {
      Game.endGame();
      return;
    }

    var phase = phases[S.currentPhaseIndex];

    // Loss phase endowment
    if (phase.id === 'loss') {
      S.score += CONFIG.game.endowmentForLossPhase;
      Game.updateScore();
    }

    // Reset zone time tracking
    S.zoneEntryTime = {};
    S.zoneTimeAccum = { A: 0, B: 0, C: 0, D: 0 };

    // Generate asteroids for each zone
    Game.generateAsteroids();

    // Clear pending rewards from previous phase
    S.pendingRewards = [];

    // Initialize schedule, depletion, and adaptive state for new phase
    Game.initScheduleState();
    Game.initDepletionState();
    Game.initAdaptiveState();

    // Show narrative
    Game.showNarrative(phase.narrative, phase.label, function() {
      S.phaseStartTime = Game.gameTime();
      Game.dom.phaseLabel.textContent = phase.label;
      Game.logEvent('phase_change', null, 0, 'none', 0);
    });
  };

  Game.showNarrative = function(text, title, callback) {
    Game.dom.narrativeTitle.textContent = title || 'Hyperspace Jump';
    Game.dom.narrativeText.textContent = text;
    Game.dom.narrativeOverlay.classList.add('active');

    setTimeout(function() {
      Game.dom.narrativeOverlay.classList.remove('active');
      if (callback) callback();
    }, 2500);
  };

  Game.getCurrentPhase = function() {
    var phases = Game.getPhases();
    if (S.currentPhaseIndex < 0 || S.currentPhaseIndex >= phases.length) return null;
    return phases[S.currentPhaseIndex];
  };

  Game.getZoneProps = function(zoneLetter) {
    var phase = Game.getCurrentPhase();
    if (!phase) return null;
    return phase.zones[zoneLetter];
  };

  Game.update = function(dt) {
    var now = Game.gameTime();

    // Check phase timer
    var phase = Game.getCurrentPhase();
    if (phase) {
      S.phaseElapsed = now - S.phaseStartTime;
      var remaining = phase.duration - S.phaseElapsed;
      Game.dom.timerVal.textContent = Game.formatTime(Math.max(0, remaining));

      if (remaining <= 0) {
        Game.advancePhase();
        return;
      }
    }

    // Ship travel interpolation
    if (S.ship.traveling) {
      var t = (now - S.ship.travelStart) / S.ship.travelDur;
      S.ship.x = Game.lerp(S.ship.fromX, S.ship.targetX, t);
      S.ship.y = Game.lerp(S.ship.fromY, S.ship.targetY, t);
    }

    // Deliver pending rewards
    for (var i = S.pendingRewards.length - 1; i >= 0; i--) {
      if (now >= S.pendingRewards[i].deliverAt) {
        var pr = S.pendingRewards[i];
        S.score += pr.amount;
        Game.updateScore();
        var color = pr.amount >= 0 ? '#44ff44' : '#ff4444';
        var sign = pr.amount >= 0 ? '+' : '';
        Game.addFloater(S.ship.x, S.ship.y - 20, sign + pr.amount + ' (delivered)', color);
        Game.logEvent('reward_delivered', pr.zone, pr.amount, pr.amount >= 0 ? 'gain' : 'loss', Math.abs(pr.amount));
        S.pendingRewards.splice(i, 1);
      }
    }

    // Arm interval schedules (VI/FI) and depletion recovery
    if (phase) {
      for (var j = 0; j < Game.ZONES.length; j++) {
        var letter = Game.ZONES[j];
        var zoneProps = phase.zones[letter];
        if (!zoneProps) continue;

        // Arm interval schedules
        if (zoneProps.schedule) {
          var ss = S.scheduleState[letter];
          if (ss) {
            var schedType = zoneProps.schedule.type;
            if ((schedType === 'VI' || schedType === 'FI') && !ss.armed && now >= ss.nextArmTime) {
              ss.armed = true;
            }
          }
        }

        // Depletion recovery
        if (zoneProps.depletion && S.depletionState[letter]) {
          S.depletionState[letter].multiplier = Math.min(1.0,
            S.depletionState[letter].multiplier + zoneProps.depletion.recovery * dt);
        }
      }
    }

    // Respawn asteroids
    for (var k = 0; k < Game.ZONES.length; k++) {
      var letter2 = Game.ZONES[k];
      var asts = S.asteroids[letter2];
      if (!asts) continue;
      for (var m = 0; m < asts.length; m++) {
        if (!asts[m].alive && now >= asts[m].respawnAt) {
          asts[m].alive = true;
        }
      }
    }
  };

  Game.updateScore = function() {
    Game.dom.scoreVal.textContent = S.score;
  };

  Game.addFloater = function(x, y, text, color) {
    var el = document.createElement('div');
    el.className = 'floater';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.color = color;
    el.textContent = text;
    document.getElementById('game-container').appendChild(el);
    setTimeout(function() { el.remove(); }, 1000);
  };

})(window.Game);
