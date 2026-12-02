/**
 * Level 1 Native Activation & Selection Engine (Pure JavaScript ATO)
 *
 * Unifies three mathematical mechanisms recursively within every dimension (D1..D5):
 *   1. Nuclear Extraction (64 universal primitives -> 16 internal configurations -> 4 attractors:
 *      H#1/H#2 Stable, H#63/H#64 Alternating) preserving original identity.
 *   2. Balanced Ternary Logic ({-1: Exclude, 0: Unresolved, +1: Include}) with actual
 *      AND, OR, STI (Standard Ternary Inverter), PTI, NTI, and consensus operators.
 *   3. Configurable Multi-Cycle Modular Arithmetic (inspired by Maya interlocking cycles,
 *      with NO hardcoded calendar lengths or fixed dimensional assignments).
 *   4. Configurable Geometric Expressions (Phyllotaxis, Dodecahedral, Icosahedral, 4D Hypercubic)
 *      informing morphogenesis without permanently locking geometry to dimensions.
 *
 * Zero neural networks, zero LLMs, zero external dependencies.
 */

import { analyzeNuclearChain, getHexagramByBits, hexagramResonance } from './iching.js';

// ---------------------------------------------------------------------------
// 1. BALANCED TERNARY LOGIC OPERATORS (-1 = Exclude, 0 = Unresolved, +1 = Include)
// ---------------------------------------------------------------------------

export const TRIT = Object.freeze({
  EXCLUDE: -1,
  UNRESOLVED: 0,
  INCLUDE: 1,
});

export function clampTrit(v) {
  if (v > 0) return 1;
  if (v < 0) return -1;
  return 0;
}

/**
 * Balanced Ternary AND (Kleene / Łukasiewicz strong conjunction): min(a, b)
 */
export function ternaryAND(a, b) {
  const ta = clampTrit(a);
  const tb = clampTrit(b);
  return ta < tb ? ta : tb;
}

/**
 * Balanced Ternary OR (disjunction): max(a, b)
 */
export function ternaryOR(a, b) {
  const ta = clampTrit(a);
  const tb = clampTrit(b);
  return ta > tb ? ta : tb;
}

/**
 * Standard Ternary Inverter (STI): -1 -> +1, 0 -> 0, +1 -> -1
 * Crucially preserves Unresolved (0) rather than forcing premature binary collapse.
 */
export function ternarySTI(a) {
  const ta = clampTrit(a);
  return ta === 0 ? 0 : -ta;
}

/**
 * Positive Ternary Inverter (PTI): -1 -> +1, 0 -> +1, +1 -> -1
 */
export function ternaryPTI(a) {
  return clampTrit(a) === 1 ? -1 : 1;
}

/**
 * Negative Ternary Inverter (NTI): -1 -> +1, 0 -> -1, +1 -> -1
 */
export function ternaryNTI(a) {
  return clampTrit(a) === -1 ? 1 : -1;
}

/**
 * Ternary Consensus (agreement operator): returns shared polarity or 0 (Unresolved) on disagreement
 */
export function ternaryConsensus(a, b) {
  const ta = clampTrit(a);
  const tb = clampTrit(b);
  return ta === tb ? ta : 0;
}

export function tritLabel(t) {
  if (t > 0) return '+1 Include';
  if (t < 0) return '-1 Exclude';
  return '0 Unresolved';
}

// ---------------------------------------------------------------------------
// 2. CONFIGURABLE CYCLICAL MODULAR SELECTION (No Hardcoded Calendar Lengths)
// ---------------------------------------------------------------------------

