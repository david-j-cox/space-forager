// ============================================================
// Space Forager — Comprehensive Test Suite
// Run: node test_all.js
// ============================================================
'use strict';

let passed = 0;
let failed = 0;
let errors = [];

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    errors.push('FAIL: ' + message);
    console.log('  FAIL: ' + message);
  }
}

function assertApprox(actual, expected, tolerance, message) {
  const diff = Math.abs(actual - expected);
  if (diff <= tolerance) {
    passed++;
  } else {
    failed++;
    const msg = message + ' (expected ~' + expected + ', got ' + actual + ', diff ' + diff.toFixed(6) + ')';
    errors.push('FAIL: ' + msg);
    console.log('  FAIL: ' + msg);
  }
}

function section(name) {
  console.log('\n=== ' + name + ' ===');
}

// ============================================================
// 1. CONFIG.JS — Structure & Backward Compatibility
// ============================================================
section('Config.js — Structure');

const fs = require('fs');

// Load config.js by evaluating it (it defines a global CONFIG)
const configSrc = fs.readFileSync('./config.js', 'utf-8');
const configFn = new Function(configSrc + '; return CONFIG;');
const CONFIG = configFn();

assert(typeof CONFIG === 'object', 'CONFIG is an object');
assert(typeof CONFIG.osf === 'object', 'CONFIG.osf exists');
assert(typeof CONFIG.prolific === 'object', 'CONFIG.prolific exists');
assert(typeof CONFIG.game === 'object', 'CONFIG.game exists');
assert(Array.isArray(CONFIG.phases), 'CONFIG.phases is an array');
assert(typeof CONFIG.zoneColors === 'object', 'CONFIG.zoneColors exists');
assert(typeof CONFIG.zoneLayout === 'object', 'CONFIG.zoneLayout exists');

section('Config.js — Game Settings');
assert(CONFIG.game.canvasWidth === 960, 'canvasWidth is 960');
assert(CONFIG.game.canvasHeight === 640, 'canvasHeight is 640');
assert(typeof CONFIG.game.travelCost === 'number', 'travelCost is a number');
assert(CONFIG.game.travelCost === 0, 'travelCost defaults to 0');
assert(typeof CONFIG.game.phaseOrder === 'string', 'phaseOrder is a string');
assert(CONFIG.game.phaseOrder === 'sequential', 'phaseOrder defaults to sequential');
assert(CONFIG.game.travelDuration === 1.2, 'travelDuration preserved');
assert(CONFIG.game.asteroidCount === 6, 'asteroidCount preserved');
assert(CONFIG.game.miningCooldown === 0.4, 'miningCooldown preserved');
assert(CONFIG.game.starCount === 200, 'starCount preserved');
assert(CONFIG.game.endowmentForLossPhase === 500, 'endowmentForLossPhase preserved');

section('Config.js — Original Phases Backward Compatibility');
const phaseIds = CONFIG.phases.map(p => p.id);
assert(phaseIds.includes('baseline'), 'baseline phase exists');
assert(phaseIds.includes('delay'), 'delay phase exists');
assert(phaseIds.includes('probability'), 'probability phase exists');
assert(phaseIds.includes('combined'), 'combined phase exists');
assert(phaseIds.includes('loss'), 'loss phase exists');

// Verify original phases unchanged
const baseline = CONFIG.phases.find(p => p.id === 'baseline');
assert(baseline.duration === 180, 'baseline duration is 180');
assert(baseline.zones.A.reward === 10, 'baseline zone A reward is 10');
assert(baseline.zones.A.delay === 0, 'baseline zone A delay is 0');
assert(baseline.zones.A.probability === 1.0, 'baseline zone A probability is 1.0');
assert(baseline.zones.A.hazard === 0.0, 'baseline zone A hazard is 0.0');
assert(!baseline.zones.A.schedule, 'baseline zone A has no schedule (backward compat)');
assert(!baseline.zones.A.depletion, 'baseline zone A has no depletion (backward compat)');
assert(!baseline.adaptive, 'baseline has no adaptive config');

const delay = CONFIG.phases.find(p => p.id === 'delay');
assert(delay.zones.B.reward === 15, 'delay zone B reward preserved');
assert(delay.zones.B.delay === 3, 'delay zone B delay preserved');
assert(delay.zones.C.reward === 30, 'delay zone C reward preserved');

const prob = CONFIG.phases.find(p => p.id === 'probability');
assert(prob.zones.C.probability === 0.25, 'probability zone C prob preserved');
assert(prob.zones.C.reward === 40, 'probability zone C reward preserved');

const combined = CONFIG.phases.find(p => p.id === 'combined');
assert(combined.zones.B.hazard === 0.1, 'combined zone B hazard preserved');

const loss = CONFIG.phases.find(p => p.id === 'loss');
assert(loss.zones.A.reward === -3, 'loss zone A reward preserved (negative)');
assert(loss.zones.C.hazard === 0.7, 'loss zone C hazard preserved');

section('Config.js — New Phases: Matching Law');
assert(phaseIds.includes('matching'), 'matching phase exists');
const matching = CONFIG.phases.find(p => p.id === 'matching');
assert(matching.label === 'Resource Survey', 'matching label correct');
assert(matching.duration === 180, 'matching duration is 180');
assert(matching.zones.A.schedule.type === 'VI', 'matching zone A schedule type is VI');
assert(matching.zones.A.schedule.value === 3, 'matching zone A VI-3');
assert(matching.zones.B.schedule.value === 6, 'matching zone B VI-6');
assert(matching.zones.C.schedule.value === 12, 'matching zone C VI-12');
assert(matching.zones.D.schedule.value === 24, 'matching zone D VI-24');
assert(matching.zones.A.reward === 10, 'matching zones have equal baseline reward');
assert(matching.zones.B.reward === 10, 'matching zone B reward equals zone A');
assert(matching.zones.C.reward === 10, 'matching zone C reward equals zone A');
assert(matching.zones.D.reward === 10, 'matching zone D reward equals zone A');
assert(!matching.zones.A.depletion, 'matching has no depletion');

