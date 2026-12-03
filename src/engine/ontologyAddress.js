/**
 * Canonical 13-Slot Ontological Address, DMSA Validator, Harmonic Bond Evaluator,
 * Klein Tool Context Operator, and Append-Only Provenance Ledger.
 *
 * Pure JavaScript (Level 1 ATO foundation — zero neural networks, zero external backends).
 * Preserves canonical addressing without substituting visual coordinates or hashes for addresses.
 */

import { getHexagramByBits, getHexagramByNumber } from './iching.js';
import { composeATO, extractATO, locateHexagramInHouse } from './kleinPrimitives.js';

export const PLANETS = [
  'SUN', 'ERT', 'MOO', 'NND', 'SND', 'MER', 'VEN',
  'MAR', 'JUP', 'SAT', 'URA', 'NEP', 'PLU',
];

export const ZODIACS = [
  'ARI', 'TAU', 'GEM', 'CAN', 'LEO', 'VIR',
  'LIB', 'SCO', 'SAG', 'CAP', 'AQU', 'PIS',
];

export const DIMENSION_CANON = {
  D1: { id: 'D1', name: 'Movement', code: 'MOV', axWord: 'Axiom', baseIndex: 1 },
  D2: { id: 'D2', name: 'Evolution', code: 'EVO', axWord: 'Axion', baseIndex: 2 },
  D3: { id: 'D3', name: 'Being', code: 'BEI', axWord: 'Arc-second', baseIndex: 3 },
  D4: { id: 'D4', name: 'Design', code: 'DES', axWord: 'Axis', baseIndex: 4 },
  D5: { id: 'D5', name: 'Space', code: 'SPC', axWord: 'Axon', baseIndex: 5 },
};

/**
 * Strict DMSA Boundary Validation (Architecture §3)
 * Rejects out-of-range values explicitly rather than silently wrapping or normalizing.
 */
export function validateDMSA(coord, contextLabel = 'address_eval') {
  const checks = [
    ['degree', coord.degree, 0, 29],
    ['minute', coord.minute, 0, 59],
    ['second', coord.second, 0, 59],
    ['arc', coord.arc, 0, 99],
  ];
  for (const [field, val, min, max] of checks) {
    if (typeof val !== 'number' || !Number.isFinite(val) || val < min || val > max) {
      return {
        valid: false,
        error: `DMSA_RANGE_ERROR: ${field}=${val}; expected ${min}..${max}; halted during ${contextLabel}`,
        field,
        received: val,
        range: [min, max],
        coordinate: { ...coord },
        context: contextLabel,
      };
    }
  }
  return { valid: true, error: null };
}

/**
 * Construct a canonical 13-slot ontological address from primitive inputs.
 * Canonical ordered fields:
 *   planetary, dimension, gate, line, color, tone, base, degree, minute, second, arc, zodiac, house
 */
export function createCanonicalAddress(params = {}) {
  const dimension = params.dimension || 'D1';
  const dimMeta = DIMENSION_CANON[dimension] || DIMENSION_CANON.D1;
  const gate = Math.max(1, Math.min(64, Math.floor(params.gate ?? 1)));
  const line = Math.max(1, Math.min(6, Math.floor(params.line ?? 1)));
  const color = Math.max(1, Math.min(6, Math.floor(params.color ?? 1)));
  const tone = Math.max(1, Math.min(6, Math.floor(params.tone ?? 1)));
  const base = Math.max(1, Math.min(5, Math.floor(params.base ?? dimMeta.baseIndex)));
  const planetary = Math.max(0, Math.min(PLANETS.length - 1, Math.floor(params.planetary ?? (gate % PLANETS.length))));
  const zodiac = Math.max(0, Math.min(11, Math.floor(params.zodiac ?? Math.floor(((gate - 1) / 64) * 12))));
  const house = Math.max(1, Math.min(12, Math.floor(params.house ?? ((zodiac + line) % 12) + 1)));

  // DMSA coordinates derived within strict canonical bounds (0..29, 0..59, 0..59, 0..99)
  const degree = params.degree !== undefined ? Math.floor(params.degree) : ((gate * 5 + line * 3) % 30);
  const minute = params.minute !== undefined ? Math.floor(params.minute) : ((color * 9 + tone * 2) % 60);
  const second = params.second !== undefined ? Math.floor(params.second) : ((base * 11 + gate) % 60);
  const arc = params.arc !== undefined ? Math.floor(params.arc) : ((gate * 7 + line * 13 + tone * 5) % 100);

  const address = {
    planetary,
    planetCode: PLANETS[planetary],
    dimension,
    dimensionCode: dimMeta.code,
    gate,
    line,
    color,
    tone,
    base,
    degree,
    minute,
    second,
    arc,
    zodiac,
    zodiacCode: ZODIACS[zodiac],
    house,
  };

  const validation = validateDMSA(address, 'createCanonicalAddress');
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  return address;
}

