// ============================================================
// Space Forager — Input Handling
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.zoneAtPoint = function(mx, my) {
    for (var i = 0; i < Game.ZONES.length; i++) {
      var letter = Game.ZONES[i];
      var layout = CONFIG.zoneLayout[letter];
      var halfW = layout.w / 2;
      var halfH = layout.h / 2;
      if (mx >= layout.x - halfW && mx <= layout.x + halfW &&
          my >= layout.y - halfH && my <= layout.y + halfH) {
        return letter;
      }
    }
    return null;
  };

  Game.onCanvasClick = function(e) {
    if (!S.gameRunning) return;
    if (Game.dom.narrativeOverlay.classList.contains('active')) return;
    if (S.ship.traveling) return;

    var rect = Game.dom.canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;

    // Check if clicking an asteroid in current zone
    if (S.currentZone) {
      var asts = S.asteroids[S.currentZone];
      for (var i = 0; i < asts.length; i++) {
        var ast = asts[i];
        if (ast.alive && Game.dist(mx, my, ast.x, ast.y) < ast.r + 5) {
          Game.mineAsteroid(ast, S.currentZone, mx, my);
          return;
        }
      }
    }

    // Check if clicking a zone to travel
    var clicked = Game.zoneAtPoint(mx, my);
    if (clicked && clicked !== S.currentZone) {
      Game.travelToZone(clicked);
    }
  };

  Game.onCanvasMouseMove = function(e) {
    if (!S.gameRunning) return;
    var rect = Game.dom.canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;

    var hoveredZone = Game.zoneAtPoint(mx, my);

    if (hoveredZone) {
      var props = Game.getZoneProps(hoveredZone);
      var color = CONFIG.zoneColors[hoveredZone];
      if (props) {
        var html = '<strong style="color:' + color.border + '">' + color.name + '</strong><br>';
        var phase = Game.getCurrentPhase();
        if (phase && phase.id === 'loss') {
          html += 'Loss risk: ' + Math.round(props.hazard * 100) + '%<br>';
          html += 'Loss amount: ' + Math.abs(props.reward) + '<br>';
        } else {
          html += 'Reward: ' + props.reward + ' credits<br>';
          if (props.delay > 0) html += 'Delay: ' + props.delay + 's<br>';
          if (props.probability < 1) html += 'Chance: ' + Math.round(props.probability * 100) + '%<br>';
          if (props.hazard > 0) html += 'Hazard: ' + Math.round(props.hazard * 100) + '%<br>';
        }
        if (props.schedule) {
          html += 'Schedule: ' + props.schedule.type + '-' + props.schedule.value + '<br>';
        }
        if (props.depletion && S.depletionState[hoveredZone]) {
          html += 'Resource quality: ' + Math.round(S.depletionState[hoveredZone].multiplier * 100) + '%<br>';
        }
        Game.dom.zoneTooltip.innerHTML = html;
        Game.dom.zoneTooltip.style.display = 'block';
        Game.dom.zoneTooltip.style.left = (mx + 15) + 'px';
        Game.dom.zoneTooltip.style.top = (my + 15) + 'px';
      }
    } else {
      Game.dom.zoneTooltip.style.display = 'none';
    }
  };

})(window.Game);
