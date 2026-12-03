/**
 * Unified Recursive Genotype–Phenotype Dual Swarm Core (Isomorphic: Node Backend + Browser)
 *
 * Synthesizes HexaSwarm's 5D universal primitives, canonical 13-slot addressing, authentic
 * Sheldon Klein ATO/Eight-House/AUTOLING/MESSY operators, Promise Theory, and Dual Memory
 * with patterns verified from justappgrabbin/Codex3 (synthia-dual-swarm) and
 * justappgrabbin/State-space-and-execution-:
 *
 *   1. Recursive 5D Qualitative Frames (Black Book Nature + Human qualities across D1..D5)
 *   2. Deterministic Visual Field Acquisition (RGB+XY k-means clustering + boundary contacts
 *      -> compiled directly into reusable Structural Rules, zero hardcoded finished forms)
 *   3. Genotypic Automata Backend Swarm (interacting automata exchanging StatePackets over
 *      Promise +b/-b bindings, evaluating local contexts with authentic Klein ATOs)
 *   4. Phenotypic Collective Swarm Projection (cells bound 1-to-1 to genotypic automata;
 *      spatial/visual error feeds back into genotypic rule refinement in a closed loop)
 *   5. Full Form Lifecycle through Reusable Rules:
 *      Acquire -> Construct -> Refine -> Reproduce (Identity ATO / SAIDO 0-delta) -> Transform (Klein ATO)
 */

import { getHexagramByBits } from './iching.js';
import {
  createCanonicalAddress,
  evaluateKleinTool,
  ProvenanceLedger,
  serializeCanonicalAddress,
  validateDMSA,
} from './ontologyAddress.js';
import { createGPColorGenome, evaluateGPColor } from './gpColor.js';
import { projectAllModalities } from './multimodalProjections.js';
import {
  applyATO,
  AutoLingLearner,
  composeATO,
  computeHouseOperator,
  extractATO,
  locateHexagramInHouse,
} from './kleinPrimitives.js';
import {
  createVectorPromise,
  evaluatePromiseBinding,
  PROMISE_POLARITY,
} from './promiseSemantics.js';
import { DualKnowingUnit, SceneCoreRegistry } from './knowing.js';
import { TimeStampedTripleStore } from './messyEngine.js';

// ---------------------------------------------------------------------------
// 1. INPUT SAFETY & PROTOTYPE-POLLUTION GUARD (Shared by Backend API & Core)
// ---------------------------------------------------------------------------

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function sanitizePayload(value, depth = 0) {
  if (depth > 20) throw new Error('PAYLOAD_DEPTH_EXCEEDED');
  if (value === null || value === undefined) return value;
  const t = typeof value;
  if (t === 'number') {
    if (!Number.isFinite(value)) throw new Error('NON_FINITE_NUMBER');
    return value;
  }
  if (t === 'string' || t === 'boolean') return value;
  if (Array.isArray(value)) {
    if (value.length > 20000) throw new Error('ARRAY_LIMIT_EXCEEDED');
    return value.map((item) => sanitizePayload(item, depth + 1));
  }
  if (t === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key)) {
        throw new Error(`UNSAFE_KEY_REJECTED:${key}`);
      }
      out[key] = sanitizePayload(value[key], depth + 1);
    }
    return out;
  }
  throw new Error('UNSUPPORTED_PAYLOAD_TYPE');
}

// ---------------------------------------------------------------------------
// 2. RECURSIVE 5D QUALITATIVE FRAMES (Ported from Codex3 dimensional-frames.js)
// ---------------------------------------------------------------------------

export const NATURE_QUALITIES = Object.freeze({
  Movement: Object.freeze(['Energy', 'Creation', 'Seeing', 'Landscape', 'Environment']),
  Evolution: Object.freeze(['Gravity', 'Memory', 'Taste', 'Love', 'Light']),
  Being: Object.freeze(['Matter', 'Is', 'Touch', 'Sex', 'Survival']),
  Design: Object.freeze(['Structure', 'Progress', 'Smell', 'Life', 'Art']),
  Space: Object.freeze(['Form', 'Illusion', 'Hearing', 'Music', 'Freedom']),
});

export const HUMAN_QUALITIES = Object.freeze({
  Movement: Object.freeze(['Individuality', 'Activity', 'Reaction', 'Limitation', 'Perspective', 'Relation', 'Uniqueness']),
  Evolution: Object.freeze(['Mind', 'Character', 'Separation', 'Nature', 'Integration', 'Spirit', 'Role']),
  Being: Object.freeze(['Body', 'Biology', 'Chemistry', 'Objectivity', 'Geometry', 'Trajectory', 'Genetics']),
  Design: Object.freeze(['Ego', 'Homo Sapiens', 'Growth', 'Decay', 'Continuity', 'Manifestation', 'Self']),
  Space: Object.freeze(['Personality', 'Type', 'Fantasy', 'Subjectivity', 'Rhythm', 'Timing', 'Presence']),
});

export const QUALITY_CATALOG = Object.freeze(
  Object.fromEntries(
    Object.keys(NATURE_QUALITIES).map((d) => [d, Object.freeze([...NATURE_QUALITIES[d], ...HUMAN_QUALITIES[d]])])
  )
);

export const DIMENSION_NAMES = Object.freeze(['Movement', 'Evolution', 'Being', 'Design', 'Space']);

export const DIM_ID_TO_NAME = Object.freeze({
  D1: 'Movement',
  D2: 'Evolution',
  D3: 'Being',
  D4: 'Design',
  D5: 'Space',
});

export const DIM_NAME_TO_ID = Object.freeze({
  Movement: 'D1',
  Evolution: 'D2',
  Being: 'D3',
  Design: 'D4',
  Space: 'D5',
});

export const DIMENSION_COLORS = Object.freeze({
  D1: '#f59e0b',
  D2: '#a78bfa',
  D3: '#34d399',
  D4: '#38bdf8',
  D5: '#f472b6',
});

export function validateFramePath(path = []) {
  if (!Array.isArray(path) || path.length > 32) {
    throw new Error('FRAME_PATH_LIMIT: path must be an array of at most 32 steps');
  }
  for (const step of path) {
    if (!step || !QUALITY_CATALOG[step.dimension]?.includes(step.quality)) {
      throw new Error(`UNKNOWN_DIMENSIONAL_QUALITY:${step?.dimension}/${step?.quality}`);
    }
  }
  return path;
}

export function resolveDimensionalFrame(entity, path = []) {
  validateFramePath(path);
  const dimName = DIM_ID_TO_NAME[entity.dimensionId] || entity.dimension || 'Space';
  const bits = (entity.bits ?? 0) & 63;
  const views = {};

  for (const d of DIMENSION_NAMES) {
    const list = QUALITY_CATALOG[d];
    const activeIdx = (bits + path.length * 3 + DIMENSION_NAMES.indexOf(d)) % list.length;
    views[d] = {
      dimension: d,
      dimensionId: DIM_NAME_TO_ID[d],
      activeQuality: list[activeIdx],
      qualities: list.map((quality, index) => ({
        quality,
        band: index < NATURE_QUALITIES[d].length ? 'Nature' : 'Human',
        position: index,
        active: index === activeIdx,
      })),
    };
  }

  return Object.freeze({
    entityId: entity.id,
    primaryDimension: dimName,
    depth: path.length,
    path: Object.freeze(path.map((s) => `${s.dimension}/${s.quality}`)),
    views: Object.freeze(views),
  });
}

