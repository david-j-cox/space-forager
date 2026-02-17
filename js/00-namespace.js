// ============================================================
// Space Forager — Namespace & State
// ============================================================
(function() {
  'use strict';

  var Game = window.Game = {};

  Game.ZONES = ['A', 'B', 'C', 'D'];

  Game.dom = {};

  Game.state = {};

  Game.initialState = function() {
    return {
      participantId: '',
      prolificPid: '',
      studyId: '',
      sessionId: '',

      gameRunning: false,
      gameStartTime: 0,
      score: 0,
      currentPhaseIndex: -1,
      phaseStartTime: 0,
      phaseElapsed: 0,

      ship: { x: 480, y: 320, targetX: 480, targetY: 320, traveling: false, travelStart: 0, travelDur: 0, fromX: 0, fromY: 0 },
      currentZone: null,

      asteroids: {},
      lastMineTime: 0,

      pendingRewards: [],

      stars: [],

      eventLog: [],

      zoneEntryTime: {},
      zoneTimeAccum: {},

      lastFrameTime: 0,

      floaters: [],

      scheduleState: {},

      depletionState: {},

      adaptiveState: null,

      conditionId: '',
      resolvedPhaseOrder: [],
    };
  };

  // Initialize state with defaults
  var defaults = Game.initialState();
  for (var key in defaults) {
    if (defaults.hasOwnProperty(key)) {
      Game.state[key] = defaults[key];
    }
  }

})();