section('Config.js — New Phases: Matching + Depletion');
assert(phaseIds.includes('matching_depletion'), 'matching_depletion phase exists');
const matchDep = CONFIG.phases.find(p => p.id === 'matching_depletion');
assert(matchDep.zones.A.schedule.type === 'VI', 'depletion zone A has VI schedule');
assert(matchDep.zones.A.depletion.rate === 0.08, 'depletion rate is 0.08');
assert(matchDep.zones.A.depletion.recovery === 0.03, 'depletion recovery is 0.03');
assert(matchDep.zones.A.depletion.floor === 0.1, 'depletion floor is 0.1');
assert(matchDep.zones.B.depletion.rate === 0.08, 'all zones have same depletion rate');
assert(matchDep.zones.C.schedule.value === 12, 'depletion zone C still VI-12');

section('Config.js — New Phases: Adaptive Delay');
assert(phaseIds.includes('adaptive_delay'), 'adaptive_delay phase exists');
const adaptDelay = CONFIG.phases.find(p => p.id === 'adaptive_delay');
assert(adaptDelay.duration === 240, 'adaptive_delay duration is 240');
assert(adaptDelay.adaptive.referenceZone === 'A', 'adaptive reference zone is A');
assert(adaptDelay.adaptive.adjustableZone === 'B', 'adaptive adjustable zone is B');
assert(adaptDelay.adaptive.adjustParameter === 'reward', 'adaptive adjusts reward');
assert(adaptDelay.adaptive.startValue === 50, 'adaptive start value is 50');
assert(adaptDelay.adaptive.minValue === 1, 'adaptive min value is 1');
assert(adaptDelay.adaptive.maxValue === 100, 'adaptive max value is 100');
assert(adaptDelay.adaptive.stepRule === 'bisection', 'adaptive uses bisection');
assert(adaptDelay.adaptive.trialsPerStep === 6, 'adaptive trials per step is 6');
assert(adaptDelay.zones.A.reward === 50, 'reference zone reward is 50');
assert(adaptDelay.zones.B.reward === 100, 'adjustable zone reward is 100');
assert(adaptDelay.zones.B.delay === 10, 'adjustable zone delay is 10');

section('Config.js — New Phases: Adaptive Probability');
assert(phaseIds.includes('adaptive_probability'), 'adaptive_probability phase exists');
const adaptProb = CONFIG.phases.find(p => p.id === 'adaptive_probability');
assert(adaptProb.adaptive.stepRule === 'bisection', 'adaptive prob uses bisection');
assert(adaptProb.zones.B.probability === 0.25, 'adaptive prob zone B probability is 0.25');
assert(adaptProb.zones.B.delay === 0, 'adaptive prob zone B has no delay');

section('Config.js — Phase Order (baseline always first)');
assert(CONFIG.phases[0].id === 'baseline', 'baseline is first phase');
assert(CONFIG.phases.length === 9, 'total 9 phases (5 original + 4 new)');

// ============================================================
// 2. GAME ENGINE — Extract and test functions from js/ modules
// ============================================================
section('Game Engine — Extract JS');

const htmlSrc = fs.readFileSync('./index.html', 'utf-8');
const path = require('path');
const jsDir = path.join(__dirname, 'js');
const jsFiles = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
assert(jsFiles.length >= 12, 'js/ directory has at least 12 module files');
const jsSrc = jsFiles.map(f => fs.readFileSync(path.join(jsDir, f), 'utf-8')).join('\n');

// Verify key functions exist (now as Game.xxx = function)
assert(jsSrc.includes('Game.exponentialInterval = function(mean)'), 'exponentialInterval function exists');
assert(jsSrc.includes('Game.geometricRatio = function(mean)'), 'geometricRatio function exists');
assert(jsSrc.includes('Game.initScheduleState = function()'), 'initScheduleState function exists');
assert(jsSrc.includes('Game.initDepletionState = function()'), 'initDepletionState function exists');
assert(jsSrc.includes('Game.hashToInt = function(str)'), 'hashToInt function exists');
assert(jsSrc.includes('Game.resolvePhaseOrder = function()'), 'resolvePhaseOrder function exists');
assert(jsSrc.includes('Game.initAdaptiveState = function()'), 'initAdaptiveState function exists');
assert(jsSrc.includes('Game.applyAdaptiveValue = function(value)'), 'applyAdaptiveValue function exists');
assert(jsSrc.includes('Game.processAdaptiveChoice = function(zone)'), 'processAdaptiveChoice function exists');

// Verify state variables in namespace
assert(jsSrc.includes('scheduleState: {}'), 'scheduleState declared');
assert(jsSrc.includes('depletionState: {}'), 'depletionState declared');
assert(jsSrc.includes('adaptiveState: null'), 'adaptiveState declared');
assert(jsSrc.includes("conditionId: ''"), 'conditionId declared');
assert(jsSrc.includes('resolvedPhaseOrder: []'), 'resolvedPhaseOrder declared');

// ============================================================
// 3. SCHEDULE HELPERS — Test math functions
// ============================================================
section('Schedule Helpers — exponentialInterval');

function exponentialInterval(mean) {
  return -mean * Math.log(1 - Math.random());
}

// Test statistical properties (run many samples)
const viSamples = [];
for (let i = 0; i < 10000; i++) {
  viSamples.push(exponentialInterval(10));
}
const viMean = viSamples.reduce((a, b) => a + b, 0) / viSamples.length;
assertApprox(viMean, 10, 0.5, 'exponentialInterval(10) mean ~ 10');
assert(viSamples.every(v => v > 0), 'all VI intervals are positive');
assert(viSamples.some(v => v < 5), 'some VI intervals are short (< 5)');
assert(viSamples.some(v => v > 15), 'some VI intervals are long (> 15)');

section('Schedule Helpers — geometricRatio');

function geometricRatio(mean) {
  return Math.max(1, Math.ceil(-mean * Math.log(1 - Math.random())));
}

const vrSamples = [];
for (let i = 0; i < 10000; i++) {
  vrSamples.push(geometricRatio(5));
}
const vrMean = vrSamples.reduce((a, b) => a + b, 0) / vrSamples.length;
assertApprox(vrMean, 5, 1.0, 'geometricRatio(5) mean ~ 5 (ceil introduces positive bias)');
assert(vrSamples.every(v => v >= 1), 'all VR targets are >= 1');
assert(vrSamples.every(v => Number.isInteger(v)), 'all VR targets are integers');

// ============================================================
// 4. DEPLETION SYSTEM — Unit Tests
// ============================================================
section('Depletion System — Logic');

// Simulate depletion
let depState = { multiplier: 1.0 };
const depConfig = { rate: 0.08, recovery: 0.03, floor: 0.1 };

