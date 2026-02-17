// ============================================================
// Space Forager — Adaptive Procedures
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.initAdaptiveState = function() {
    S.adaptiveState = null;
    var phase = Game.getCurrentPhase();
    if (!phase || !phase.adaptive) return;
    var cfg = phase.adaptive;
    S.adaptiveState = {
      referenceZone: cfg.referenceZone,
      adjustableZone: cfg.adjustableZone,
      adjustParameter: cfg.adjustParameter,
      currentValue: cfg.startValue,
      lowerBound: cfg.minValue,
      upperBound: cfg.maxValue,
      stepRule: cfg.stepRule,
      trialsPerStep: cfg.trialsPerStep,
      referenceChoices: 0,
      adjustableChoices: 0,
      totalChoicesInStep: 0,
      stepHistory: [{ value: cfg.startValue, referenceCount: 0, adjustableCount: 0 }],
      reversals: 0,
      lastDirection: null,
    };
    Game.applyAdaptiveValue(cfg.startValue);
  };

  Game.applyAdaptiveValue = function(value) {
    if (!S.adaptiveState) return;
    var phase = Game.getCurrentPhase();
    if (!phase) return;
    var zone = phase.zones[S.adaptiveState.adjustableZone];
    if (zone) {
      zone[S.adaptiveState.adjustParameter] = value;
    }
  };

  Game.processAdaptiveChoice = function(zone) {
    if (!S.adaptiveState) return;
    if (zone !== S.adaptiveState.referenceZone && zone !== S.adaptiveState.adjustableZone) return;

    if (zone === S.adaptiveState.referenceZone) {
      S.adaptiveState.referenceChoices++;
    } else {
      S.adaptiveState.adjustableChoices++;
    }
    S.adaptiveState.totalChoicesInStep++;

    if (S.adaptiveState.totalChoicesInStep >= S.adaptiveState.trialsPerStep) {
      var prefersAdjustable = S.adaptiveState.adjustableChoices > S.adaptiveState.referenceChoices;

      if (S.adaptiveState.stepRule === 'bisection') {
        if (prefersAdjustable) {
          S.adaptiveState.upperBound = S.adaptiveState.currentValue;
        } else {
          S.adaptiveState.lowerBound = S.adaptiveState.currentValue;
        }
        S.adaptiveState.currentValue = (S.adaptiveState.lowerBound + S.adaptiveState.upperBound) / 2;
      } else {
        var step = (S.adaptiveState.upperBound - S.adaptiveState.lowerBound) / (4 + S.adaptiveState.reversals);
        var direction = prefersAdjustable ? 'down' : 'up';
        if (S.adaptiveState.lastDirection && direction !== S.adaptiveState.lastDirection) {
          S.adaptiveState.reversals++;
        }
        S.adaptiveState.lastDirection = direction;
        if (prefersAdjustable) {
          S.adaptiveState.currentValue = Math.max(S.adaptiveState.lowerBound,
            S.adaptiveState.currentValue - step);
        } else {
          S.adaptiveState.currentValue = Math.min(S.adaptiveState.upperBound,
            S.adaptiveState.currentValue + step);
        }
      }

      S.adaptiveState.currentValue = Math.round(S.adaptiveState.currentValue * 100) / 100;

      Game.applyAdaptiveValue(S.adaptiveState.currentValue);

      Game.logEvent('adaptive_adjust', null, 0, 'adjust', S.adaptiveState.currentValue);

      S.adaptiveState.stepHistory.push({
        value: S.adaptiveState.currentValue,
        referenceCount: S.adaptiveState.referenceChoices,
        adjustableCount: S.adaptiveState.adjustableChoices,
      });
      S.adaptiveState.referenceChoices = 0;
      S.adaptiveState.adjustableChoices = 0;
      S.adaptiveState.totalChoicesInStep = 0;
    }
  };

})(window.Game);