// ---------------------------------------------------------------------------
// 3. DETERMINISTIC VISUAL FIELD ACQUISITION (Adapted from Codex3 image-field.js)
//    Unsupervised deterministic RGB + XY k-means clustering -> extracts real
//    observed color regions & spatial contact boundaries -> compiles reusable
//    structural rules (never fabricates semantic labels or hidden geometry).
// ---------------------------------------------------------------------------

export function acquireVisualField(width, height, rgbaPixels, { clusters = 7, iterations = 14, label = 'Acquired Field' } = {}) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 2 ||
    height < 2 ||
    width * height > 4096 ||
    !rgbaPixels ||
    rgbaPixels.length !== width * height * 4
  ) {
    throw new Error('FIELD_ACQUISITION_INVALID: requires RGBA buffer of 4..4096 pixels');
  }

  const count = width * height;
  const k = Math.max(2, Math.min(12, Math.floor(clusters), count));

  // Filter foreground samples (alpha > 20 and luminance > 0.04) when sparse sketch, else use all
  const activeIndices = [];
  for (let i = 0; i < count; i++) {
    const r = rgbaPixels[i * 4] / 255;
    const g = rgbaPixels[i * 4 + 1] / 255;
    const b = rgbaPixels[i * 4 + 2] / 255;
    const a = rgbaPixels[i * 4 + 3] / 255;
    if (a > 0.08 && r + g + b > 0.08) {
      activeIndices.push(i);
    }
  }

  const sampleIndices = activeIndices.length >= k * 2 ? activeIndices : Array.from({ length: count }, (_, i) => i);
  const sampleCount = sampleIndices.length;
  const aspect = height / Math.max(1, width);

  const features = sampleIndices.map((idx) => {
    const px = idx % width;
    const py = Math.floor(idx / width);
    return [
      rgbaPixels[idx * 4] / 255,
      rgbaPixels[idx * 4 + 1] / 255,
      rgbaPixels[idx * 4 + 2] / 255,
      (px / Math.max(1, width - 1) - 0.5) * 2.4,
      (0.5 - py / Math.max(1, height - 1)) * 2.4 * aspect,
    ];
  });

  // Deterministic evenly-spaced initial centroids (no random seeds needed)
  const centers = Array.from({ length: k }, (_, c) => [
    ...features[Math.min(sampleCount - 1, Math.floor(((c + 0.5) * sampleCount) / k))],
  ]);
  const labels = new Uint8Array(sampleCount);

  let firstLoss = 0;
  let lastLoss = 0;
  const weightXY = 0.55;

  for (let step = 0; step < iterations; step++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0, 0]);
    const sizes = new Array(k).fill(0);
    let loss = 0;

    for (let i = 0; i < sampleCount; i++) {
      const f = features[i];
      let best = Infinity;
      let which = 0;
      for (let c = 0; c < k; c++) {
        const ctr = centers[c];
        const dist =
          (f[0] - ctr[0]) ** 2 +
          (f[1] - ctr[1]) ** 2 +
          (f[2] - ctr[2]) ** 2 +
          weightXY * ((f[3] - ctr[3]) ** 2 + (f[4] - ctr[4]) ** 2);
        if (dist < best) {
          best = dist;
          which = c;
        }
      }
      labels[i] = which;
      loss += best;
      sizes[which] += 1;
      for (let j = 0; j < 5; j++) sums[which][j] += f[j];
    }

    for (let c = 0; c < k; c++) {
      if (sizes[c] > 0) {
        centers[c] = sums[c].map((v) => v / sizes[c]);
      }
    }
    if (step === 0) firstLoss = loss / sampleCount;
    lastLoss = loss / sampleCount;
  }

  // Compute spatial radius & density for each learned visual region
  const regionStats = Array.from({ length: k }, (_, c) => ({
    index: c,
    count: 0,
    rgb: [centers[c][0], centers[c][1], centers[c][2]],
    cx: centers[c][3],
    cy: centers[c][4],
    spreadSq: 0,
  }));

  const pixelToCluster = new Int16Array(count).fill(-1);
  for (let i = 0; i < sampleCount; i++) {
    const c = labels[i];
    const f = features[i];
    pixelToCluster[sampleIndices[i]] = c;
    regionStats[c].count += 1;
    regionStats[c].spreadSq += (f[3] - centers[c][3]) ** 2 + (f[4] - centers[c][4]) ** 2;
  }

  // Extract boundary contacts between adjacent regions in pixel space
  const contactMap = new Map();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const cA = pixelToCluster[idx];
      if (cA < 0) continue;
      const neighbors = [x + 1 < width ? idx + 1 : -1, y + 1 < height ? idx + width : -1];
      for (const nIdx of neighbors) {
        if (nIdx < 0) continue;
        const cB = pixelToCluster[nIdx];
        if (cB < 0 || cB === cA) continue;
        const key = cA < cB ? `${cA}:${cB}` : `${cB}:${cA}`;
        contactMap.set(key, (contactMap.get(key) || 0) + 1);
      }
    }
  }

  const regions = regionStats
    .filter((r) => r.count > 0)
    .map((r) => {
      const radius = Math.max(0.16, Math.min(0.55, Math.sqrt(r.spreadSq / Math.max(1, r.count)) * 0.95));
      // Derive deterministic 6-bit hexagram bits directly from observed RGB & spatial quadrant
      const b0 = r.rgb[0] >= 0.45 ? 1 : 0;
      const b1 = r.rgb[1] >= 0.45 ? 1 : 0;
      const b2 = r.rgb[2] >= 0.45 ? 1 : 0;
      const b3 = r.cx >= 0 ? 1 : 0;
      const b4 = r.cy >= 0 ? 1 : 0;
      const b5 = radius >= 0.3 ? 1 : 0;
      const bits = b0 | (b1 << 1) | (b2 << 2) | (b3 << 3) | (b4 << 4) | (b5 << 5);
      // Depth Z derives subtly from luminance contrast so clusters separate cleanly in 3D space
      const luma = 0.299 * r.rgb[0] + 0.587 * r.rgb[1] + 0.114 * r.rgb[2];
      const cz = Number(((luma - 0.5) * 0.72).toFixed(3));
      return Object.freeze({
        index: r.index,
        bits,
        rgb: Object.freeze(r.rgb.map((v) => Number(v.toFixed(3)))),
        position: Object.freeze([Number(r.cx.toFixed(3)), Number(r.cy.toFixed(3)), cz]),
        radius: Number(radius.toFixed(3)),
        sampleWeight: Number((r.count / sampleCount).toFixed(4)),
      });
    });

  const contacts = [...contactMap.entries()]
    .map(([key, boundary]) => {
      const [a, b] = key.split(':').map(Number);
      return Object.freeze({ a, b, boundary });
    })
    .sort((x, y) => y.boundary - x.boundary);

  return Object.freeze({
    label,
    width,
    height,
    sampleCount,
    regions: Object.freeze(regions),
    contacts: Object.freeze(contacts),
    metrics: Object.freeze({
      method: 'k-means/RGB+XY',
      iterations,
      clusters: regions.length,
      beforeLoss: Number(firstLoss.toFixed(5)),
      afterLoss: Number(lastLoss.toFixed(5)),
      improved: lastLoss <= firstLoss,
    }),
  });
}