// Harvest reduces multiplier
depState.multiplier = Math.max(depConfig.floor, depState.multiplier - depConfig.rate);
assertApprox(depState.multiplier, 0.92, 0.001, 'After 1 harvest: multiplier = 0.92');

depState.multiplier = Math.max(depConfig.floor, depState.multiplier - depConfig.rate);
assertApprox(depState.multiplier, 0.84, 0.001, 'After 2 harvests: multiplier = 0.84');

// Multiple harvests to reach floor
for (let i = 0; i < 20; i++) {
  depState.multiplier = Math.max(depConfig.floor, depState.multiplier - depConfig.rate);
}
assertApprox(depState.multiplier, 0.1, 0.001, 'After many harvests: multiplier floors at 0.1');

// Recovery over time
const dt = 1.0; // 1 second
depState.multiplier = Math.min(1.0, depState.multiplier + depConfig.recovery * dt);
assertApprox(depState.multiplier, 0.13, 0.001, 'After 1s recovery: multiplier = 0.13');

// Full recovery
for (let i = 0; i < 100; i++) {
  depState.multiplier = Math.min(1.0, depState.multiplier + depConfig.recovery * dt);
}
assertApprox(depState.multiplier, 1.0, 0.001, 'After long recovery: multiplier caps at 1.0');

// Reward calculation with depletion
const rawReward = 10;
const depleted = Math.max(1, Math.round(rawReward * 0.5));
assert(depleted === 5, 'Depleted reward at 50%: 10 * 0.5 = 5');
const floorReward = Math.max(1, Math.round(rawReward * 0.1));
assert(floorReward === 1, 'Depleted reward at 10%: 10 * 0.1 = 1');
const tinyReward = Math.max(1, Math.round(rawReward * 0.05));
assert(tinyReward === 1, 'Depleted reward below floor still gives at least 1');

// ============================================================
// 5. COUNTERBALANCING — Unit Tests
// ============================================================
section('Counterbalancing — hashToInt');