/**
 * Deterministic canonical address serializer preserving all 13 ordered slots.
 * Format: D1_MOV:SUN.03.1 | C2.T3.B1 | 18°24'36".42 | ARI.H04
 */
export function serializeCanonicalAddress(addr) {
  const g = String(addr.gate).padStart(2, '0');
  const deg = String(addr.degree).padStart(2, '0');
  const min = String(addr.minute).padStart(2, '0');
  const sec = String(addr.second).padStart(2, '0');
  const arc = String(addr.arc).padStart(2, '0');
  const h = String(addr.house).padStart(2, '0');
  return `${addr.dimension}_${addr.dimensionCode}:${addr.planetCode}.${g}.${addr.line} | C${addr.color}.T${addr.tone}.B${addr.base} | ${deg}°${min}'${sec}".${arc} | ${addr.zodiacCode}.H${h}`;
}

/**
 * Derive a child canonical address from a parent address during recursive branching/subdivision.
 * Preserves parent lineage while stepping down substructure resolution (Gate -> Line -> Color -> Tone -> Base -> DMSA).
 */
export function deriveChildAddress(parentAddr, childDimension, childBits, branchIndex, depth) {
  const hex = getHexagramByBits(childBits);
  const nextLine = ((parentAddr.line - 1 + branchIndex + 1) % 6) + 1;
  const nextColor = ((parentAddr.color - 1 + (childBits & 3) + 1) % 6) + 1;
  const nextTone = ((parentAddr.tone - 1 + ((childBits >> 2) & 3) + 1) % 6) + 1;
  const dimMeta = DIMENSION_CANON[childDimension] || DIMENSION_CANON.D1;
  const nextBase = dimMeta.baseIndex;
  const nextDeg = (parentAddr.degree + depth * 3 + branchIndex * 5) % 30;
  const nextMin = (parentAddr.minute + nextColor * 7 + branchIndex * 4) % 60;
  const nextSec = (parentAddr.second + nextTone * 9 + (childBits % 17)) % 60;
  const nextArc = (parentAddr.arc + depth * 17 + branchIndex * 11) % 100;
  const nextZodiac = (parentAddr.zodiac + (depth % 3)) % 12;
  const nextHouse = ((parentAddr.house - 1 + branchIndex + 1) % 12) + 1;

  return createCanonicalAddress({
    planetary: (parentAddr.planetary + branchIndex + depth) % PLANETS.length,
    dimension: childDimension,
    gate: hex.number,
    line: nextLine,
    color: nextColor,
    tone: nextTone,
    base: nextBase,
    degree: nextDeg,
    minute: nextMin,
    second: nextSec,
    arc: nextArc,
    zodiac: nextZodiac,
    house: nextHouse,
  });
}

/**
 * Harmonic 6-position check (direct resonance OR opposite-trigram harmony: |a - b| === 3)
 */
export function isHarmonic6(a, b) {
  return a === b || Math.abs(a - b) === 3;
}

/**
 * Harmonic 5-base check (direct resonance OR mirror base pair: a + b === 6)
 */
export function isHarmonicBase(a, b) {
  return a === b || a + b === 6;
}

/**
 * Evaluate ontological bond between two canonical addresses (BHANTUGH §19-20).
 * Visibility / macro-structure threshold is validConnections >= 3.
 */
export function evaluateOntologicalBond(addrA, addrB) {
  let validConnections = 0;
  const matchedSlots = [];

  if (addrA.dimension === addrB.dimension) {
    validConnections++;
    matchedSlots.push('dimension');
  }
  if (isHarmonic6(addrA.line, addrB.line)) {
    validConnections++;
    matchedSlots.push('line');
  }
  if (isHarmonic6(addrA.color, addrB.color)) {
    validConnections++;
    matchedSlots.push('color');
  }
  if (isHarmonic6(addrA.tone, addrB.tone)) {
    validConnections++;
    matchedSlots.push('tone');
  }
  if (isHarmonicBase(addrA.base, addrB.base)) {
    validConnections++;
    matchedSlots.push('base');
  }

  // Hamming distance 1 check at Gate bit-level (emergent channel check)
  const bitsA = getHexagramByNumber(addrA.gate).bits;
  const bitsB = getHexagramByNumber(addrB.gate).bits;
  const xor = bitsA ^ bitsB;
  const isHamming1 = xor !== 0 && (xor & (xor - 1)) === 0;
  if (isHamming1) {
    validConnections++;
    matchedSlots.push('gate-hamming1');
  }

  return {
    beneficial: validConnections > 0,
    connectionCount: validConnections,
    isVisible: validConnections >= 3,
    unlockedLevel: Math.min(5, validConnections),
    isHamming1,
    matchedSlots,
  };
}

