// ============================================================
// Space Forager — Schedule Helpers
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.exponentialInterval = function(mean) {
    return -mean * Math.log(1 - Math.random());
  };

  Game.geometricRatio = function(mean) {
    return Math.max(1, Math.ceil(-mean * Math.log(1 - Math.random())));
  };

  Game.initScheduleState = function() {
    S.scheduleState = {};
    var phase = Game.getCurrentPhase();
    if (!phase) return;
    var now = Game.gameTime();
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      var zone = phase.zones[letter];
      if (!zone || !zone.schedule) continue;
      var sched = zone.schedule;
      var state = { armed: false, harvestCount: 0, nextArmTime: 0, nextTarget: 0 };
      if (sched.type === 'VI') {
        state.nextArmTime = now + Game.exponentialInterval(sched.value);
      } else if (sched.type === 'FI') {
        state.nextArmTime = now + sched.value;
      } else if (sched.type === 'VR') {
        state.nextTarget = Game.geometricRatio(sched.value);
      } else if (sched.type === 'FR') {
        state.nextTarget = sched.value;
      }
      S.scheduleState[letter] = state;
    }
  };

  Game.initDepletionState = function() {
    S.depletionState = {};
    var phase = Game.getCurrentPhase();
    if (!phase) return;
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      var zone = phase.zones[letter];
      if (!zone || !zone.depletion) continue;
      S.depletionState[letter] = { multiplier: 1.0 };
    }
  };

})(window.Game);
