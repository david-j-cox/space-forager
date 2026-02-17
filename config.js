// ============================================================
// Space Forager — Experimental Configuration
// ============================================================

const CONFIG = {

  // ----------------------------------------------------------
  // OSF Integration
  // ----------------------------------------------------------
  osf: {
    // Personal access token (generate at https://osf.io/settings/tokens/)
    token: '',
    // OSF project node ID (the alphanumeric ID from the project URL)
    nodeId: '',
    // Upload endpoint template — do not change unless OSF API changes
    uploadUrl: 'https://files.osf.io/v1/resources/{nodeId}/providers/osfstorage/',
  },

  // ----------------------------------------------------------
  // Prolific Integration
  // ----------------------------------------------------------
  prolific: {
    // Prolific completion redirect URL
    completionUrl: 'https://app.prolific.co/submissions/complete?cc=XXXXXXX',
    // URL param names Prolific appends
    pidParam: 'PROLIFIC_PID',
    studyParam: 'STUDY_ID',
    sessionParam: 'SESSION_ID',
  },

  // ----------------------------------------------------------
  // General Game Settings
  // ----------------------------------------------------------
  game: {
    canvasWidth: 960,
    canvasHeight: 640,
    travelDuration: 1.2,        // seconds for ship to fly between zones
    asteroidCount: 6,           // asteroids per zone
    asteroidRespawnTime: 1.5,   // seconds before a mined asteroid reappears
    miningCooldown: 0.4,        // seconds between successive clicks in a zone
    starCount: 200,             // background star particles
    endowmentForLossPhase: 500, // points given at start of loss phase
    travelCost: 0,              // points deducted when switching zones
    phaseOrder: 'sequential',   // 'sequential', 'random', or 'latin_square'
  },

  // ----------------------------------------------------------
  // Phase Definitions (order = presentation order)
  // ----------------------------------------------------------
  phases: [
    {
      id: 'baseline',
      label: 'Baseline',
      duration: 180, // seconds
      narrative: 'Entering standard mining sector...',
      zones: {
        A: { reward: 10, delay: 0,   probability: 1.0, hazard: 0.0  },
        B: { reward: 10, delay: 0,   probability: 1.0, hazard: 0.0  },
        C: { reward: 10, delay: 0,   probability: 1.0, hazard: 0.0  },
        D: { reward: 10, delay: 0,   probability: 1.0, hazard: 0.0  },
      },
    },
    {
      id: 'delay',
      label: 'Delay Discounting',
      duration: 180,
      narrative: 'Hyperspace jump! Entering temporal anomaly sector...',
      zones: {
        A: { reward: 5,  delay: 0,   probability: 1.0, hazard: 0.0  },
        B: { reward: 15, delay: 3,   probability: 1.0, hazard: 0.0  },
        C: { reward: 30, delay: 8,   probability: 1.0, hazard: 0.0  },
        D: { reward: 10, delay: 1,   probability: 1.0, hazard: 0.0  },
      },
    },
    {
      id: 'probability',
      label: 'Probability Discounting',
      duration: 180,
      narrative: 'Hyperspace jump! Entering unstable nebula sector...',
      zones: {
        A: { reward: 5,  delay: 0,   probability: 1.0,  hazard: 0.0 },
        B: { reward: 15, delay: 0,   probability: 0.5,  hazard: 0.0 },
        C: { reward: 40, delay: 0,   probability: 0.25, hazard: 0.0 },
        D: { reward: 10, delay: 0,   probability: 0.75, hazard: 0.0 },
      },
    },
    {
      id: 'combined',
      label: 'Combined',
      duration: 180,
      narrative: 'Hyperspace jump! Entering deep space frontier...',
      zones: {
        A: { reward: 5,  delay: 0,   probability: 1.0,  hazard: 0.05 },
        B: { reward: 20, delay: 3,   probability: 0.6,  hazard: 0.1  },
        C: { reward: 40, delay: 6,   probability: 0.3,  hazard: 0.15 },
        D: { reward: 12, delay: 1,   probability: 0.8,  hazard: 0.05 },
      },
    },
    {
      id: 'loss',
      label: 'Loss-Framed',
      duration: 180,
      narrative: 'Hyperspace jump! WARNING: Entering hazardous territory! Shield credits deployed.',
      zones: {
        A: { reward: -3,  delay: 0,   probability: 1.0,  hazard: 0.3  },
        B: { reward: -8,  delay: 3,   probability: 0.5,  hazard: 0.5  },
        C: { reward: -15, delay: 6,   probability: 0.25, hazard: 0.7  },
        D: { reward: -5,  delay: 1,   probability: 0.75, hazard: 0.4  },
      },
    },
    // ----------------------------------------------------------
    // Matching Law — Concurrent VI schedules
    // ----------------------------------------------------------
    {
      id: 'matching',
      label: 'Resource Survey',
      duration: 180,
      narrative: 'Hyperspace jump! Entering variable-yield mining sector...',
      zones: {
        A: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 3 } },
        B: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 6 } },
        C: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 12 } },
        D: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 24 } },
      },
    },
    // ----------------------------------------------------------
    // Matching Law + Depletion — VI schedules with patch depletion
    // ----------------------------------------------------------
    {
      id: 'matching_depletion',
      label: 'Depleting Fields',
      duration: 180,
      narrative: 'Hyperspace jump! Entering resource-scarce sector — fields deplete with mining!',
      zones: {
        A: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 3 },
             depletion: { rate: 0.08, recovery: 0.03, floor: 0.1 } },
        B: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 6 },
             depletion: { rate: 0.08, recovery: 0.03, floor: 0.1 } },
        C: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 12 },
             depletion: { rate: 0.08, recovery: 0.03, floor: 0.1 } },
        D: { reward: 10, delay: 0, probability: 1.0, hazard: 0.0,
             schedule: { type: 'VI', value: 24 },
             depletion: { rate: 0.08, recovery: 0.03, floor: 0.1 } },
      },
    },
    // ----------------------------------------------------------
    // Adaptive Delay — Bisection titration for delay discounting
    // ----------------------------------------------------------
    {
      id: 'adaptive_delay',
      label: 'Temporal Calibration',
      duration: 240,
      narrative: 'Hyperspace jump! Entering calibration sector — your timing preferences are being measured...',
      adaptive: {
        referenceZone: 'A',
        adjustableZone: 'B',
        adjustParameter: 'reward',
        startValue: 50,
        minValue: 1,
        maxValue: 100,
        stepRule: 'bisection',
        trialsPerStep: 6,
      },
      zones: {
        A: { reward: 50,  delay: 0,  probability: 1.0, hazard: 0.0 },
        B: { reward: 100, delay: 10, probability: 1.0, hazard: 0.0 },
        C: { reward: 10,  delay: 0,  probability: 1.0, hazard: 0.0 },
        D: { reward: 10,  delay: 0,  probability: 1.0, hazard: 0.0 },
      },
    },
    // ----------------------------------------------------------
    // Adaptive Probability — Bisection titration for probability discounting
    // ----------------------------------------------------------
    {
      id: 'adaptive_probability',
      label: 'Risk Calibration',
      duration: 240,
      narrative: 'Hyperspace jump! Entering calibration sector — your risk preferences are being measured...',
      adaptive: {
        referenceZone: 'A',
        adjustableZone: 'B',
        adjustParameter: 'reward',
        startValue: 50,
        minValue: 1,
        maxValue: 100,
        stepRule: 'bisection',
        trialsPerStep: 6,
      },
      zones: {
        A: { reward: 50,  delay: 0, probability: 1.0,  hazard: 0.0 },
        B: { reward: 100, delay: 0, probability: 0.25, hazard: 0.0 },
        C: { reward: 10,  delay: 0, probability: 1.0,  hazard: 0.0 },
        D: { reward: 10,  delay: 0, probability: 1.0,  hazard: 0.0 },
      },
    },
  ],

  // ----------------------------------------------------------
  // Zone Visual Properties
  // ----------------------------------------------------------
  zoneColors: {
    A: { fill: 'rgba(0,180,255,0.12)',  border: '#00b4ff', name: 'Blue Sector'   },
    B: { fill: 'rgba(255,160,0,0.12)',  border: '#ffa000', name: 'Orange Sector' },
    C: { fill: 'rgba(180,0,255,0.12)',  border: '#b400ff', name: 'Purple Sector' },
    D: { fill: 'rgba(0,255,120,0.12)',  border: '#00ff78', name: 'Green Sector'  },
  },

  // ----------------------------------------------------------
  // Zone Layout (x, y = center; w, h = size) — in canvas coords
  // ----------------------------------------------------------
  zoneLayout: {
    A: { x: 180, y: 180, w: 280, h: 220 },
    B: { x: 780, y: 180, w: 280, h: 220 },
    C: { x: 180, y: 460, w: 280, h: 220 },
    D: { x: 780, y: 460, w: 280, h: 220 },
  },
};