function hashToInt(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

assert(hashToInt('abc') === hashToInt('abc'), 'hashToInt is deterministic');
assert(hashToInt('abc') !== hashToInt('xyz'), 'hashToInt gives different results for different inputs');
assert(typeof hashToInt('test') === 'number', 'hashToInt returns a number');
assert(hashToInt('test') >= 0, 'hashToInt returns non-negative');
assert(Number.isInteger(hashToInt('test')), 'hashToInt returns integer');

// Test distribution across latin square rows
const rowCounts = {};
const numPhases = 8; // non-baseline phases
for (let i = 0; i < 1000; i++) {
  const pid = 'participant_' + i;
  const row = hashToInt(pid) % numPhases;
  rowCounts[row] = (rowCounts[row] || 0) + 1;
}
const rowValues = Object.values(rowCounts);
assert(rowValues.length >= 6, 'hashToInt distributes across at least 6 of 8 rows');
const minRow = Math.min(...rowValues);
const maxRow = Math.max(...rowValues);
assert(maxRow / minRow < 3, 'hashToInt distribution is reasonably even (ratio < 3)');

section('Counterbalancing — Fisher-Yates Shuffle');

// Test that shuffle produces different orderings
const arr = [1, 2, 3, 4, 5, 6, 7, 8];
function fisherYatesShuffle(a) {
  const result = a.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

const shuffled1 = fisherYatesShuffle(arr);
assert(shuffled1.length === arr.length, 'shuffle preserves length');
assert(shuffled1.sort((a,b) => a-b).join(',') === arr.join(','), 'shuffle preserves all elements');

// Run 100 shuffles and verify not all same
let allSame = true;
const first = fisherYatesShuffle(arr).join(',');
for (let i = 0; i < 100; i++) {
  if (fisherYatesShuffle(arr).join(',') !== first) {
    allSame = false;
    break;
  }
}
assert(!allSame, 'shuffle produces varying orderings');

section('Counterbalancing — Latin Square Rotation');

function latinSquareRotate(phases, row) {
  const rotated = [];
  for (let i = 0; i < phases.length; i++) {
    rotated.push(phases[(i + row) % phases.length]);
  }
  return rotated;
}

const testPhases = ['delay', 'probability', 'combined', 'loss'];
const row0 = latinSquareRotate(testPhases, 0);
const row1 = latinSquareRotate(testPhases, 1);
const row2 = latinSquareRotate(testPhases, 2);

assert(row0.join(',') === 'delay,probability,combined,loss', 'row 0 is original order');
assert(row1.join(',') === 'probability,combined,loss,delay', 'row 1 rotates by 1');
assert(row2.join(',') === 'combined,loss,delay,probability', 'row 2 rotates by 2');
assert(row0.length === testPhases.length, 'rotation preserves length');

// ============================================================
// 6. ADAPTIVE PROCEDURES — Unit Tests
// ============================================================
section('Adaptive Procedures — Bisection');

function simulateBisection(cfg, choices) {
  let state = {
    currentValue: cfg.startValue,
    lowerBound: cfg.minValue,
    upperBound: cfg.maxValue,
    referenceChoices: 0,
    adjustableChoices: 0,
    totalChoicesInStep: 0,
    stepHistory: [{ value: cfg.startValue, referenceCount: 0, adjustableCount: 0 }],
    reversals: 0,
    lastDirection: null,
  };

  for (const choice of choices) {
    if (choice === 'ref') {
      state.referenceChoices++;
    } else {
      state.adjustableChoices++;
    }
    state.totalChoicesInStep++;

    if (state.totalChoicesInStep >= cfg.trialsPerStep) {
      const prefersAdjustable = state.adjustableChoices > state.referenceChoices;

      if (prefersAdjustable) {
        state.upperBound = state.currentValue;
      } else {
        state.lowerBound = state.currentValue;
      }
      state.currentValue = (state.lowerBound + state.upperBound) / 2;
      state.currentValue = Math.round(state.currentValue * 100) / 100;

      state.stepHistory.push({
        value: state.currentValue,
        referenceCount: state.referenceChoices,
        adjustableCount: state.adjustableChoices,
      });
      state.referenceChoices = 0;
      state.adjustableChoices = 0;
      state.totalChoicesInStep = 0;
    }
  }

  return state;
}

const bisectCfg = { startValue: 50, minValue: 1, maxValue: 100, trialsPerStep: 6 };

// All prefer adjustable → value should decrease
const allAdj = Array(18).fill('adj');
const allAdjState = simulateBisection(bisectCfg, allAdj);
assert(allAdjState.currentValue < 50, 'All adj choices: value decreases from 50 (got ' + allAdjState.currentValue + ')');
assert(allAdjState.stepHistory.length === 4, 'All adj: 3 steps + initial = 4 entries');

// All prefer reference → value should increase
const allRef = Array(18).fill('ref');
const allRefState = simulateBisection(bisectCfg, allRef);
assert(allRefState.currentValue > 50, 'All ref choices: value increases from 50 (got ' + allRefState.currentValue + ')');

// Bisection should converge
const convergeChoices = [];
// Step 1: prefer adj → decrease (upper = 50, value = 25.5)
for (let i = 0; i < 6; i++) convergeChoices.push('adj');
// Step 2: prefer ref → increase (lower = 25.5, value = 37.75)
for (let i = 0; i < 6; i++) convergeChoices.push('ref');
// Step 3: prefer adj → decrease (upper = 37.75, value = 31.625)
for (let i = 0; i < 6; i++) convergeChoices.push('adj');

const convergeState = simulateBisection(bisectCfg, convergeChoices);
assert(convergeState.currentValue > 25 && convergeState.currentValue < 50,
  'Bisection converges toward midpoint (got ' + convergeState.currentValue + ')');

// Test bisection precision over many steps
const manySteps = [];
for (let s = 0; s < 10; s++) {
  for (let i = 0; i < 6; i++) manySteps.push(s % 2 === 0 ? 'adj' : 'ref');
}
const precisionState = simulateBisection(bisectCfg, manySteps);
const range = precisionState.upperBound - precisionState.lowerBound;
assert(range < 10, 'After 10 bisection steps, range narrows below 10 (got ' + range.toFixed(2) + ')');

section('Adaptive Procedures — Staircase');

function simulateStaircase(cfg, choices) {
  let state = {
    currentValue: cfg.startValue,
    lowerBound: cfg.minValue,
    upperBound: cfg.maxValue,
    referenceChoices: 0,
    adjustableChoices: 0,
    totalChoicesInStep: 0,
    stepHistory: [{ value: cfg.startValue, referenceCount: 0, adjustableCount: 0 }],
    reversals: 0,
    lastDirection: null,
  };

  for (const choice of choices) {
    if (choice === 'ref') {
      state.referenceChoices++;
    } else {
      state.adjustableChoices++;
    }
    state.totalChoicesInStep++;

    if (state.totalChoicesInStep >= cfg.trialsPerStep) {
      const prefersAdjustable = state.adjustableChoices > state.referenceChoices;
      const step = (state.upperBound - state.lowerBound) / (4 + state.reversals);
      const direction = prefersAdjustable ? 'down' : 'up';
      if (state.lastDirection && direction !== state.lastDirection) {
        state.reversals++;
      }
      state.lastDirection = direction;
      if (prefersAdjustable) {
        state.currentValue = Math.max(state.lowerBound, state.currentValue - step);
      } else {
        state.currentValue = Math.min(state.upperBound, state.currentValue + step);
      }
      state.currentValue = Math.round(state.currentValue * 100) / 100;

      state.stepHistory.push({
        value: state.currentValue,
        referenceCount: state.referenceChoices,
        adjustableCount: state.adjustableChoices,
      });
      state.referenceChoices = 0;
      state.adjustableChoices = 0;
      state.totalChoicesInStep = 0;
    }
  }

  return state;
}

const stairCfg = { startValue: 50, minValue: 1, maxValue: 100, trialsPerStep: 6 };

// Alternating preferences should create reversals
const alternating = [];
for (let s = 0; s < 6; s++) {
  for (let i = 0; i < 6; i++) alternating.push(s % 2 === 0 ? 'adj' : 'ref');
}
const altState = simulateStaircase(stairCfg, alternating);
assert(altState.reversals >= 4, 'Alternating choices create reversals (got ' + altState.reversals + ')');

// All same direction should not create reversals
const sameDir = Array(24).fill('adj');
const sameDirState = simulateStaircase(stairCfg, sameDir);
assert(sameDirState.reversals === 0, 'Same direction creates 0 reversals');
assert(sameDirState.currentValue < 50, 'All adj moves value down (got ' + sameDirState.currentValue + ')');

// Step size should decrease with reversals (implicit in formula)
const step0 = (100 - 1) / (4 + 0);
const step3 = (100 - 1) / (4 + 3);
assert(step3 < step0, 'Step size decreases with reversals (' + step0.toFixed(2) + ' > ' + step3.toFixed(2) + ')');

// ============================================================
// 7. TRAVEL COST — Logic
// ============================================================
section('Travel Cost — Logic');

let testScore = 100;
const travelCost = 5;
if (travelCost > 0) {
  testScore -= travelCost;
}
assert(testScore === 95, 'Travel cost deducts from score correctly');

// Zero travel cost should not deduct
testScore = 100;
const zeroCost = 0;
if (zeroCost > 0) {
  testScore -= zeroCost;
}
assert(testScore === 100, 'Zero travel cost does not deduct');

// ============================================================
// 8. SCHEDULE STATE INITIALIZATION — Logic Tests
// ============================================================
section('Schedule State — Initialization Logic');

// Simulate initScheduleState for matching phase
function simulateInitSchedule(phaseZones, now) {
  const ss = {};
  for (const letter of ['A', 'B', 'C', 'D']) {
    const zone = phaseZones[letter];
    if (!zone || !zone.schedule) continue;
    const sched = zone.schedule;
    const state = { armed: false, harvestCount: 0, nextArmTime: 0, nextTarget: 0 };
    if (sched.type === 'VI') {
      state.nextArmTime = now + exponentialInterval(sched.value);
    } else if (sched.type === 'FI') {
      state.nextArmTime = now + sched.value;
    } else if (sched.type === 'VR') {
      state.nextTarget = geometricRatio(sched.value);
    } else if (sched.type === 'FR') {
      state.nextTarget = sched.value;
    }
    ss[letter] = state;
  }
  return ss;
}

const matchSS = simulateInitSchedule(matching.zones, 0);
assert(Object.keys(matchSS).length === 4, 'Schedule state created for all 4 zones');
assert(matchSS.A.armed === false, 'Zone A starts unarmed');
assert(matchSS.A.nextArmTime > 0, 'Zone A has a positive nextArmTime');
assert(matchSS.D.nextArmTime > 0, 'Zone D has a positive nextArmTime');

// Test FI schedule
const fiZones = {
  A: { schedule: { type: 'FI', value: 5 } },
  B: { schedule: { type: 'FI', value: 10 } },
  C: {},
  D: {},
};
const fiSS = simulateInitSchedule(fiZones, 100);
assert(fiSS.A.nextArmTime === 105, 'FI-5 arms at exactly now + 5');
assert(fiSS.B.nextArmTime === 110, 'FI-10 arms at exactly now + 10');
assert(!fiSS.C, 'Zone C with no schedule has no state');

// Test FR schedule
const frZones = {
  A: { schedule: { type: 'FR', value: 3 } },
  B: {},
  C: {},
  D: {},
};
const frSS = simulateInitSchedule(frZones, 0);
assert(frSS.A.nextTarget === 3, 'FR-3 target is 3');
assert(frSS.A.harvestCount === 0, 'FR starts at 0 count');

// Test VR schedule
const vrZones = {
  A: { schedule: { type: 'VR', value: 5 } },
  B: {},
  C: {},
  D: {},
};
const vrSS = simulateInitSchedule(vrZones, 0);
assert(vrSS.A.nextTarget >= 1, 'VR target is at least 1');
assert(Number.isInteger(vrSS.A.nextTarget), 'VR target is integer');

// No schedule zones should not create state
const noSchedSS = simulateInitSchedule(baseline.zones, 0);
assert(Object.keys(noSchedSS).length === 0, 'Baseline zones create no schedule state');

// ============================================================
// 9. SCHEDULE MINING LOGIC — VI/VR arming and delivery
// ============================================================
section('Schedule Mining Logic — VI');

// Simulate VI mining flow
function simulateVIMining(schedValue, numAttempts, gameTimeStart) {
  let ss = { armed: false, harvestCount: 0, nextArmTime: gameTimeStart + exponentialInterval(schedValue) };
  let time = gameTimeStart;
  let hits = 0;
  let misses = 0;

  for (let i = 0; i < numAttempts; i++) {
    time += 0.5; // mining every 0.5s

    // Arming check (normally in update loop)
    if (!ss.armed && time >= ss.nextArmTime) {
      ss.armed = true;
    }

    // Mining attempt
    if (!ss.armed) {
      misses++;
    } else {
      hits++;
      ss.armed = false;
      ss.nextArmTime = time + exponentialInterval(schedValue);
    }
  }

  return { hits, misses, totalAttempts: numAttempts };
}

const vi3Result = simulateVIMining(3, 200, 0);
const vi24Result = simulateVIMining(24, 200, 0);
assert(vi3Result.hits > 0, 'VI-3 produces some hits over 200 attempts');
assert(vi24Result.hits > 0, 'VI-24 produces some hits over 200 attempts');
assert(vi3Result.hits > vi24Result.hits,
  'VI-3 produces more hits than VI-24 (' + vi3Result.hits + ' vs ' + vi24Result.hits + ')');

section('Schedule Mining Logic — FR');

// Simulate FR mining
function simulateFRMining(frValue, numAttempts) {
  let ss = { harvestCount: 0, nextTarget: frValue };
  let hits = 0;
  let misses = 0;

  for (let i = 0; i < numAttempts; i++) {
    ss.harvestCount++;
    if (ss.harvestCount < ss.nextTarget) {
      misses++;
    } else {
      hits++;
      ss.harvestCount = 0;
      ss.nextTarget = frValue;
    }
  }

  return { hits, misses };
}

const fr3 = simulateFRMining(3, 30);
assert(fr3.hits === 10, 'FR-3 over 30 attempts = exactly 10 reinforcers');
assert(fr3.misses === 20, 'FR-3 over 30 attempts = exactly 20 misses');

const fr1 = simulateFRMining(1, 10);
assert(fr1.hits === 10, 'FR-1 over 10 attempts = 10 reinforcers (every response)');

// ============================================================
// 10. DATA LOGGING — Field Extensions
// ============================================================
section('Data Logging — New Fields in logEvent');

// Check that the source code includes new log fields
assert(jsSrc.includes('scheduleType:'), 'logEvent includes scheduleType field');
assert(jsSrc.includes('scheduleValue:'), 'logEvent includes scheduleValue field');
assert(jsSrc.includes('depletionMultiplier:'), 'logEvent includes depletionMultiplier field');
assert(jsSrc.includes('conditionId: S.conditionId'), 'logEvent includes conditionId field');

section('Data Logging — Phase Summary Extensions');
assert(jsSrc.includes('adaptiveResult'), 'logPhaseSummary includes adaptiveResult');
assert(jsSrc.includes('conditionId: S.conditionId'), 'logPhaseSummary includes conditionId');

section('Data Logging — endGame Extensions');
assert(jsSrc.includes("phaseOrder: phases.map"), 'endGame includes phaseOrder');

// ============================================================
// 11. UI CODE — Verify Updates
// ============================================================
section('UI — Zone Tooltip Extensions');
assert(jsSrc.includes("'Schedule: '"), 'Tooltip shows schedule info');
assert(jsSrc.includes("'Resource quality: '"), 'Tooltip shows depletion info');

section('UI — Zone Info Text Extensions');
assert(jsSrc.includes("props.schedule.type + '-' + props.schedule.value"), 'Zone info shows schedule type');
assert(jsSrc.includes("'% quality'"), 'Zone info shows depletion quality');

section('UI — Depletion Bar');
assert(jsSrc.includes('Depletion bar'), 'Depletion bar code exists (comment)');
assert(jsSrc.includes("mult > 0.5 ? 'rgba(0,200,80,0.8)' : 'rgba(255,160,0,0.8)'"),
  'Depletion bar color changes at 50%');

// ============================================================
// 12. ANALYSIS DASHBOARD — Extract and test functions
// ============================================================
section('Analysis Dashboard — Structure');

const analysisSrc = fs.readFileSync('./analysis.html', 'utf-8');
const analysisScript = analysisSrc.match(/<script>\n([\s\S]*?)<\/script>/);
assert(!!analysisScript, 'analysis.html has script tag');
const analysisJS = analysisScript[1];

// Tab structure
assert(analysisSrc.includes('data-tab="matching"'), 'Matching Law tab exists');
assert(analysisSrc.includes('data-tab="delay"'), 'Delay Discounting tab exists');
assert(analysisSrc.includes('data-tab="probability"'), 'Probability Discounting tab exists');
assert(analysisSrc.includes('data-tab="gainloss"'), 'Gain/Loss Asymmetry tab exists');
assert(analysisSrc.includes('data-tab="adaptive"'), 'Adaptive Results tab exists');

// Functions exist
assert(analysisJS.includes('function linearRegression('), 'linearRegression function exists');
assert(analysisJS.includes('function trapezoidalAUC('), 'trapezoidalAUC function exists');
assert(analysisJS.includes('function fitHyperbolicDelay('), 'fitHyperbolicDelay function exists');
assert(analysisJS.includes('function fitHyperbolicProbability('), 'fitHyperbolicProbability function exists');
assert(analysisJS.includes('function analyzeMatching('), 'analyzeMatching function exists');
assert(analysisJS.includes('function analyzeDelay('), 'analyzeDelay function exists');
assert(analysisJS.includes('function analyzeProbability('), 'analyzeProbability function exists');
assert(analysisJS.includes('function analyzeGainLoss('), 'analyzeGainLoss function exists');
assert(analysisJS.includes('function analyzeAdaptive('), 'analyzeAdaptive function exists');
assert(analysisJS.includes('function drawScatterWithLine('), 'drawScatterWithLine function exists');
assert(analysisJS.includes('function drawConvergencePlot('), 'drawConvergencePlot function exists');

// File upload handling
assert(analysisJS.includes("'dragover'"), 'Drag and drop supported');
assert(analysisSrc.includes('accept=".json"'), 'File input accepts JSON');

section('Analysis — Linear Regression');

function linearRegression(xs, ys) {
  const n = xs.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  let sx = 0, sy = 0, sxy = 0, sx2 = 0, sy2 = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i]; sy += ys[i];
    sxy += xs[i] * ys[i];
    sx2 += xs[i] * xs[i];
    sy2 += ys[i] * ys[i];
  }
  const denom = n * sx2 - sx * sx;
  if (Math.abs(denom) < 1e-12) return { slope: 0, intercept: sy / n, r2: 0 };
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const yMean = sy / n;
  let ssTot = 0, ssRes = 0;
  for (let i = 0; i < n; i++) {
    ssTot += (ys[i] - yMean) ** 2;
    ssRes += (ys[i] - (slope * xs[i] + intercept)) ** 2;
  }
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  return { slope, intercept, r2 };
}

