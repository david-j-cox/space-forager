// ============================================================
// Space Forager — Event Logging
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.logEvent = function(event, zone, rewardMag, outcome, outcomeAmount) {
    var phase = Game.getCurrentPhase();
    var zoneProps = zone ? Game.getZoneProps(zone) : null;
    var entry = {
      participantId: S.participantId,
      prolificPid: S.prolificPid,
      event: event,
      phase: phase ? phase.id : 'none',
      zone: zone || 'none',
      timestamp: Date.now(),
      gameTime: parseFloat(Game.gameTime().toFixed(2)),
      rewardMagnitude: zoneProps ? zoneProps.reward : 0,
      rewardDelay: zoneProps ? zoneProps.delay : 0,
      rewardProbability: zoneProps ? zoneProps.probability : 0,
      hazardRate: zoneProps ? zoneProps.hazard : 0,
      outcome: outcome || 'none',
      outcomeAmount: outcomeAmount || 0,
      score: S.score,
      shipX: Math.round(S.ship.x),
      shipY: Math.round(S.ship.y),
      scheduleType: zoneProps && zoneProps.schedule ? zoneProps.schedule.type : 'none',
      scheduleValue: zoneProps && zoneProps.schedule ? zoneProps.schedule.value : 0,
      depletionMultiplier: zone && S.depletionState[zone] ? parseFloat(S.depletionState[zone].multiplier.toFixed(3)) : 1.0,
      conditionId: S.conditionId,
    };
    S.eventLog.push(entry);
  };

  Game.logPhaseSummary = function() {
    var phase = Game.getCurrentPhase();
    if (!phase) return;
    var summary = {
      participantId: S.participantId,
      event: 'phase_summary',
      phase: phase.id,
      timestamp: Date.now(),
      gameTime: parseFloat(Game.gameTime().toFixed(2)),
      zoneTime: {},
      score: S.score,
      conditionId: S.conditionId,
    };
    // Copy zoneTimeAccum
    for (var key in S.zoneTimeAccum) {
      if (S.zoneTimeAccum.hasOwnProperty(key)) {
        summary.zoneTime[key] = S.zoneTimeAccum[key];
      }
    }
    if (S.adaptiveState) {
      summary.adaptiveResult = {
        finalValue: S.adaptiveState.currentValue,
        stepHistory: S.adaptiveState.stepHistory.slice(),
        reversals: S.adaptiveState.reversals,
      };
    }
    S.eventLog.push(summary);
  };

})(window.Game);