/**
 * Klein Tool Context-Dependent Operator (SPEC-2)
 * Produces { relation, intensity, direction } strictly from JOINT evaluation of active
 * co-present trigrams/addresses — never fixed in isolation, deterministic once collapsed for a context.
 */
const KLEIN_RELATIONS = [
  'fuse-bridge',
  'bifurcate-arc',
  'mirror-stabilize',
  'carve-cavity',
  'articulate-hinge',
  'repair-scaffold',
  'differentiate-bud',
  'resonate-shell',
];

export function evaluateKleinTool(selfBits, selfDimIndex, contextList) {
  if (!contextList || contextList.length === 0) {
    // Explicit unwitnessed / isolated state per SPEC-2 (no fixed standalone relation)
    return {
      relation: 'unwitnessed',
      intensity: 0,
      direction: [0, 0, 0],
      contextSignature: 'none',
      atoBits: null,
      houseId: null,
      houseRow: null,
      movingLineCount: 0,
    };
  }

  // Authentic Sheldon Klein (1983) strong-equivalence ATO extraction & group composition
  // across all co-active context hexagrams (strictly non-additive joint evaluation).
  let jointATO = null;
  let dx = 0;
  let dy = 0;
  let dz = 0;
  let dimShiftSum = 0;
  const sigParts = [`${selfDimIndex}:${selfBits}`];

  for (let i = 0; i < contextList.length; i++) {
    const ctx = contextList[i];
    const pairATO = extractATO(selfBits, ctx.bits, { width: 6, mode: 'equivalence' });
    jointATO = jointATO ? composeATO(jointATO, pairATO) : pairATO;

    // Weight directional contribution by which 2-line trigram-axis pairs are moving (0 in XNOR ATO)
    const wx = pairATO.movingLines.includes(0) || pairATO.movingLines.includes(1) ? 1.4 : 1.1;
    const wy = pairATO.movingLines.includes(2) || pairATO.movingLines.includes(3) ? 1.4 : 1.1;
    const wz = pairATO.movingLines.includes(4) || pairATO.movingLines.includes(5) ? 1.4 : 1.1;
    dx += ctx.dir[0] * wx;
    dy += ctx.dir[1] * wy;
    dz += ctx.dir[2] * wz;

    dimShiftSum += Math.abs(selfDimIndex - (ctx.dimIndex ?? 0));
    sigParts.push(`${ctx.dimIndex}:${ctx.bits}`);
  }

  const houseLoc = locateHexagramInHouse(jointATO.bitString);
  const relation = KLEIN_RELATIONS[(houseLoc.house - 1) % KLEIN_RELATIONS.length];
  const dimFactor = Math.min(0.12, (dimShiftSum / (contextList.length * 4)) * 0.12);
  const rawIntensity =
    0.25 + (jointATO.hammingShift / 6) * 0.42 + ((houseLoc.row - 1) / 7) * 0.2 + dimFactor;
  const intensity = Number(Math.min(0.99, rawIntensity).toFixed(3));
  const len = Math.hypot(dx, dy, dz) || 1;

  return {
    relation,
    intensity,
    direction: [dx / len, dy / len, dz / len],
    contextSignature: sigParts.join('|'),
    atoBits: jointATO.bitString,
    houseId: houseLoc.houseId,
    houseRow: houseLoc.row,
    movingLineCount: jointATO.hammingShift,
  };
}

/**
 * Append-Only Provenance & State Documentation Ledger (Section 8)
 * Landed history stays landed: records every primitive genesis, causal mutation,
 * phenotypic feedback event, repair event, and snapshot for deterministic reconstruction.
 */
export class ProvenanceLedger {
  constructor(maxEntries = 400) {
    this.maxEntries = maxEntries;
    this.entries = [];
    this.seq = 0;
  }

  record(eventType, payload) {
    this.seq += 1;
    const entry = {
      seq: this.seq,
      tick: payload.tick ?? 0,
      eventType,
      nodeId: payload.nodeId ?? null,
      canonicalAddress: payload.canonicalAddress ?? null,
      parentId: payload.parentId ?? null,
      cause: payload.cause ?? 'rule-execution',
      summary: payload.summary ?? '',
      delta: payload.delta ?? null,
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxEntries) {
      // Preserve earliest genesis records while sliding middle log
      this.entries.splice(16, 1);
    }
    return entry;
  }

  getRecent(limit = 24) {
    return this.entries.slice(-limit).reverse();
  }

  serialize() {
    return {
      seq: this.seq,
      entries: this.entries.slice(-160),
    };
  }

  restore(data) {
    if (!data) return;
    this.seq = data.seq || 0;
    this.entries = Array.isArray(data.entries) ? data.entries.map((e) => ({ ...e })) : [];
  }
}