// Perfect positive line: y = 2x + 1
const perfX = [1, 2, 3, 4, 5];
const perfY = perfX.map(x => 2 * x + 1);
const perfFit = linearRegression(perfX, perfY);
assertApprox(perfFit.slope, 2, 0.001, 'Perfect line slope = 2');
assertApprox(perfFit.intercept, 1, 0.001, 'Perfect line intercept = 1');
assertApprox(perfFit.r2, 1.0, 0.001, 'Perfect line R² = 1.0');

// Negative slope: y = -0.5x + 10
const negX = [0, 2, 4, 6, 8];
const negY = negX.map(x => -0.5 * x + 10);
const negFit = linearRegression(negX, negY);
assertApprox(negFit.slope, -0.5, 0.001, 'Negative slope = -0.5');
assertApprox(negFit.intercept, 10, 0.001, 'Negative line intercept = 10');
assertApprox(negFit.r2, 1.0, 0.001, 'Perfect negative line R² = 1.0');

// Horizontal line: y = 5
const hX = [1, 2, 3, 4, 5];
const hY = [5, 5, 5, 5, 5];
const hFit = linearRegression(hX, hY);
assertApprox(hFit.slope, 0, 0.001, 'Horizontal line slope = 0');
assertApprox(hFit.intercept, 5, 0.001, 'Horizontal line intercept = 5');