export function gcd(a, b) {
  let x = Math.abs(Math.floor(a)) || 1;
  let y = Math.abs(Math.floor(b)) || 1;
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcm(a, b) {
  const x = Math.max(1, Math.floor(Math.abs(a)));
  const y = Math.max(1, Math.floor(Math.abs(b)));
  return Math.floor((x / gcd(x, y)) * y);
}

export function computeCycleRound(moduli) {
  if (!Array.isArray(moduli) || moduli.length === 0) return 1;
  return moduli.reduce((acc, m) => lcm(acc, Math.max(2, Math.floor(m))), 1);
}

/**
 * Neutral default configurable cycles (NOT hardcoded Maya lengths — freely editable at runtime)
 */
export function createDefaultCycleConfig() {
  return {
    cycles: [
      { id: 'C1', label: 'Cycle A', modulus: 5, offset: 0 },
      { id: 'C2', label: 'Cycle B', modulus: 7, offset: 0 },
      { id: 'C3', label: 'Cycle C', modulus: 12, offset: 0 },
    ],
    congruenceWindow: 1, // Residue match tolerance around modular target
  };
}

/**
 * Evaluate independent modular cycles at tick `t` (with optional dimension phase shift).
 * Computes each cycle's current residue and collective Cycle Round LCM.
 */
export function evaluateCycles(tick, cycleConfig, dimensionIndex = 0) {
  const cfg = cycleConfig && Array.isArray(cycleConfig.cycles) && cycleConfig.cycles.length > 0
    ? cycleConfig
    : createDefaultCycleConfig();

  const states = cfg.cycles.map((c, idx) => {
    const mod = Math.max(2, Math.min(999, Math.floor(c.modulus || 5)));
    const off = Math.floor(c.offset || 0);
    // Each dimension experiences the interlocking cycles through its own non-identical phase offset
    const phase = tick + off + dimensionIndex * (idx + 1);
    const residue = ((phase % mod) + mod) % mod;
    return {
      id: c.id || `C${idx + 1}`,
      label: c.label || `Cycle ${idx + 1}`,
      modulus: mod,
      residue,
      normalized: residue / mod,
    };
  });

  const roundPeriod = computeCycleRound(states.map((s) => s.modulus));
  const roundPosition = ((tick % roundPeriod) + roundPeriod) % roundPeriod;
  const fingerprint = states.map((s) => `${s.residue}/${s.modulus}`).join('·');

  return {
    states,
    roundPeriod,
    roundPosition,
    fingerprint,
    congruenceWindow: cfg.congruenceWindow ?? 1,
  };
}

/**
 * Compute cyclical eligibility of a candidate hexagram (0..63) against active independent cycles.
 * Uses pure modular congruence intersection: how many independent cycles align with the candidate's
 * primitive bit signature modulo each cycle's length.
 */
export function evaluateCyclicalEligibility(candidateBits, cycleEval) {
  const states = cycleEval.states;
  if (!states || states.length === 0) {
    return { trit: TRIT.UNRESOLVED, alignedCount: 0, totalCycles: 0, ratio: 0.5 };
  }

  const window = Math.max(0, cycleEval.congruenceWindow ?? 1);
  let alignedCount = 0;

  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    // Map the 6-bit candidate + cycle index cleanly into [0, modulus - 1]
    const targetResidue = (candidateBits + i * 7) % s.modulus;
    const rawDiff = Math.abs(s.residue - targetResidue);
    const circularDist = Math.min(rawDiff, s.modulus - rawDiff);
    if (circularDist <= window) {
      alignedCount++;
    }
  }

  const ratio = alignedCount / states.length;
  // Intersection rule:
  //   - Majority / full intersection -> +1 Include
  //   - Partial intersection -> 0 Unresolved (open/pending)
  //   - Zero intersection -> -1 Exclude
  let trit = TRIT.UNRESOLVED;
  if (alignedCount >= Math.max(2, Math.ceil(states.length * 0.66))) {
    trit = TRIT.INCLUDE;
  } else if (alignedCount === 0) {
    trit = TRIT.EXCLUDE;
  }

  return {
    trit,
    alignedCount,
    totalCycles: states.length,
    ratio: Number(ratio.toFixed(3)),
  };
}

// ---------------------------------------------------------------------------
// 3. RECURSIVE PER-DIMENSION CONTEXTUAL ACTIVATION & SELECTION
// ---------------------------------------------------------------------------

