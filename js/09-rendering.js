// ============================================================
// Space Forager — Rendering
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.renderLoop = function(ts) {
    var dt = S.lastFrameTime ? (ts - S.lastFrameTime) / 1000 : 0.016;
    S.lastFrameTime = ts;

    if (S.gameRunning && !Game.dom.narrativeOverlay.classList.contains('active')) {
      Game.update(dt);
    }

    Game.draw(ts);

    requestAnimationFrame(Game.renderLoop);
  };

  Game.draw = function(ts) {
    var canvas = Game.dom.canvas;
    var ctx = Game.dom.ctx;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#080812';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    Game.drawStars(ts);

    if (S.gameRunning) {
      Game.drawZones();
      Game.drawAsteroids();
      Game.drawShip(ts);
      Game.drawPendingRewardIndicators();
    }
  };

  Game.drawStars = function(ts) {
    var ctx = Game.dom.ctx;
    var t = ts / 1000;
    for (var i = 0; i < S.stars.length; i++) {
      var star = S.stars[i];
      var b = star.brightness * (0.7 + 0.3 * Math.sin(t * star.twinkleSpeed));
      ctx.fillStyle = 'rgba(255,255,255,' + b + ')';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  Game.drawZones = function() {
    var ctx = Game.dom.ctx;
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      var layout = CONFIG.zoneLayout[letter];
      var color = CONFIG.zoneColors[letter];
      var halfW = layout.w / 2;
      var halfH = layout.h / 2;

      ctx.fillStyle = color.fill;
      ctx.fillRect(layout.x - halfW, layout.y - halfH, layout.w, layout.h);

      ctx.strokeStyle = letter === S.currentZone ? color.border : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = letter === S.currentZone ? 2 : 1;
      ctx.strokeRect(layout.x - halfW, layout.y - halfH, layout.w, layout.h);

      ctx.fillStyle = color.border;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(color.name, layout.x, layout.y - halfH + 16);

      var props = Game.getZoneProps(letter);
      if (props) {
        ctx.font = '11px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        var phase = Game.getCurrentPhase();
        var infoText = '';
        if (phase && phase.id === 'loss') {
          infoText = 'Loss: ' + Math.abs(props.reward) + ' | Risk: ' + Math.round(props.hazard * 100) + '%';
        } else {
          infoText = props.reward + 'cr';
          if (props.delay > 0) infoText += ' | ' + props.delay + 's delay';
          if (props.probability < 1) infoText += ' | ' + Math.round(props.probability * 100) + '%';
          if (props.hazard > 0) infoText += ' | ' + Math.round(props.hazard * 100) + '% hazard';
        }
        if (props.schedule) {
          infoText += ' | ' + props.schedule.type + '-' + props.schedule.value;
        }
        if (props.depletion && S.depletionState[letter]) {
          infoText += ' | ' + Math.round(S.depletionState[letter].multiplier * 100) + '% quality';
        }
        ctx.fillText(infoText, layout.x, layout.y - halfH + 30);

        // Depletion bar
        if (props.depletion && S.depletionState[letter]) {
          var barW = 60;
          var barH = 4;
          var barX = layout.x - barW / 2;
          var barY = layout.y - halfH + 34;
          var mult = S.depletionState[letter].multiplier;
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(barX, barY, barW, barH);
          ctx.fillStyle = mult > 0.5 ? 'rgba(0,200,80,0.8)' : 'rgba(255,160,0,0.8)';
          ctx.fillRect(barX, barY, barW * mult, barH);
        }
      }
    }
  };

  Game.drawAsteroids = function() {
    var ctx = Game.dom.ctx;
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      var asts = S.asteroids[letter];
      if (!asts) continue;
      var color = CONFIG.zoneColors[letter];
      for (var j = 0; j < asts.length; j++) {
        var ast = asts[j];
        if (!ast.alive) continue;

        ctx.save();
        ctx.translate(ast.x, ast.y);
        ctx.rotate(ast.rotation);

        ctx.beginPath();
        for (var k = 0; k < ast.vertices.length; k++) {
          var v = ast.vertices[k];
          var px = Math.cos(v.angle) * v.r * ast.r;
          var py = Math.sin(v.angle) * v.r * ast.r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        ctx.fillStyle = 'rgba(150,140,130,0.6)';
        ctx.fill();
        ctx.strokeStyle = color.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      }
    }
  };

  Game.drawShip = function(ts) {
    var ctx = Game.dom.ctx;
    var t = ts / 1000;
    ctx.save();
    ctx.translate(S.ship.x, S.ship.y);

    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-8, 10);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fillStyle = '#00ccff';
    ctx.fill();
    ctx.strokeStyle = '#88eeff';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (S.ship.traveling) {
      var glowSize = 4 + Math.sin(t * 15) * 2;
      ctx.beginPath();
      ctx.arc(0, 14, glowSize, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,150,0,0.7)';
      ctx.fill();
    }

    ctx.restore();
  };

  Game.drawPendingRewardIndicators = function() {
    if (S.pendingRewards.length === 0) return;
    var ctx = Game.dom.ctx;
    var canvas = Game.dom.canvas;
    var now = Game.gameTime();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    var y = canvas.height - 20;
    for (var i = Math.max(0, S.pendingRewards.length - 5); i < S.pendingRewards.length; i++) {
      var pr = S.pendingRewards[i];
      var remaining = Math.max(0, pr.deliverAt - now).toFixed(1);
      var sign = pr.amount >= 0 ? '+' : '';
      ctx.fillStyle = pr.amount >= 0 ? 'rgba(255,255,0,0.6)' : 'rgba(255,100,0,0.6)';
      ctx.fillText('Pending: ' + sign + pr.amount + ' in ' + remaining + 's', 10, y);
      y -= 16;
    }
  };

})(window.Game);