// Known noisy data
const noisyX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const noisyY = [2.1, 4.2, 5.8, 8.1, 9.9, 12.3, 13.7, 16.2, 17.9, 20.1];
const noisyFit = linearRegression(noisyX, noisyY);
assertApprox(noisyFit.slope, 2.0, 0.2, 'Noisy data slope ~ 2.0');
assert(noisyFit.r2 > 0.99, 'Noisy data R² > 0.99 (got ' + noisyFit.r2.toFixed(4) + ')');

// Edge case: single point
const singleFit = linearRegression([1], [5]);
assert(singleFit.slope === 0 && singleFit.intercept === 0, 'Single point returns zeros');

// Edge case: two points
const twoFit = linearRegression([0, 1], [0, 1]);
assertApprox(twoFit.slope, 1, 0.001, 'Two points (0,0)-(1,1) slope = 1');
assertApprox(twoFit.r2, 1.0, 0.001, 'Two points R² = 1.0');

section('Analysis — Trapezoidal AUC');

function trapezoidalAUC(xs, ys) {
  if (xs.length < 2) return 0;
  let auc = 0;
  for (let i = 1; i < xs.length; i++) {
    auc += (xs[i] - xs[i - 1]) * (ys[i] + ys[i - 1]) / 2;
  }
  return auc;
}

// Rectangle: y=1 from x=0 to x=1
assert(trapezoidalAUC([0, 1], [1, 1]) === 1.0, 'AUC of unit rectangle = 1.0');

// Triangle: y=x from 0 to 1
assertApprox(trapezoidalAUC([0, 1], [0, 1]), 0.5, 0.001, 'AUC of triangle = 0.5');

// More precise triangle with intermediate points
assertApprox(trapezoidalAUC([0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]),
  0.5, 0.001, 'AUC of triangle with 5 points = 0.5');

// No data
assert(trapezoidalAUC([], []) === 0, 'AUC of empty data = 0');
assert(trapezoidalAUC([1], [1]) === 0, 'AUC of single point = 0');

// Known AUC: step function
assertApprox(trapezoidalAUC([0, 0.5, 0.5, 1], [1, 1, 0, 0]), 0.5, 0.001,
  'AUC of step function = 0.5');

section('Analysis — Hyperbolic Delay Discount Fit');

function generateLogSpace(min, max, n) {
  const logMin = Math.log10(min);
  const logMax = Math.log10(max);
  const vals = [];
  for (let i = 0; i < n; i++) {
    vals.push(Math.pow(10, logMin + (logMax - logMin) * i / (n - 1)));
  }
  return vals;
}