/**
 * Evaluate contextual activation for a candidate hexagram inside a specific dimension's rules.
 * Combines:
 *   - Nuclear Extraction trit (stable vs alternating core dynamics per dimension's rule!)
 *   - Cyclical Modular Congruence trit (intersection of independent cycles)
 *   - Contextual Resonance trit (neighbor/parent/strain alignment)
 * via actual Ternary AND, OR, and STI operators — recursively available in D1..D5.
 */
export function evaluateContextualActivation({
  dimensionId = 'D1',
  dimensionIndex = 0,
  selfBits = 0,
  candidateBits = 0,
  tick = 0,
  cycleConfig = null,
  strain = 0,
  morphogenBalance = 0.5,
}) {
  const nuclear = analyzeNuclearChain(candidateBits);
  const selfNuclear = analyzeNuclearChain(selfBits);
  const cycleEval = evaluateCycles(tick, cycleConfig, dimensionIndex);
  const cyclical = evaluateCyclicalEligibility(candidateBits, cycleEval);
  const resonance = hexagramResonance(selfBits, candidateBits);

  // 1) Dimension-specific Nuclear Dynamics Trit (same 3 mechanisms, interpreted by each dimension's own rules!)
  let nuclearTrit = TRIT.UNRESOLVED;
  if (dimensionId === 'D1') {
    // Movement favors alternating kinetic nuclear cores (H#63 <-> H#64) or ascending divergence
    nuclearTrit = nuclear.attractorClass === 'alternating'
      ? TRIT.INCLUDE
      : nuclear.nuclear2Number === 1
      ? TRIT.UNRESOLVED
      : TRIT.EXCLUDE;
  } else if (dimensionId === 'D2') {
    // Evolution favors phase contrast with parent's nuclear core (transition across attractors)
    nuclearTrit = nuclear.nuclear2Number !== selfNuclear.nuclear2Number
      ? TRIT.INCLUDE
      : nuclear.attractorClass === 'alternating'
      ? TRIT.UNRESOLVED
      : TRIT.EXCLUDE;
  } else if (dimensionId === 'D3') {
    // Being favors stable grounded attractors (H#1, H#2) for mass anchoring
    nuclearTrit = nuclear.attractorClass === 'stable'
      ? TRIT.INCLUDE
      : nuclear.convergenceSteps <= 1
      ? TRIT.UNRESOLVED
      : TRIT.EXCLUDE;
  } else if (dimensionId === 'D4') {
    // Design favors structural symmetry & nuclear-16 membership
    const hex = getHexagramByBits(candidateBits);
    nuclearTrit = hex.symmetry >= 0.66 || nuclear.isInNuclear16
      ? TRIT.INCLUDE
      : hex.symmetry >= 0.33
      ? TRIT.UNRESOLVED
      : TRIT.EXCLUDE;
  } else {
    // Space (D5) emerges when nuclear resonance bridges both stable and alternating domains
    nuclearTrit = nuclear.nuclear1Number === selfNuclear.nuclear1Number
      ? TRIT.INCLUDE
      : TRIT.UNRESOLVED;
  }

  // 2) Contextual / Environmental Trit (from local resonance, morphogens, and phenotypic strain)
  let contextTrit = TRIT.UNRESOLVED;
  if (strain > 0.52) {
    // Under mechanical strain, invert normal preference via STI to trigger adaptive differentiation!
    const rawCtx = resonance > 0.55 ? TRIT.INCLUDE : TRIT.EXCLUDE;
    contextTrit = ternarySTI(rawCtx);
  } else if (resonance >= 0.62 || morphogenBalance >= 0.65) {
    contextTrit = TRIT.INCLUDE;
  } else if (resonance <= 0.25 && morphogenBalance < 0.3) {
    contextTrit = TRIT.EXCLUDE;
  }

  // 3) Combine all three mechanisms via actual Balanced Ternary Operators (AND, OR, STI):
  //    - Gate A = AND(nuclearTrit, cyclical.trit)  -> strict dual eligibility
  //    - Gate B = OR(nuclearTrit, contextTrit)     -> contextual support
  //    - If strain is high, STI flips rigid exclusions into adaptation; otherwise AND(Gate B, OR(Gate A, contextTrit))
  const gateAnd = ternaryAND(nuclearTrit, cyclical.trit);
  const gateOr = ternaryOR(nuclearTrit, contextTrit);
  const invertedConflict = ternarySTI(ternaryAND(cyclical.trit, ternarySTI(contextTrit)));
  const decisionTrit = strain > 0.52
    ? ternaryOR(gateAnd, invertedConflict)
    : ternaryAND(gateOr, ternaryOR(gateAnd, cyclical.trit));

  return {
    candidateBits: candidateBits & 63,
    candidateNumber: getHexagramByBits(candidateBits).number,
    dimensionId,
    nuclear,
    cycleEval,
    cyclical,
    trits: {
      nuclear: nuclearTrit,
      cyclical: cyclical.trit,
      context: contextTrit,
      gateAnd,
      gateOr,
      stiResolved: invertedConflict,
      final: decisionTrit,
    },
    score: Number((decisionTrit * 0.5 + cyclical.ratio * 0.3 + resonance * 0.2).toFixed(3)),
  };
}

