// ============================================================
// Space Forager — Asteroid Generation
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.generateAsteroids = function() {
    S.asteroids = {};
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      S.asteroids[letter] = [];
      for (var j = 0; j < CONFIG.game.asteroidCount; j++) {
        S.asteroids[letter].push(Game.createAsteroid(letter, j));
      }
    }
  };

  Game.createAsteroid = function(zone, index) {
    var layout = CONFIG.zoneLayout[zone];
    var halfW = layout.w / 2 - 30;
    var halfH = layout.h / 2 - 30;
    return {
      x: layout.x + (Math.random() * 2 - 1) * halfW,
      y: layout.y + (Math.random() * 2 - 1) * halfH,
      r: 10 + Math.random() * 8,
      alive: true,
      respawnAt: 0,
      rotation: Math.random() * Math.PI * 2,
      vertices: Game.generateAsteroidShape(),
    };
  };

  Game.generateAsteroidShape = function() {
    var pts = [];
    var n = 7 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var angle = (i / n) * Math.PI * 2;
      var r = 0.7 + Math.random() * 0.3;
      pts.push({ angle: angle, r: r });
    }
    return pts;
  };

})(window.Game);
