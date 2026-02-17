// ============================================================
// Space Forager — Game Mechanics (Travel & Mining)
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  // --- Zone travel ---
  Game.travelToZone = function(zone) {
    var now = Game.gameTime();

    // Log exit from current zone
    if (S.currentZone) {
      S.zoneTimeAccum[S.currentZone] = (S.zoneTimeAccum[S.currentZone] || 0) + (now - (S.zoneEntryTime[S.currentZone] || now));
    }

    // Travel cost
    if (CONFIG.game.travelCost > 0 && S.currentZone) {
      S.score -= CONFIG.game.travelCost;
      Game.updateScore();
      Game.addFloater(S.ship.x, S.ship.y - 20, '-' + CONFIG.game.travelCost + ' (fuel)', '#ff8800');
      Game.logEvent('travel_cost', zone, 0, 'loss', CONFIG.game.travelCost);
    }

    var layout = CONFIG.zoneLayout[zone];
    S.ship.fromX = S.ship.x;
    S.ship.fromY = S.ship.y;
    S.ship.targetX = layout.x;
    S.ship.targetY = layout.y;
    S.ship.traveling = true;
    S.ship.travelStart = now;
    S.ship.travelDur = CONFIG.game.travelDuration;

    Game.logEvent('zone_switch', zone, 0, 'none', 0);

    // Adaptive procedure: count zone entry as a choice
    if (S.adaptiveState) {
      Game.processAdaptiveChoice(zone);
    }

    // After travel completes, set current zone
    setTimeout(function() {
      S.ship.traveling = false;
      S.ship.x = S.ship.targetX;
      S.ship.y = S.ship.targetY;
      S.currentZone = zone;
      S.zoneEntryTime[zone] = Game.gameTime();
    }, CONFIG.game.travelDuration * 1000);
  };

  // --- Mining helpers ---
  function _checkHazard(props, zone, mx, my) {
    if (props.hazard > 0 && Math.random() < props.hazard) {
      var lossAmt = Math.abs(props.reward);
      S.score -= lossAmt;
      Game.updateScore();
      Game.addFloater(mx, my, '-' + lossAmt, '#ff4444');
      Game.logEvent('hazard', zone, props.reward, 'loss', lossAmt);
      return true;
    }
    return false;
  }

  function _checkProbability(props, zone, mx, my) {
    if (Math.random() > props.probability) {
      Game.addFloater(mx, my, 'Miss!', '#888');
      Game.logEvent('harvest', zone, props.reward, 'nothing', 0);
      return true;
    }
    return false;
  }

  function _checkScheduleGate(props, zone, mx, my) {
    if (!props.schedule || !S.scheduleState[zone]) return false;
    var ss = S.scheduleState[zone];
    var schedType = props.schedule.type;
    if (schedType === 'VI' || schedType === 'FI') {
      if (!ss.armed) {
        Game.addFloater(mx, my, 'No ore...', '#888');
        Game.logEvent('harvest', zone, props.reward, 'schedule_miss', 0);
        return true;
      }
      ss.armed = false;
      if (schedType === 'VI') {
        ss.nextArmTime = Game.gameTime() + Game.exponentialInterval(props.schedule.value);
      } else {
        ss.nextArmTime = Game.gameTime() + props.schedule.value;
      }
    } else if (schedType === 'VR' || schedType === 'FR') {
      ss.harvestCount++;
      if (ss.harvestCount < ss.nextTarget) {
        Game.addFloater(mx, my, 'No ore...', '#888');
        Game.logEvent('harvest', zone, props.reward, 'schedule_miss', 0);
        return true;
      }
      ss.harvestCount = 0;
      if (schedType === 'VR') {
        ss.nextTarget = Game.geometricRatio(props.schedule.value);
      } else {
        ss.nextTarget = props.schedule.value;
      }
    }
    return false;
  }

  function _getDepletionMultiplier(props, zone) {
    if (!props.depletion || !S.depletionState[zone]) return 1.0;
    var mult = S.depletionState[zone].multiplier;
    S.depletionState[zone].multiplier = Math.max(
      props.depletion.floor,
      S.depletionState[zone].multiplier - props.depletion.rate
    );
    return mult;
  }

  function _deliverReward(props, zone, mx, my, depletionMult) {
    var phase = Game.getCurrentPhase();
    var rawReward = Math.abs(props.reward);
    var rewardAmt = Math.max(1, Math.round(rawReward * depletionMult));
    var isLossPhase = phase && phase.id === 'loss';
    var now = Game.gameTime();

    if (props.delay > 0) {
      Game.addFloater(mx, my, (isLossPhase ? '-' : '+') + rewardAmt + ' (' + props.delay + 's)', isLossPhase ? '#ff8800' : '#ffcc00');
      S.pendingRewards.push({
        deliverAt: now + props.delay,
        amount: isLossPhase ? -rewardAmt : rewardAmt,
        zone: zone,
      });
      Game.logEvent('harvest', zone, props.reward, 'pending', isLossPhase ? -rewardAmt : rewardAmt);
    } else {
      if (isLossPhase) {
        S.score -= rewardAmt;
        Game.addFloater(mx, my, '-' + rewardAmt, '#ff4444');
        Game.logEvent('harvest', zone, props.reward, 'loss', rewardAmt);
      } else {
        S.score += rewardAmt;
        Game.addFloater(mx, my, '+' + rewardAmt, '#44ff44');
        Game.logEvent('harvest', zone, props.reward, 'gain', rewardAmt);
      }
      Game.updateScore();
    }
  }

  // --- Mining (decomposed pipeline) ---
  Game.mineAsteroid = function(ast, zone, mx, my) {
    var now = Game.gameTime();
    if (now - S.lastMineTime < CONFIG.game.miningCooldown) return;
    S.lastMineTime = now;

    var props = Game.getZoneProps(zone);
    if (!props) return;

    ast.alive = false;
    ast.respawnAt = now + CONFIG.game.asteroidRespawnTime;

    if (_checkHazard(props, zone, mx, my)) return;
    if (_checkProbability(props, zone, mx, my)) return;
    if (_checkScheduleGate(props, zone, mx, my)) return;

    var depletionMult = _getDepletionMultiplier(props, zone);
    _deliverReward(props, zone, mx, my, depletionMult);
  };

})(window.Game);
