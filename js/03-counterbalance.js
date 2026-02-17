// ============================================================
// Space Forager — Counterbalancing
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.hashToInt = function(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  };

  Game.resolvePhaseOrder = function() {
    var order = CONFIG.game.phaseOrder || 'sequential';
    var phases = CONFIG.phases.slice();

    if (order === 'sequential') {
      S.resolvedPhaseOrder = phases;
      S.conditionId = 'seq';
      return;
    }

    // Find baseline phase (always first)
    var baselineIndex = -1;
    for (var i = 0; i < phases.length; i++) {
      if (phases[i].id === 'baseline') { baselineIndex = i; break; }
    }

    var baseline = baselineIndex >= 0 ? phases.splice(baselineIndex, 1)[0] : null;

    if (order === 'random') {
      // Fisher-Yates shuffle
      for (var i = phases.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = phases[i];
        phases[i] = phases[j];
        phases[j] = tmp;
      }
      S.conditionId = 'rnd_' + Date.now();
    } else if (order === 'latin_square') {
      var pid = S.prolificPid || S.participantId;
      var row = Game.hashToInt(pid) % phases.length;
      var rotated = [];
      for (var i = 0; i < phases.length; i++) {
        rotated.push(phases[(i + row) % phases.length]);
      }
      phases.length = 0;
      phases.push.apply(phases, rotated);
      S.conditionId = 'lat_' + row;
    }

    if (baseline) {
      phases.unshift(baseline);
    }
    S.resolvedPhaseOrder = phases;
  };

  Game.getPhases = function() {
    if (S.resolvedPhaseOrder && S.resolvedPhaseOrder.length > 0) {
      return S.resolvedPhaseOrder;
    }
    return CONFIG.phases;
  };

})(window.Game);