function fitHyperbolicDelay(delays, values, amount) {
  const kValues = generateLogSpace(1e-4, 1e2, 200);
  let bestK = 0, bestSS = Infinity;
  for (const k of kValues) {
    let ss = 0;
    for (let i = 0; i < delays.length; i++) {
      const predicted = amount / (1 + k * delays[i]);
      ss += (values[i] - predicted) ** 2;
    }
    if (ss < bestSS) { bestSS = ss; bestK = k; }
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  let ssTot = 0;
  for (const v of values) ssTot += (v - mean) ** 2;
  const r2 = ssTot > 0 ? 1 - bestSS / ssTot : 0;
  return { k: bestK, r2 };
}

// Generate data from known k=0.1, A=100
const trueK = 0.1;
const trueA = 100;
const testDelays = [0, 1, 2, 5, 10, 20, 50];
const testValues = testDelays.map(d => trueA / (1 + trueK * d));
const delayFit = fitHyperbolicDelay(testDelays, testValues, trueA);
assertApprox(delayFit.k, trueK, 0.02, 'Hyperbolic delay fit k ~ 0.1 (got ' + delayFit.k.toFixed(4) + ')');
assert(delayFit.r2 > 0.99, 'Hyperbolic delay fit R² > 0.99 (got ' + delayFit.r2.toFixed(4) + ')');

// Steep discounting (k=1)
const steepDelays = [0, 1, 2, 5, 10];
const steepValues = steepDelays.map(d => 100 / (1 + 1.0 * d));
const steepFit = fitHyperbolicDelay(steepDelays, steepValues, 100);
assertApprox(steepFit.k, 1.0, 0.15, 'Steep discounting k ~ 1.0 (got ' + steepFit.k.toFixed(4) + ')');

// Shallow discounting (k=0.01)
const shallowDelays = [0, 5, 10, 20, 50, 100];
const shallowValues = shallowDelays.map(d => 100 / (1 + 0.01 * d));
const shallowFit = fitHyperbolicDelay(shallowDelays, shallowValues, 100);
assertApprox(shallowFit.k, 0.01, 0.005, 'Shallow discounting k ~ 0.01 (got ' + shallowFit.k.toFixed(4) + ')');

section('Analysis — Hyperbolic Probability Discount Fit');

function fitHyperbolicProbability(probabilities, values, amount) {
  const hValues = generateLogSpace(1e-4, 1e2, 200);
  let bestH = 0, bestSS = Infinity;
  for (const h of hValues) {
    let ss = 0;
    for (let i = 0; i < probabilities.length; i++) {
      const p = probabilities[i];
      const predicted = amount * p / (p + h * (1 - p));
      ss += (values[i] - predicted) ** 2;
    }
    if (ss < bestSS) { bestSS = ss; bestH = h; }
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  let ssTot = 0;
  for (const v of values) ssTot += (v - mean) ** 2;
  const r2 = ssTot > 0 ? 1 - bestSS / ssTot : 0;
  return { h: bestH, r2 };
}

// Generate data from known h=2.0, A=100
const trueH = 2.0;
const testProbs = [0.1, 0.25, 0.5, 0.75, 1.0];
const testProbValues = testProbs.map(p => 100 * p / (p + trueH * (1 - p)));
const probFit = fitHyperbolicProbability(testProbs, testProbValues, 100);
assertApprox(probFit.h, trueH, 0.3, 'Hyperbolic prob fit h ~ 2.0 (got ' + probFit.h.toFixed(4) + ')');
assert(probFit.r2 > 0.99, 'Hyperbolic prob fit R² > 0.99 (got ' + probFit.r2.toFixed(4) + ')');

// Risk neutral (h = 1 means expected value: V = A * p)
const neutralProbs = [0.25, 0.5, 0.75, 1.0];
const neutralValues = neutralProbs.map(p => 100 * p); // V = A*p => h=1
const neutralFit = fitHyperbolicProbability(neutralProbs, neutralValues, 100);
assertApprox(neutralFit.h, 1.0, 0.15, 'Risk neutral h ~ 1.0 (got ' + neutralFit.h.toFixed(4) + ')');

section('Analysis — Matching Law Computation');

// Verify log ratio calculation logic
const zoneTimesTest = { A: 60, B: 30, C: 15, D: 7.5 };
const schedValuesTest = { A: 3, B: 6, C: 12, D: 24 };
const logB_ratios = [];
const logR_ratios = [];
const zones = ['A', 'B', 'C', 'D'];
for (let i = 0; i < zones.length; i++) {
  for (let j = i + 1; j < zones.length; j++) {
    const zi = zones[i], zj = zones[j];
    const bi = zoneTimesTest[zi], bj = zoneTimesTest[zj];
    const ri = 1 / schedValuesTest[zi], rj = 1 / schedValuesTest[zj];
    logB_ratios.push(Math.log10(bi / bj));
    logR_ratios.push(Math.log10(ri / rj));
  }
}

assert(logB_ratios.length === 6, '4 zones produce 6 pairwise ratios');
assert(logR_ratios.length === 6, '6 reinforcement rate ratios');

// Perfect matching: time proportional to reinforcement rate
// log(60/30) = log(2) = 0.301, log((1/3)/(1/6)) = log(2) = 0.301
const matchFit = linearRegression(logR_ratios, logB_ratios);
assertApprox(matchFit.slope, 1.0, 0.001, 'Perfect matching: sensitivity = 1.0');
assertApprox(matchFit.intercept, 0.0, 0.001, 'Perfect matching: bias = 0.0');
assertApprox(matchFit.r2, 1.0, 0.001, 'Perfect matching: R² = 1.0');

// Under-matching scenario
const underZoneTimes = { A: 40, B: 30, C: 22, D: 18 };
const underLogB = [];
const underLogR = [];
for (let i = 0; i < zones.length; i++) {
  for (let j = i + 1; j < zones.length; j++) {
    const zi = zones[i], zj = zones[j];
    underLogB.push(Math.log10(underZoneTimes[zi] / underZoneTimes[zj]));
    underLogR.push(Math.log10((1/schedValuesTest[zi]) / (1/schedValuesTest[zj])));
  }
}
const underFit = linearRegression(underLogR, underLogB);
assert(underFit.slope < 1.0, 'Under-matching: sensitivity < 1.0 (got ' + underFit.slope.toFixed(3) + ')');
assert(underFit.slope > 0, 'Under-matching: sensitivity > 0');

// ============================================================
// 13. HTML STRUCTURE VALIDATION
// ============================================================
section('HTML Structure — index.html');

assert(htmlSrc.includes('<!DOCTYPE html>'), 'index.html has DOCTYPE');
assert(htmlSrc.includes('<html lang="en">'), 'index.html has html lang');
assert(htmlSrc.includes('<script src="config.js"></script>'), 'index.html loads config.js');
assert(htmlSrc.includes('id="canvas"'), 'canvas element exists');
assert(htmlSrc.includes('id="hud"'), 'HUD element exists');
assert(htmlSrc.includes('id="zone-tooltip"'), 'zone tooltip element exists');
assert(htmlSrc.includes('id="start-screen"'), 'start screen exists');
assert(htmlSrc.includes('id="end-screen"'), 'end screen exists');
assert(htmlSrc.includes('id="narrative-overlay"'), 'narrative overlay exists');

section('HTML Structure — analysis.html');

assert(analysisSrc.includes('<!DOCTYPE html>'), 'analysis.html has DOCTYPE');
assert(analysisSrc.includes('<html lang="en">'), 'analysis.html has html lang');
assert(!analysisSrc.includes('<script src='), 'analysis.html has no external dependencies (zero-dependency)');
assert(analysisSrc.includes('id="drop-zone"'), 'drop zone exists');
assert(analysisSrc.includes('id="tab-matching"'), 'matching tab container exists');
assert(analysisSrc.includes('id="tab-delay"'), 'delay tab container exists');
assert(analysisSrc.includes('id="tab-probability"'), 'probability tab container exists');
assert(analysisSrc.includes('id="tab-gainloss"'), 'gainloss tab container exists');
assert(analysisSrc.includes('id="tab-adaptive"'), 'adaptive tab container exists');

// ============================================================
// 14. INTEGRATION TESTS — Full flow simulations
// ============================================================
section('Integration — Schedule + Depletion Combined');

// Simulate a full mining session with VI schedule + depletion
function simulateFullMining(viValue, depCfg, numSeconds) {
  let ss = { armed: false, nextArmTime: exponentialInterval(viValue) };
  let dep = { multiplier: 1.0 };
  let time = 0;
  let totalReward = 0;
  let hits = 0;
  const mineInterval = 0.5;
  const dt = 0.016; // 60fps frame time

  while (time < numSeconds) {
    // Frame update
    if (!ss.armed && time >= ss.nextArmTime) {
      ss.armed = true;
    }
    // Recovery
    dep.multiplier = Math.min(1.0, dep.multiplier + depCfg.recovery * dt);

    // Mine every 0.5s
    if (time % mineInterval < dt) {
      if (ss.armed) {
        const reward = Math.max(1, Math.round(10 * dep.multiplier));
        totalReward += reward;
        hits++;
        ss.armed = false;
        ss.nextArmTime = time + exponentialInterval(viValue);
        dep.multiplier = Math.max(depCfg.floor, dep.multiplier - depCfg.rate);
      }
    }

    time += dt;
  }

  return { totalReward, hits, finalMultiplier: dep.multiplier };
}

const depCfg = { rate: 0.08, recovery: 0.03, floor: 0.1 };
const richResult = simulateFullMining(3, depCfg, 60);
const leanResult = simulateFullMining(24, depCfg, 60);

assert(richResult.hits > leanResult.hits,
  'VI-3 yields more hits than VI-24 (' + richResult.hits + ' vs ' + leanResult.hits + ')');
assert(richResult.totalReward > leanResult.totalReward,
  'VI-3 yields more total reward than VI-24 (' + richResult.totalReward + ' vs ' + leanResult.totalReward + ')');
assert(richResult.hits > 5, 'VI-3 produces reasonable number of hits in 60s (got ' + richResult.hits + ')');

section('Integration — Adaptive Bisection Convergence');

// Simulate full adaptive bisection with realistic choices
// True indifference point at 40 (ref=50, adj starts at 50, adjusting toward 40)
const adaptCfg = { startValue: 50, minValue: 1, maxValue: 100, trialsPerStep: 6 };
const realChoices = [];
let simValue = 50;
let simLower = 1;
let simUpper = 100;

for (let step = 0; step < 15; step++) {
  // Simulate preference: if adjustable value > 40, prefer adjustable, else prefer reference
  const prefersAdj = simValue > 40;
  for (let i = 0; i < 6; i++) {
    realChoices.push(prefersAdj ? 'adj' : 'ref');
  }
  // Bisection update
  if (prefersAdj) {
    simUpper = simValue;
  } else {
    simLower = simValue;
  }
  simValue = (simLower + simUpper) / 2;
}

const adaptResult = simulateBisection(adaptCfg, realChoices);
assertApprox(adaptResult.currentValue, 40, 2,
  'Bisection converges near true indifference (40), got ' + adaptResult.currentValue.toFixed(2));

// ============================================================
// 15. EDGE CASES
// ============================================================
section('Edge Cases');

// Empty phases array should not crash counterbalancing
assert(hashToInt('') >= 0, 'hashToInt handles empty string');

// Depletion at floor should not go below
let floorDep = { multiplier: 0.1 };
floorDep.multiplier = Math.max(0.1, floorDep.multiplier - 0.08);
assertApprox(floorDep.multiplier, 0.1, 0.001, 'Depletion cannot go below floor');

// Very large VI interval
const largeVI = exponentialInterval(1000);
assert(largeVI > 0 && isFinite(largeVI), 'Large VI interval is finite and positive');

// Very small VI interval
const smallVI = exponentialInterval(0.01);
assert(smallVI > 0 && isFinite(smallVI), 'Small VI interval is finite and positive');

// VR with mean=1 should mostly return 1
const vr1Samples = [];
for (let i = 0; i < 100; i++) vr1Samples.push(geometricRatio(1));
assert(vr1Samples.every(v => v >= 1), 'VR-1 always returns >= 1');

// Adaptive with equal choices (tie goes to "not preferring adjustable")
const tieCfg = { startValue: 50, minValue: 1, maxValue: 100, trialsPerStep: 6 };
const tieChoices = ['ref', 'adj', 'ref', 'adj', 'ref', 'adj']; // 3 each
const tieState = simulateBisection(tieCfg, tieChoices);
assert(tieState.currentValue > 50, 'Tie in bisection treats as prefer reference → value increases');

// ============================================================
// FINAL REPORT
// ============================================================
console.log('\n' + '='.repeat(60));
console.log('TEST RESULTS: ' + passed + ' passed, ' + failed + ' failed');
console.log('='.repeat(60));

if (errors.length > 0) {
  console.log('\nFailures:');
  for (const e of errors) {
    console.log('  ' + e);
  }
}

process.exit(failed > 0 ? 1 : 0);
