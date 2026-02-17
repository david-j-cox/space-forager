// ============================================================
// Space Forager — Utility Functions
// ============================================================
(function(Game) {
  'use strict';

  Game.uuid = function() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  };

  Game.getUrlParam = function(name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name) || '';
  };

  Game.gameTime = function() {
    return (performance.now() - Game.state.gameStartTime) / 1000;
  };

  Game.formatTime = function(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  };

  Game.lerp = function(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  };

  Game.dist = function(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  };

})(window.Game);