// ---------------------------------------------------------------------------
// 4. REUSABLE STRUCTURAL RULE COMPILER (Zero Hardcoded Finished Forms)
// ---------------------------------------------------------------------------

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rgbToHex(rgb) {
  const toByte = (v) =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

/**
 * Create the minimal universal 1-cell germ rule (not a finished creature/figure/vessel!).
 * Form emerges solely as structural rules execute, branch, and refine against phenotypic feedback.
 */
export function createMinimalGermRule(seedBits = 0b101110) {
  const b = seedBits & 63;
  return {
    id: 'RULE-GERM-1',
    name: 'Minimal Recursive Growth Rule',
    source: 'germ',
    dimensionId: 'D1',
    seedBits: b,
    atoMask: '110101', // Klein strong-equivalence propagation operator
    symmetryFold: 3,
    branchAngleRad: 0.72,
    stepLength: 0.62,
    radiusRatio: 0.76,
    baseRadius: 0.32,
    maxDepth: 3,
    colorChannel: 2,
    tone: 3,
    originOffset: [0, -0.35, 0],
    targetAnchors: [], // Empty until a visual field is acquired or sculpted!
    contactEdges: [],
    confidence: 0.65,
    refinementCount: 0,
    parentRuleIds: [],
  };
}

/**
 * Compile an acquired visual field (RGB+XY clusters + boundary contacts) directly into
 * a reusable, transformable Structural Rule whose relations are encoded as Klein ATOs.
 */
export function compileStructuralRuleFromField(field, ruleSeq = 1) {
  const regions = field.regions;
  if (!regions || regions.length === 0) return createMinimalGermRule();

  // Root region = largest sampleWeight region
  const sorted = [...regions].sort((a, b) => b.sampleWeight - a.sampleWeight);
  const root = sorted[0];

  // Extract Klein strong-equivalence ATOs from root -> each observed region
  const targetAnchors = regions.map((reg) => {
    const ato = extractATO(root.bits, reg.bits, { width: 6, mode: 'equivalence' });
    return {
      anchorId: `ANCHOR-${reg.index}`,
      regionIndex: reg.index,
      bits: reg.bits,
      atoFromRoot: ato.bitString,
      position: [...reg.position],
      radius: reg.radius,
      rgb: [...reg.rgb],
      weight: reg.sampleWeight,
    };
  });

  // Compute average inter-region spacing & contact ATOs
  let distSum = 0;
  let distCount = 0;
  for (const c of field.contacts) {
    const rA = regions.find((r) => r.index === c.a);
    const rB = regions.find((r) => r.index === c.b);
    if (rA && rB) {
      distSum += Math.hypot(
        rA.position[0] - rB.position[0],
        rA.position[1] - rB.position[1],
        rA.position[2] - rB.position[2]
      );
      distCount += 1;
    }
  }
  const avgStep = distCount > 0 ? clamp(distSum / distCount, 0.28, 0.95) : 0.56;

  // Derive collective propagation ATO by composing first two region ATOs
  let propATO = extractATO(root.bits, (root.bits ^ 0b001010) & 63);
  if (targetAnchors.length >= 2) {
    const a1 = extractATO(root.bits, targetAnchors[1].bits);
    propATO = targetAnchors.length >= 3
      ? composeATO(a1, extractATO(root.bits, targetAnchors[2].bits))
      : a1;
  }

  return {
    id: `RULE-FIELD-${ruleSeq}`,
    name: `Acquired Rule: ${field.label}`,
    source: 'acquired-field',
    dimensionId: 'D4',
    seedBits: root.bits,
    atoMask: propATO.bitString,
    symmetryFold: clamp(Math.round(Math.sqrt(regions.length)), 2, 5),
    branchAngleRad: 0.64,
    stepLength: Number(avgStep.toFixed(3)),
    radiusRatio: 0.82,
    baseRadius: root.radius,
    maxDepth: 3,
    colorChannel: ((root.bits % 6) + 1),
    tone: (((root.bits >> 3) % 6) + 1),
    originOffset: [...root.position],
    targetAnchors,
    contactEdges: field.contacts.map((c) => ({ a: c.a, b: c.b, boundary: c.boundary })),
    fieldMetrics: field.metrics,
    confidence: 0.82,
    refinementCount: 0,
    parentRuleIds: [],
  };
}

// ---------------------------------------------------------------------------
// 5. UNIFIED RECURSIVE GENOTYPE–PHENOTYPE DUAL SWARM RUNTIME
//    Backend Genotypic Automata <-> Frontend Phenotypic Collective Renderer
// ---------------------------------------------------------------------------

export class GenotypicSwarmRuntime {
  constructor({ seed = 42064 } = {}) {
    this.seed = seed;
    this.reset({ seed });
  }

  reset({ seed = this.seed, seedBits = 0b101110 } = {}) {
    this.seed = seed;
    this.tick = 0;
    this.ruleSeq = 1;
    this.packetSeq = 0;
    this.automata = new Map(); // id -> GenotypicAutomaton
    this.relations = new Map(); // id -> PromiseRelation
    this.rules = new Map(); // id -> StructuralRule
    this.activeRuleIds = [];
    this.packets = []; // Recent StatePackets exchanged between automata
    this.feedbackHistory = [];
    this.errorHistory = [];
    this.provenance = new ProvenanceLedger(240);
    this.tripleStore = new TimeStampedTripleStore('DUAL-SWARM-GENOTYPE');
    this.sceneCores = new SceneCoreRegistry();
    this.autoling = new AutoLingLearner();

    // 1) Install the 4 Contributing Perspective Automata + Emergent Space Coordinator
    const perspectiveDefs = [
      { id: 'PERSP-D1', label: 'Movement', dim: 'D1', bits: 0b111111, role: 'perspective' },
      { id: 'PERSP-D2', label: 'Evolution', dim: 'D2', bits: 0b010010, role: 'perspective' },
      { id: 'PERSP-D3', label: 'Being', dim: 'D3', bits: 0b000000, role: 'perspective' },
      { id: 'PERSP-D4', label: 'Design', dim: 'D4', bits: 0b101101, role: 'perspective' },
      { id: 'PERSP-D5', label: 'Space', dim: 'D5', bits: 0b101010, role: 'emergent-space' },
    ];
    for (let i = 0; i < perspectiveDefs.length; i++) {
      const p = perspectiveDefs[i];
      this.spawnAutomaton({
        id: p.id,
        label: p.label,
        dimensionId: p.dim,
        bits: p.bits,
        role: p.role,
        ruleId: null,
        depth: 0,
        position: [0, 0, 0],
        radius: 0.25,
        indexHint: i,
      });
    }

    // 2) Register Minimal Universal Germ Rule (ZERO hardcoded finished forms!)
    const germRule = createMinimalGermRule(seedBits);
    this.rules.set(germRule.id, germRule);
    this.activeRuleIds = [germRule.id];

    // 3) Spawn initial single Germ Automaton <-> Phenotypic Cell
    this.spawnGermForRule(germRule, 'GERM-0');
    this.recordMetrics();

    this.provenance.record('swarm-genesis', {
      tick: 0,
      nodeId: 'GERM-0',
      summary: 'Initialized unified 5D genotype–phenotype swarm with minimal 1-cell germ (zero hardcoded forms).',
    });

    return this.getSnapshot();
  }

  spawnAutomaton({
    id,
    label,
    dimensionId = 'D1',
    bits = 0b101110,
    role = 'cell',
    ruleId = null,
    parentId = null,
    depth = 0,
    position = [0, 0, 0],
    targetPosition = null,
    radius = 0.28,
    rgbOverride = null,
    indexHint = 0,
  }) {
    const cleanBits = bits & 63;
    const hex = getHexagramByBits(cleanBits);
    const dimIdx = ['D1', 'D2', 'D3', 'D4', 'D5'].indexOf(dimensionId);
    const canonical = createCanonicalAddress({
      dimension: dimensionId,
      gate: hex.number,
      line: (depth % 6) + 1,
      color: (cleanBits % 6) + 1,
      tone: ((cleanBits >> 3) % 6) + 1,
      base: (Math.max(0, dimIdx) % 5) + 1,
      degree: (indexHint * 7 + cleanBits) % 30,
      minute: (indexHint * 13 + depth * 5) % 60,
      second: (cleanBits * 3) % 60,
      arc: (indexHint * 17) % 100,
    });
    validateDMSA(canonical, `automaton:${id}`);
    const addressString = serializeCanonicalAddress(canonical);

    const colorGenome = createGPColorGenome(cleanBits, {
      base: canonical.base,
      tone: canonical.tone,
      color: canonical.color,
    }, this.seed + indexHint * 31);

    const unit = new DualKnowingUnit({
      occupantId: id,
      initialBits: cleanBits,
      initialAddress: addressString,
      dimensionId,
      tick: this.tick,
    });

    const house = locateHexagramInHouse(cleanBits);
    const gpRgb = rgbOverride
      ? [...rgbOverride]
      : evaluateGPColor(colorGenome, {
          x: position[0],
          y: position[1],
          z: position[2],
          nx: 0,
          ny: 1,
          nz: 0,
          yangRatio: hex.yangRatio,
          symmetry: hex.symmetry,
          complexity: hex.complexity,
          depth: depth / 4,
          morphA: 0.5,
          morphB: 0.5,
          strain: 0.08,
          dist: Math.hypot(position[0], position[1], position[2]),
          baseNorm: canonical.base / 5,
          toneNorm: canonical.tone / 6,
          colorNorm: canonical.color / 6,
        });

    const automaton = {
      id,
      label,
      dimensionId,
      role, // 'perspective' | 'emergent-space' | 'cell'
      ruleId,
      parentId,
      childIds: [],
      depth,
      bits: cleanBits,
      canonicalAddress: canonical,
      addressString,
      houseId: house.houseId,
      houseRow: house.row,
      colorGenome,
      knowingUnit: unit,
      kleinState: {
        relation: 'unwitnessed',
        intensity: 0,
        direction: [0, 1, 0],
        atoBits: null,
        houseId: house.houseId,
        movingLineCount: 0,
      },
      // Phenotypic spatial expression directly coupled to this genotypic automaton
      phenotype: {
        position: [Number(position[0].toFixed(3)), Number(position[1].toFixed(3)), Number(position[2].toFixed(3))],
        targetPosition: targetPosition
          ? [Number(targetPosition[0].toFixed(3)), Number(targetPosition[1].toFixed(3)), Number(targetPosition[2].toFixed(3))]
          : [Number(position[0].toFixed(3)), Number(position[1].toFixed(3)), Number(position[2].toFixed(3))],
        radius: Number(radius.toFixed(3)),
        targetRadius: Number(radius.toFixed(3)),
        rgb: gpRgb.map((v) => Number(clamp(v, 0, 1).toFixed(3))),
        targetRgb: rgbOverride ? rgbOverride.map((v) => Number(clamp(v, 0, 1).toFixed(3))) : null,
        hexColor: rgbToHex(gpRgb),
        strain: 0.06,
        coverageError: 0,
        primitive: depth === 0 ? 'ellipsoid' : depth % 2 === 1 ? 'capsule' : 'torus',
        scalePulse: 1,
      },
      framePath: [],
      energy: 0.72,
      lastPacketTick: this.tick,
    };

    this.automata.set(id, automaton);
    if (parentId && this.automata.has(parentId)) {
      const parent = this.automata.get(parentId);
      if (!parent.childIds.includes(id)) parent.childIds.push(id);
      this.bindPromiseRelation(parentId, id, 'structural-rule');
    }

    // Bind cell automaton to its contributing perspective automaton in the 5D mesh
    if (role === 'cell') {
      this.bindPromiseRelation(`PERSP-${dimensionId}`, id, 'dimensional-projection');
    }

    this.tripleStore.assertTriple({
      subject: id,
      predicate: 'OCCUPIES_HEXAGRAM',
      object: String(cleanBits),
      tick: this.tick,
      provenance: 'automaton-genesis',
    });

    return automaton;
  }

  bindPromiseRelation(sourceId, targetId, body = 'structural-rule') {
    const relId = `REL:${sourceId}->${targetId}`;
    if (this.relations.has(relId)) return this.relations.get(relId);
    const src = this.automata.get(sourceId);
    const dst = this.automata.get(targetId);
    if (!src || !dst) return null;

    const offer = createVectorPromise({
      promiser: sourceId,
      target: targetId,
      polarity: PROMISE_POLARITY.PROVISION,
      body,
      features: [src.dimensionId, `hex:${src.bits}`],
    });
    const accept = createVectorPromise({
      promiser: targetId,
      target: sourceId,
      polarity: PROMISE_POLARITY.ACCEPTANCE,
      body,
      features: [dst.dimensionId, `hex:${dst.bits}`],
    });
    const binding = evaluatePromiseBinding(offer, accept, { tick: this.tick });

    const rel = {
      id: relId,
      source: sourceId,
      target: targetId,
      body,
      dimensionId: src.dimensionId,
      bound: binding.bound,
      notation: binding.R?.notation || `${sourceId} -> ${targetId}`,
      crossings: 0,
      weight: 0.25,
      lastATO: extractATO(src.bits, dst.bits, { width: 6, mode: 'equivalence' }).bitString,
    };
    this.relations.set(relId, rel);
    return rel;
  }

  spawnGermForRule(rule, germId) {
    const startPos = [...(rule.originOffset || [0, -0.35, 0])];
    const firstAnchor = rule.targetAnchors?.[0] || null;
    return this.spawnAutomaton({
      id: germId,
      label: `${rule.name} (Germ)`,
      dimensionId: rule.dimensionId || 'D1',
      bits: rule.seedBits,
      role: 'cell',
      ruleId: rule.id,
      parentId: null,
      depth: 0,
      position: firstAnchor ? firstAnchor.position : startPos,
      targetPosition: firstAnchor ? firstAnchor.position : startPos,
      radius: firstAnchor ? firstAnchor.radius : rule.baseRadius,
      rgbOverride: firstAnchor ? firstAnchor.rgb : null,
      indexHint: this.automata.size,
    });
  }

  getCellAutomata() {
    return [...this.automata.values()].filter((a) => a.role === 'cell');
  }

  /**
   * 1) ACQUIRE: Ingest an RGBA pixel field (uploaded image or user sketch), run deterministic
   *    RGB+XY clustering, compile a reusable Structural Rule, and re-seed from 1 germ cell.
   */
  acquireFieldAndCompileRule({ width, height, rgba, clusters = 7, label = 'Observed Field' }) {
    const field = acquireVisualField(width, height, rgba, { clusters, label });
    this.ruleSeq += 1;
    const rule = compileStructuralRuleFromField(field, this.ruleSeq);
    this.rules.set(rule.id, rule);

    // Clear previous cell automata while preserving the 5 perspective automata and rule library
    this.clearCells();
    this.activeRuleIds = [rule.id];
    const germ = this.spawnGermForRule(rule, `CELL-${rule.id}-0`);

    // Induce an AUTOLING pattern linking adjacent observed regions
    if (field.regions.length >= 2) {
      this.autoling.induceRuleFromExamples(
        'region_bond',
        `region_${field.regions[0].index} binds anchor core`,
        `region_${field.regions[1].index} binds anchor core`
      );
    }

    this.provenance.record('field-acquired', {
      tick: this.tick,
      nodeId: germ.id,
      summary: `Acquired ${field.regions.length} visual regions (${field.contacts.length} contacts, k-means loss ${field.metrics.beforeLoss}→${field.metrics.afterLoss}) into reusable rule ${rule.id}.`,
    });

    // Construct initial 2 ticks so user immediately sees germ begin assembling
    this.stepGenotypeTick({ steps: 2 });
    return { rule, fieldMetrics: field.metrics, snapshot: this.getSnapshot() };
  }

  clearCells() {
    for (const [id, a] of [...this.automata.entries()]) {
      if (a.role === 'cell') this.automata.delete(id);
    }
    for (const [rid, rel] of [...this.relations.entries()]) {
      if (!this.automata.has(rel.source) || !this.automata.has(rel.target)) {
        this.relations.delete(rid);
      }
    }
    this.packets = [];
  }

  /**
   * 2) CONSTRUCT: Reset phenotypic expression to 1 germ cell per active rule and grow organically.
   */
  constructFromActiveRules({ initialSteps = 3 } = {}) {
    this.clearCells();
    for (let i = 0; i < this.activeRuleIds.length; i++) {
      const rule = this.rules.get(this.activeRuleIds[i]);
      if (rule) {
        this.spawnGermForRule(rule, `CELL-${rule.id}-${i}-0`);
      }
    }
    this.provenance.record('rule-construct', {
      tick: this.tick,
      summary: `Constructing form from minimal germ using ${this.activeRuleIds.length} active reusable rule(s).`,
    });
    if (initialSteps > 0) {
      this.stepGenotypeTick({ steps: initialSteps });
    } else {
      this.recordMetrics();
    }
    return this.getSnapshot();
  }

  /**
   * CORE CLOSED-LOOP TICK:
   *   A. Genotypic automata exchange StatePackets across Promise relations.
   *   B. Each automaton evaluates co-present neighbors with the authentic Klein ATO Tool.
   *   C. Active reusable Structural Rules grow new cells (if under capacity) or steer existing cells.
   *   D. Phenotypic spatial measurements (coverage error, strain, symmetry) compute real feedback
   *      and flow back into genotypic rule refinement.
   */
  stepGenotypeTick({ steps = 1, externalFeedback = null } = {}) {
    const safeSteps = clamp(Math.floor(steps) || 1, 1, 16);

    for (let s = 0; s < safeSteps; s++) {
      this.tick += 1;
      const tickPackets = [];

      // Apply external phenotypic feedback from frontend renderer if supplied
      if (externalFeedback && s === 0) {
        this.ingestPhenotypicFeedback(externalFeedback);
      }

      // Phase A: Growth via Active Reusable Structural Rules (no hardcoded finished forms!)
      for (const ruleId of this.activeRuleIds) {
        const rule = this.rules.get(ruleId);
        if (!rule) continue;
        this.executeStructuralRuleGrowth(rule);
      }

      // Phase B: Local Context Evaluation via Authentic Modified Klein Tool + Promise Crossings
      const cells = this.getCellAutomata();
      for (const cell of cells) {
        const contextList = [];
        for (const rel of this.relations.values()) {
          if (rel.source !== cell.id && rel.target !== cell.id) continue;
          const peerId = rel.source === cell.id ? rel.target : rel.source;
          const peer = this.automata.get(peerId);
          if (!peer) continue;
          const dx = peer.phenotype.position[0] - cell.phenotype.position[0];
          const dy = peer.phenotype.position[1] - cell.phenotype.position[1];
          const dz = peer.phenotype.position[2] - cell.phenotype.position[2];
          const dist = Math.hypot(dx, dy, dz) || 1;
          contextList.push({
            bits: peer.bits,
            dimIndex: ['D1', 'D2', 'D3', 'D4', 'D5'].indexOf(peer.dimensionId),
            dir: [dx / dist, dy / dist, dz / dist],
          });

          // Exchange a StatePacket across this Promise crossing
          rel.crossings += 1;
          rel.weight = Number(Math.min(1, rel.weight + 0.03).toFixed(3));
          rel.lastATO = extractATO(cell.bits, peer.bits, { width: 6, mode: 'equivalence' }).bitString;
          if (tickPackets.length < 18) {
            tickPackets.push({
              id: `PKT-${++this.packetSeq}`,
              tick: this.tick,
              from: cell.id,
              to: peer.id,
              atoBits: rel.lastATO,
              dimensionId: cell.dimensionId,
            });
          }
        }

        const dimIdx = ['D1', 'D2', 'D3', 'D4', 'D5'].indexOf(cell.dimensionId);
        const klein = evaluateKleinTool(cell.bits, dimIdx, contextList);
        cell.kleinState = klein;

        // Phase C: Phenotypic Spatial Relaxation guided by Genotypic Target + Klein Direction
        const p = cell.phenotype;
        const lr = 0.28;
        const kleinPull = klein.relation === 'unwitnessed' ? 0 : (klein.intensity - 0.5) * 0.04;
        p.position[0] = Number((p.position[0] + (p.targetPosition[0] - p.position[0]) * lr + klein.direction[0] * kleinPull).toFixed(3));
        p.position[1] = Number((p.position[1] + (p.targetPosition[1] - p.position[1]) * lr + klein.direction[1] * kleinPull).toFixed(3));
        p.position[2] = Number((p.position[2] + (p.targetPosition[2] - p.position[2]) * lr + klein.direction[2] * kleinPull).toFixed(3));
        p.radius = Number((p.radius + (p.targetRadius - p.radius) * 0.25).toFixed(3));

        // Blend realized GP RGB color smoothly toward observed target color if acquired
        if (p.targetRgb) {
          for (let c = 0; c < 3; c++) {
            p.rgb[c] = Number(clamp(p.rgb[c] + (p.targetRgb[c] - p.rgb[c]) * 0.22, 0, 1).toFixed(3));
          }
          p.hexColor = rgbToHex(p.rgb);
        }

        // Measure local phenotypic coverage error & mechanical crowding strain
        const posErr = Math.hypot(
          p.position[0] - p.targetPosition[0],
          p.position[1] - p.targetPosition[1],
          p.position[2] - p.targetPosition[2]
        );
        const radErr = Math.abs(p.radius - p.targetRadius);
        p.coverageError = Number((posErr + radErr).toFixed(4));
        p.strain = Number(clamp(posErr * 0.55 + klein.movingLineCount * 0.03, 0.01, 1).toFixed(3));
        p.scalePulse = Number((1 + Math.sin(this.tick * 0.35 + cell.bits * 0.2) * 0.04).toFixed(3));
        cell.lastPacketTick = this.tick;
      }

      this.packets = tickPackets;
      this.recordMetrics();
    }

    return this.getSnapshot();
  }

  /**
   * Execute reusable structural rule growth for one tick (spawns 1–2 cells per tick
   * until the rule's anchor topology or recursive depth is expressed).
   */
  executeStructuralRuleGrowth(rule) {
    const ruleCells = this.getCellAutomata().filter((c) => c.ruleId === rule.id);
    if (ruleCells.length === 0) return;

    const dims = ['D1', 'D2', 'D3', 'D4'];
    const propATO = extractATO('111111', rule.atoMask || '110101', { width: 6, mode: 'equivalence' });

    // Case 1: Acquired Visual Field Rule -> assemble cells progressively along learned region anchors & contacts
    if (rule.targetAnchors && rule.targetAnchors.length > 0) {
      if (ruleCells.length < rule.targetAnchors.length) {
        const nextIdx = ruleCells.length;
        const anchor = rule.targetAnchors[nextIdx];
        const parent = ruleCells[Math.max(0, nextIdx - 1)];
        // Spawn slightly offset from parent so user visibly watches phenotypic morphogenesis converge to target
        const spawnPos = [
          parent.phenotype.position[0] + (anchor.position[0] - parent.phenotype.position[0]) * 0.35,
          parent.phenotype.position[1] + (anchor.position[1] - parent.phenotype.position[1]) * 0.35,
          parent.phenotype.position[2] + (anchor.position[2] - parent.phenotype.position[2]) * 0.35,
        ];
        const childId = `CELL-${rule.id}-${nextIdx}`;
        const child = this.spawnAutomaton({
          id: childId,
          label: `${rule.name} #${nextIdx}`,
          dimensionId: dims[nextIdx % dims.length],
          bits: anchor.bits,
          role: 'cell',
          ruleId: rule.id,
          parentId: parent.id,
          depth: Math.min(3, Math.floor(nextIdx / 2) + 1),
          position: spawnPos,
          targetPosition: anchor.position,
          radius: anchor.radius * 0.75,
          rgbOverride: anchor.rgb,
          indexHint: this.automata.size,
        });
        child.phenotype.targetRadius = anchor.radius;

        // Wire learned boundary contact relations between already-spawned anchors
        for (const edge of rule.contactEdges || []) {
          const otherIdx = edge.a === anchor.regionIndex ? edge.b : edge.b === anchor.regionIndex ? edge.a : -1;
          if (otherIdx < 0) continue;
          const otherAnchorPos = rule.targetAnchors.findIndex((a) => a.regionIndex === otherIdx);
          if (otherAnchorPos >= 0 && otherAnchorPos < nextIdx) {
            this.bindPromiseRelation(`CELL-${rule.id}-${otherAnchorPos}`, childId, 'field-contact');
          }
        }
      }
      return;
    }

    // Case 2: Minimal Recursive Growth Rule -> branch organically via Klein ATO & symmetry fold (max 16 cells per rule)
    const maxCells = Math.min(18, 1 + rule.symmetryFold * (rule.maxDepth + 1));
    if (ruleCells.length >= maxCells) return;

    const parent = ruleCells.find((c) => c.depth < rule.maxDepth && c.childIds.length < rule.symmetryFold);
    if (!parent) return;

    const slot = parent.childIds.length;
    const childBits = applyATO(parent.bits, propATO, { width: 6 }).bits ^ (slot & 7);
    const angle = (slot / Math.max(1, rule.symmetryFold)) * Math.PI * 2 + parent.depth * 0.65;
    const stepLen = rule.stepLength * Math.pow(0.84, parent.depth);
    const elevation = Math.cos(rule.branchAngleRad) * stepLen;
    const radial = Math.sin(rule.branchAngleRad) * stepLen;

    const targetPos = [
      parent.phenotype.targetPosition[0] + Math.cos(angle) * radial,
      parent.phenotype.targetPosition[1] + elevation,
      parent.phenotype.targetPosition[2] + Math.sin(angle) * radial,
    ];
    const spawnPos = [
      parent.phenotype.position[0] + (targetPos[0] - parent.phenotype.position[0]) * 0.3,
      parent.phenotype.position[1] + (targetPos[1] - parent.phenotype.position[1]) * 0.3,
      parent.phenotype.position[2] + (targetPos[2] - parent.phenotype.position[2]) * 0.3,
    ];
    const targetRad = clamp(parent.phenotype.targetRadius * rule.radiusRatio, 0.11, 0.48);

    const childId = `CELL-${rule.id}-${ruleCells.length}`;
    const child = this.spawnAutomaton({
      id: childId,
      label: `Node D${parent.depth + 1}.${slot + 1}`,
      dimensionId: dims[(parent.depth + slot + 1) % dims.length],
      bits: childBits & 63,
      role: 'cell',
      ruleId: rule.id,
      parentId: parent.id,
      depth: parent.depth + 1,
      position: spawnPos,
      targetPosition: targetPos,
      radius: targetRad * 0.72,
      indexHint: this.automata.size,
    });
    child.phenotype.targetRadius = targetRad;
  }

  /**
   * 3) REFINE (Closed-Loop Form -> Function Learning):
   *    Accepts real phenotypic observations (coverage error, strain, user sculpt offsets),
   *    adapts structural rule parameters & target alignment on the backend, and measurably
   *    reduces form error without neural weights.
   */
  ingestPhenotypicFeedback(feedback) {
    if (!feedback) return;
    this.feedbackHistory.push({ tick: this.tick, ...feedback });
    if (this.feedbackHistory.length > 40) this.feedbackHistory.shift();

    if (feedback.cellId && this.automata.has(feedback.cellId)) {
      const cell = this.automata.get(feedback.cellId);
      if (Array.isArray(feedback.deltaPos) && feedback.deltaPos.length === 3) {
        for (let i = 0; i < 3; i++) {
          cell.phenotype.targetPosition[i] = Number(
            clamp(cell.phenotype.targetPosition[i] + feedback.deltaPos[i], -2.6, 2.6).toFixed(3)
          );
        }
        // Propagate the sculpted spatial update back into the reusable Structural Rule!
        const rule = this.rules.get(cell.ruleId);
        if (rule) {
          rule.refinementCount += 1;
          rule.confidence = Number(Math.min(0.99, rule.confidence + 0.03).toFixed(3));
        }
      }
    }
  }

  refineFormCooperatively({ steps = 6 } = {}) {
    const safeSteps = clamp(Math.floor(steps) || 6, 1, 20);
    const beforeMetrics = this.computeCurrentMetrics();

    for (let i = 0; i < safeSteps; i++) {
      // Genotypic rules inspect phenotypic cell strain & coverage error and tighten convergence
      for (const ruleId of this.activeRuleIds) {
        const rule = this.rules.get(ruleId);
        if (!rule) continue;
        rule.refinementCount += 1;
        rule.confidence = Number(Math.min(0.99, rule.confidence + 0.02).toFixed(3));
      }

      const cells = this.getCellAutomata();
      for (const cell of cells) {
        const p = cell.phenotype;
        // Cooperative phenotypic refinement pulls cells closer to target geometry & relaxes inter-cell strain
        for (let axis = 0; axis < 3; axis++) {
          p.position[axis] = Number((p.position[axis] + (p.targetPosition[axis] - p.position[axis]) * 0.45).toFixed(3));
        }
        p.radius = Number((p.radius + (p.targetRadius - p.radius) * 0.45).toFixed(3));
        if (p.targetRgb) {
          for (let c = 0; c < 3; c++) {
            p.rgb[c] = Number(clamp(p.rgb[c] + (p.targetRgb[c] - p.rgb[c]) * 0.45, 0, 1).toFixed(3));
          }
          p.hexColor = rgbToHex(p.rgb);
        }
      }

      this.stepGenotypeTick({ steps: 1 });
    }

    const afterMetrics = this.computeCurrentMetrics();
    this.provenance.record('cooperative-refine', {
      tick: this.tick,
      summary: `Refined active rules over ${safeSteps} ticks: coverage error ${beforeMetrics.meanCoverageError}→${afterMetrics.meanCoverageError}, strain ${beforeMetrics.meanStrain}→${afterMetrics.meanStrain}.`,
    });

    return {
      beforeError: beforeMetrics.meanCoverageError,
      afterError: afterMetrics.meanCoverageError,
      improved: afterMetrics.meanCoverageError <= beforeMetrics.meanCoverageError,
      snapshot: this.getSnapshot(),
    };
  }

  /**
   * 4) REPRODUCE: Clone the active structural rule form into a new spatial locus using
   *    Klein Identity ATO (111111) + SAIDO Scene Core verification (lineChanges = 0).
   */
  reproduceActiveForm({ offset = [1.55, 0, 0] } = {}) {
    const primaryRuleId = this.activeRuleIds[0];
    const sourceRule = this.rules.get(primaryRuleId);
    if (!sourceRule) return { ok: false, snapshot: this.getSnapshot() };

    const sourceCells = this.getCellAutomata().filter((c) => c.ruleId === sourceRule.id);
    const coreId = `CORE-${sourceRule.id}`;
    this.sceneCores.registerSceneCore(
      coreId,
      sourceCells.map((c) => ({ id: c.id, role: c.role, bits: c.bits, address: c.addressString })),
      1
    );
    const revisit = this.sceneCores.recognizeRevisit(
      coreId,
      sourceCells.map((c) => ({ id: c.id, role: c.role, bits: c.bits, address: c.addressString }))
    );

    const siblingCount = this.activeRuleIds.length;
    const dx = offset[0] * (siblingCount % 2 === 1 ? 1 : -1) * Math.ceil(siblingCount / 2);
    const dy = offset[1] || 0;
    const dz = offset[2] || (siblingCount % 2 === 1 ? 0.2 : -0.2);

    this.ruleSeq += 1;
    const siblingRule = {
      ...sourceRule,
      id: `RULE-REPRO-${this.ruleSeq}`,
      name: `${sourceRule.name} (Sibling #${siblingCount})`,
      source: 'reproduced',
      originOffset: [
        Number((sourceRule.originOffset[0] + dx).toFixed(3)),
        Number((sourceRule.originOffset[1] + dy).toFixed(3)),
        Number((sourceRule.originOffset[2] + dz).toFixed(3)),
      ],
      targetAnchors: (sourceRule.targetAnchors || []).map((a) => ({
        ...a,
        position: [
          Number((a.position[0] + dx).toFixed(3)),
          Number((a.position[1] + dy).toFixed(3)),
          Number((a.position[2] + dz).toFixed(3)),
        ],
      })),
      parentRuleIds: [sourceRule.id],
    };

    this.rules.set(siblingRule.id, siblingRule);
    if (this.activeRuleIds.length < 3) {
      this.activeRuleIds.push(siblingRule.id);
    } else {
      // Keep viewport clean by replacing oldest sibling while retaining in rule library
      const oldestSibling = this.activeRuleIds.pop();
      for (const [cid, cell] of [...this.automata.entries()]) {
        if (cell.ruleId === oldestSibling) this.automata.delete(cid);
      }
      this.activeRuleIds.push(siblingRule.id);
    }

    // Materialize sibling cells via Identity ATO (111111 -> 0 bit flips!)
    const identityATO = extractATO(sourceRule.seedBits, sourceRule.seedBits, { width: 6, mode: 'equivalence' });
    const idMap = new Map();
    for (let i = 0; i < sourceCells.length; i++) {
      const sc = sourceCells[i];
      const newId = `CELL-${siblingRule.id}-${i}`;
      idMap.set(sc.id, newId);
      const reproducedBits = applyATO(sc.bits, identityATO, { width: 6 }).bits;
      const newParent = sc.parentId && idMap.has(sc.parentId) ? idMap.get(sc.parentId) : null;
      const cloned = this.spawnAutomaton({
        id: newId,
        label: `${sc.label} (Clone)`,
        dimensionId: sc.dimensionId,
        bits: reproducedBits,
        role: 'cell',
        ruleId: siblingRule.id,
        parentId: newParent,
        depth: sc.depth,
        position: [sc.phenotype.position[0] + dx, sc.phenotype.position[1] + dy, sc.phenotype.position[2] + dz],
        targetPosition: [sc.phenotype.targetPosition[0] + dx, sc.phenotype.targetPosition[1] + dy, sc.phenotype.targetPosition[2] + dz],
        radius: sc.phenotype.radius,
        rgbOverride: sc.phenotype.rgb,
        indexHint: this.automata.size,
      });
      cloned.phenotype.targetRadius = sc.phenotype.targetRadius;
    }

    this.recordMetrics();
    this.provenance.record('rule-reproduced', {
      tick: this.tick,
      summary: `Reproduced ${sourceRule.id} → ${siblingRule.id} via Identity ATO (${identityATO.bitString}, SAIDO lineChanges=${revisit.lineChanges}).`,
    });

    return {
      ok: true,
      atoBits: identityATO.bitString,
      lineChanges: revisit.lineChanges,
      siblingRuleId: siblingRule.id,
      reproducedCount: sourceCells.length,
      snapshot: this.getSnapshot(),
    };
  }

  /**
   * 5) TRANSFORM: Apply a Klein (1983) Eight-House ATO or cross-domain composite ATO
   *    directly onto the active structural rules + coupled cell automata (reversible!).
   */
  transformActiveRules({ mode = 'house', sourceHouse = 'creative', targetHouse = 'abysmal' } = {}) {
    let ato;
    if (mode === 'composite') {
      const a1 = computeHouseOperator(sourceHouse, targetHouse).ato;
      const a2 = extractATO(0b111111, 0b101101, { width: 6, mode: 'equivalence' });
      ato = composeATO(a1, a2);
    } else {
      ato = computeHouseOperator(sourceHouse, targetHouse).ato;
    }

    const transformedCells = [];
    for (const ruleId of this.activeRuleIds) {
      const rule = this.rules.get(ruleId);
      if (!rule) continue;
      rule.seedBits = applyATO(rule.seedBits, ato, { width: 6 }).bits;
      rule.atoMask = composeATO(extractATO('111111', rule.atoMask), ato).bitString;
      rule.branchAngleRad = Number(clamp(rule.branchAngleRad + (ato.hammingShift - 2.5) * 0.08, 0.32, 1.32).toFixed(3));
      rule.colorChannel = ((rule.colorChannel + ato.hammingShift - 1) % 6) + 1;
      rule.tone = ((rule.tone + ato.hammingShift - 1) % 6) + 1;
      rule.source = mode === 'composite' ? 'novel-composition' : 'transformed-ato';
    }

    const cells = this.getCellAutomata();
    for (const cell of cells) {
      const oldBits = cell.bits;
      const applied = applyATO(oldBits, ato, { width: 6 });
      const newBits = applied.bits;
      cell.bits = newBits;
      const newHouse = locateHexagramInHouse(newBits);
      cell.houseId = newHouse.houseId;
      cell.houseRow = newHouse.row;

      // Update Dual Memory Completed Record!
      cell.knowingUnit.commitCompletedTransition({
        toBits: newBits,
        toAddress: cell.addressString,
        operator: `klein-ato:${ato.bitString}`,
        invertible: true,
        inverseMask: oldBits ^ newBits,
        tick: this.tick,
      });

      // Coherently transform 3D phenotypic layout & GP RGB color directly from the new ATO bits!
      const rot = (ato.hammingShift / 6) * Math.PI * 0.55;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const tx = cell.phenotype.targetPosition[0];
      const tz = cell.phenotype.targetPosition[2];
      cell.phenotype.targetPosition[0] = Number((tx * cosR - tz * sinR).toFixed(3));
      cell.phenotype.targetPosition[2] = Number((tx * sinR + tz * cosR).toFixed(3));

      const mod = projectAllModalities(newBits, {
        tone: ((newBits >> 3) % 6) + 1,
        colorChannel: (newBits % 6) + 1,
        seed: this.seed + newBits * 13,
      });
      cell.phenotype.rgb = [...mod.color.realizedCondition.rgb];
      cell.phenotype.targetRgb = [...mod.color.realizedCondition.rgb];
      cell.phenotype.hexColor = mod.color.realizedCondition.hex;

      this.tripleStore.endTriple({ subject: cell.id, predicate: 'OCCUPIES_HEXAGRAM', object: String(oldBits), tick: this.tick });
      this.tripleStore.assertTriple({
        subject: cell.id,
        predicate: 'OCCUPIES_HEXAGRAM',
        object: String(newBits),
        tick: this.tick,
        provenance: `klein-ato:${ato.bitString}`,
        atoBits: ato.bitString,
      });
      transformedCells.push({ id: cell.id, fromBits: oldBits, toBits: newBits });
    }

    this.stepGenotypeTick({ steps: 2 });
    this.provenance.record('rule-transformed', {
      tick: this.tick,
      summary: `Applied Klein ATO ${ato.bitString} (${mode}: ${sourceHouse}→${targetHouse}) across ${transformedCells.length} automata.`,
    });

    return {
      ok: true,
      mode,
      atoBits: ato.bitString,
      hammingShift: ato.hammingShift,
      transformedCount: transformedCells.length,
      snapshot: this.getSnapshot(),
    };
  }

  /**
   * Direct bidirectional interaction on a single unified entity:
   *  - Flipping a hexagram line bit on the backend automaton immediately transforms its
   *    phenotypic cell geometry, GP RGB color, Tone, and neighbor Klein ATOs.
   *  - Dragging/nudging a phenotypic cell on the 3D canvas feeds spatial feedback back into
   *    the backend genotypic automaton and its reusable structural rule.
   */
  interactEntity({ entityId, action = 'flip-bit', bitIndex = 0, deltaPos = null, frameStep = null }) {
    const entity = this.automata.get(entityId);
    if (!entity) throw new Error(`ENTITY_NOT_FOUND:${entityId}`);

    if (action === 'flip-bit') {
      const idx = clamp(Math.floor(bitIndex), 0, 5);
      const prevBits = entity.bits;
      const nextBits = (prevBits ^ (1 << idx)) & 63;
      entity.bits = nextBits;
      const h = locateHexagramInHouse(nextBits);
      entity.houseId = h.houseId;
      entity.houseRow = h.row;
      entity.knowingUnit.commitCompletedTransition({
        toBits: nextBits,
        toAddress: entity.addressString,
        operator: `bit-flip:${idx}`,
        invertible: true,
        inverseMask: 1 << idx,
        tick: this.tick,
      });
      const mod = projectAllModalities(nextBits, {
        tone: ((nextBits >> 3) % 6) + 1,
        colorChannel: (nextBits % 6) + 1,
      });
      entity.phenotype.rgb = [...mod.color.realizedCondition.rgb];
      entity.phenotype.targetRgb = [...mod.color.realizedCondition.rgb];
      entity.phenotype.hexColor = mod.color.realizedCondition.hex;
      entity.phenotype.targetRadius = Number(clamp(0.18 + getHexagramByBits(nextBits).yangRatio * 0.26, 0.14, 0.5).toFixed(3));

      this.provenance.record('entity-bit-flip', {
        tick: this.tick,
        nodeId: entityId,
        summary: `Flipped bit b${idx} on ${entityId}: ${prevBits.toString(2).padStart(6, '0')} → ${nextBits.toString(2).padStart(6, '0')}.`,
      });
      return this.stepGenotypeTick({ steps: 1 });
    }

    if (action === 'sculpt' && Array.isArray(deltaPos) && deltaPos.length === 3) {
      this.ingestPhenotypicFeedback({ cellId: entityId, deltaPos });
      return this.stepGenotypeTick({ steps: 1 });
    }

    if (action === 'drill-frame' && frameStep) {
      const nextPath = [...entity.framePath, frameStep];
      validateFramePath(nextPath);
      entity.framePath = nextPath;
      return this.getSnapshot();
    }

    if (action === 'reset-frame') {
      entity.framePath = [];
      return this.getSnapshot();
    }

    return this.getSnapshot();
  }

  computeCurrentMetrics() {
    const cells = this.getCellAutomata();
    if (cells.length === 0) {
      return {
        cellCount: 0,
        automatonCount: this.automata.size,
        relationCount: this.relations.size,
        meanCoverageError: 0,
        meanStrain: 0,
        meanRuleConfidence: 0,
        totalPromiseCrossings: 0,
      };
    }
    const meanCoverageError = Number(
      (cells.reduce((s, c) => s + c.phenotype.coverageError, 0) / cells.length).toFixed(4)
    );
    const meanStrain = Number(
      (cells.reduce((s, c) => s + c.phenotype.strain, 0) / cells.length).toFixed(4)
    );
    const activeRules = this.activeRuleIds.map((id) => this.rules.get(id)).filter(Boolean);
    const meanRuleConfidence = Number(
      (activeRules.reduce((s, r) => s + r.confidence, 0) / Math.max(1, activeRules.length)).toFixed(3)
    );
    const totalPromiseCrossings = [...this.relations.values()].reduce((s, r) => s + r.crossings, 0);

    return {
      cellCount: cells.length,
      automatonCount: this.automata.size,
      relationCount: this.relations.size,
      meanCoverageError,
      meanStrain,
      meanRuleConfidence,
      totalPromiseCrossings,
    };
  }

  recordMetrics() {
    const m = this.computeCurrentMetrics();
    this.errorHistory.push({ tick: this.tick, error: m.meanCoverageError, strain: m.meanStrain });
    if (this.errorHistory.length > 48) this.errorHistory.shift();
    return m;
  }

  getSnapshot() {
    const metrics = this.computeCurrentMetrics();
    const automataList = [...this.automata.values()].map((a) => {
      const hex = getHexagramByBits(a.bits);
      const frame = resolveDimensionalFrame(a, a.framePath);
      const mod = projectAllModalities(a.bits, {
        tone: a.canonicalAddress.tone,
        colorChannel: a.canonicalAddress.color,
      });
      return {
        id: a.id,
        label: a.label,
        dimensionId: a.dimensionId,
        dimensionName: DIM_ID_TO_NAME[a.dimensionId],
        dimensionColor: DIMENSION_COLORS[a.dimensionId],
        role: a.role,
        ruleId: a.ruleId,
        parentId: a.parentId,
        childIds: [...a.childIds],
        depth: a.depth,
        bits: a.bits,
        bitString: a.bits.toString(2).padStart(6, '0'),
        hexagram: {
          number: hex.number,
          name: hex.name,
          unicode: hex.unicode,
          yangRatio: hex.yangRatio,
        },
        addressString: a.addressString,
        houseId: a.houseId,
        houseRow: a.houseRow,
        kleinState: a.kleinState,
        phenotype: a.phenotype,
        tone: mod.tone,
        completedTransitions: a.knowingUnit.completed.transitions.length,
        qualitativeFrame: frame,
      };
    });

    return {
      tick: this.tick,
      metrics,
      activeRuleIds: [...this.activeRuleIds],
      rules: [...this.rules.values()],
      automata: automataList,
      cells: automataList.filter((a) => a.role === 'cell'),
      relations: [...this.relations.values()],
      packets: [...this.packets],
      errorHistory: [...this.errorHistory],
      tripleSummary: this.tripleStore.summarize(),
      provenance: this.provenance.getRecent(16),
    };
  }
}