/**
 * Select the most eligible next hexagram from a candidate neighborhood (e.g. Hamming-1 + nuclear + inverted/reversed)
 * strictly by evaluating intersection of Nuclear + Ternary + Cyclical conditions (never hardcoded!).
 */
export function selectContextualCandidate({
  dimensionId,
  dimensionIndex,
  selfBits,
  candidateList,
  tick,
  cycleConfig,
  strain = 0,
  morphogenBalance = 0.5,
}) {
  const pool = candidateList && candidateList.length > 0
    ? candidateList
    : [
        selfBits & 63,
        (selfBits ^ 0b000001) & 63,
        (selfBits ^ 0b000010) & 63,
        (selfBits ^ 0b000100) & 63,
        (selfBits ^ 0b001000) & 63,
        (selfBits ^ 0b010000) & 63,
        (selfBits ^ 0b100000) & 63,
        analyzeNuclearChain(selfBits).nuclear1Bits,
      ];

  const evaluated = pool.map((candBits) =>
    evaluateContextualActivation({
      dimensionId,
      dimensionIndex,
      selfBits,
      candidateBits: candBits,
      tick,
      cycleConfig,
      strain,
      morphogenBalance,
    })
  );

  // Partition by balanced ternary verdict: +1 Include first, 0 Unresolved second, -1 Exclude last
  const included = evaluated.filter((e) => e.trits.final === TRIT.INCLUDE);
  const unresolved = evaluated.filter((e) => e.trits.final === TRIT.UNRESOLVED);
  const excluded = evaluated.filter((e) => e.trits.final === TRIT.EXCLUDE);

  const ranked = (included.length > 0 ? included : unresolved.length > 0 ? unresolved : excluded)
    .slice()
    .sort((a, b) => b.score - a.score);

  return {
    selected: ranked[0],
    counts: {
      include: included.length,
      unresolved: unresolved.length,
      exclude: excluded.length,
    },
    candidates: evaluated,
  };
}

// ---------------------------------------------------------------------------
// 4. CONFIGURABLE GEOMETRIC EXPRESSION LATTICES (Not Hardcoded to Dimensions)
// ---------------------------------------------------------------------------

const PHI = (1 + Math.sqrt(5)) / 2;

function norm3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

// 12 exact Icosahedral vertex directions (dual of Dodecahedron face normals!)
const ICOSA_DIRS = [
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
].map(([x, y, z]) => norm3(x, y, z));

