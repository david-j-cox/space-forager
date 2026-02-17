// ============================================================
// Space Forager — Data Export & Study Completion
// ============================================================
(function(Game) {
  'use strict';
  var S = Game.state;

  Game.endGame = function() {
    // Finalize last phase zone time
    if (S.currentZone) {
      var now = Game.gameTime();
      S.zoneTimeAccum[S.currentZone] = (S.zoneTimeAccum[S.currentZone] || 0) + (now - (S.zoneEntryTime[S.currentZone] || now));
    }
    Game.logPhaseSummary();

    S.gameRunning = false;
    Game.dom.hud.style.display = 'none';
    Game.dom.finalScoreEl.textContent = S.score;
    Game.dom.endScreen.classList.add('active');

    var phases = Game.getPhases();
    var data = {
      participantId: S.participantId,
      prolificPid: S.prolificPid,
      studyId: S.studyId,
      sessionId: S.sessionId,
      conditionId: S.conditionId,
      phaseOrder: phases.map(function(p) { return p.id; }),
      startTime: new Date(S.gameStartTime).toISOString(),
      endTime: new Date().toISOString(),
      totalDuration: Game.gameTime(),
      finalScore: S.score,
      events: S.eventLog,
      config: phases,
    };

    Game.uploadToOSF(data);
  };

  Game.uploadToOSF = function(data) {
    var token = CONFIG.osf.token;
    var nodeId = CONFIG.osf.nodeId;

    if (!token || !nodeId) {
      Game.dom.uploadStatus.textContent = 'Data saved locally (no OSF credentials configured).';
      Game.downloadDataLocally(data);
      Game.dom.btnFinish.style.display = 'inline-block';
      return;
    }

    var filename = 'participant_' + S.participantId + '_' + Date.now() + '.json';
    var uploadUrl = CONFIG.osf.uploadUrl.replace('{nodeId}', nodeId) + '?kind=file&name=' + encodeURIComponent(filename);

    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });

    fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: blob,
    })
    .then(function(resp) {
      if (resp.ok || resp.status === 201) {
        Game.dom.uploadStatus.textContent = 'Data uploaded successfully!';
      } else {
        Game.dom.uploadStatus.textContent = 'Upload failed (status ' + resp.status + '). Data saved locally.';
        Game.downloadDataLocally(data);
      }
      Game.dom.btnFinish.style.display = 'inline-block';
    })
    .catch(function(err) {
      Game.dom.uploadStatus.textContent = 'Upload error. Data saved locally.';
      Game.downloadDataLocally(data);
      Game.dom.btnFinish.style.display = 'inline-block';
    });
  };

  Game.downloadDataLocally = function(data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'participant_' + S.participantId + '_' + Date.now() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  Game.finishStudy = function() {
    if (S.prolificPid && CONFIG.prolific.completionUrl) {
      window.location.href = CONFIG.prolific.completionUrl;
    } else {
      Game.dom.endScreen.querySelector('h1').textContent = 'Thank you!';
      Game.dom.uploadStatus.textContent = 'You may now close this window.';
      Game.dom.btnFinish.style.display = 'none';
    }
  };

})(window.Game);