// 20 exact Dodecahedral vertex directions (8 cube corners + 12 golden-rectangle vertices)
const DODECA_DIRS = [
  [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
  [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1],
  [0, 1 / PHI, PHI], [0, -1 / PHI, PHI], [0, 1 / PHI, -PHI], [0, -1 / PHI, -PHI],
  [1 / PHI, PHI, 0], [-1 / PHI, PHI, 0], [1 / PHI, -PHI, 0], [-1 / PHI, -PHI, 0],
  [PHI, 0, 1 / PHI], [-PHI, 0, 1 / PHI], [PHI, 0, -1 / PHI], [-PHI, 0, -1 / PHI],
].map(([x, y, z]) => norm3(x, y, z));

// 16 vertices of a 4D Hypercube (Tesseract) projected into 3D via phase rotation in XW/YZ planes
function get4DHypercubeDir(slotIndex, phaseAngle = 0.45) {
  const idx = ((slotIndex % 16) + 16) % 16;
  const x = (idx & 1) ? 1 : -1;
  const y = (idx & 2) ? 1 : -1;
  const z = (idx & 4) ? 1 : -1;
  const w = (idx & 8) ? 1 : -1;
  // Rotate in (X, W) and (Y, Z) 4D planes
  const c = Math.cos(phaseAngle);
  const s = Math.sin(phaseAngle);
  const x4 = x * c - w * s;
  const w4 = x * s + w * c;
  const y4 = y * c - z * s;
  const z4 = y * s + z * c;
  // Perspective stereographic projection from 4D (w = 2.6) into 3D
  const proj = 1 / (2.6 - w4 * 0.55);
  return norm3(x4 * proj, y4 * proj, z4 * proj);
}

export const GEOMETRIC_EXPRESSIONS = {
  'natural-phyllotaxis': {
    id: 'natural-phyllotaxis',
    name: 'Golden Phyllotaxis',
    summary: '137.5° botanical spiral & organic bilateral morphing',
  },
  dodecahedral: {
    id: 'dodecahedral',
    name: 'Dodecahedral (20V)',
    summary: '12-face / 20-vertex φ-symmetry vector projection',
  },
  icosahedral: {
    id: 'icosahedral',
    name: 'Icosahedral (12V)',
    summary: '20-face / 12-vertex dual icosahedral lattice axes',
  },
  'hypercubic-4d': {
    id: 'hypercubic-4d',
    name: '4D Tesseract Projection',
    summary: '16-vertex 4D hypercube XW/YZ rotational projection',
  },
};

/**
 * Blend a morphogenesis node's native local growth vector with the active Geometric Expression
 * and its ternary/nuclear activation state — informing form without breaking structural coherence!
 */
export function applyGeometricExpression(baseDir, expressionId, slotIndex, hexBits, phase = 0, influence = 0.42) {
  if (!expressionId || expressionId === 'natural-phyllotaxis' || influence <= 0) {
    return norm3(baseDir[0], baseDir[1], baseDir[2]);
  }

  let geoDir;
  if (expressionId === 'dodecahedral') {
    geoDir = DODECA_DIRS[(slotIndex + hexBits) % DODECA_DIRS.length];
  } else if (expressionId === 'icosahedral') {
    geoDir = ICOSA_DIRS[(slotIndex + hexBits) % ICOSA_DIRS.length];
  } else if (expressionId === 'hypercubic-4d') {
    geoDir = get4DHypercubeDir(slotIndex + hexBits, 0.45 + phase * 0.35);
  } else {
    return norm3(baseDir[0], baseDir[1], baseDir[2]);
  }

  // Keep growth direction hemisphere-aligned with baseDir so organisms/vessels don't fold inward into floor
  const dot = geoDir[0] * baseDir[0] + geoDir[1] * baseDir[1] + geoDir[2] * baseDir[2];
  const sign = dot < 0 ? -1 : 1;

  return norm3(
    baseDir[0] * (1 - influence) + geoDir[0] * sign * influence,
    baseDir[1] * (1 - influence) + geoDir[1] * sign * influence,
    baseDir[2] * (1 - influence) + geoDir[2] * sign * influence
  );
}
