/**
 * Pure JavaScript 5-Dimensional Spacetime Swarm Engine
 *
 * Four explicit dimensions + emergent fifth dimension:
 *   D1 Movement  — starts at bottom, works upward (↑). Distinguished by ONE title.
 *   D2 Evolution — lateral / spiral lineage transformation (↔). Distinguished by TWO titles.
 *   D3 Being     — starts at top, works downward (↓). Distinguished by NUMBERS.
 *   D4 Design    — inward architectural lattice & proportion (◇). Distinguished by GEOMETRY.
 *   D5 Emergence — emerges dynamically where D1..D4 converge with high symbolic coherence (◈).
 *
 * Holographic Rule:
 *   Every one of the 5 dimensions contains ALL 5 dimensions within it, expressed and perceived
 *   through its own directional rules and symbolic lens.
 *
 * Dual-Pair Unit Architecture:
 *   Every unit has a live State Space Address and consists of a Dual Pair:
 *     - Genotype: 6-bit I Ching hexagram, changing lines, rule expression vector (actions)
 *     - Phenotype: Real-time spacetime manifestation seen on the video canvas
 */

import {
  analyzeNuclearChain,
  getHexagramByBits,
  getHexagramByNumber,
  getNuclearBits,
  hexagramResonance,
} from './iching.js';
import {
  createDefaultCycleConfig,
  evaluateContextualActivation,
  evaluateCycles,
} from './activationSelection.js';

export const DIMENSIONS = {
  D1: {
    id: 'D1',
    index: 0,
    name: 'Movement',
    arrow: '↑',
    directionLabel: 'Bottom to Top',
    markerRule: 'One Title',
    description: 'Originates at the lower boundary and ascends line 1 to line 6. Identified by a single kinetic title.',
    colorHex: '#38BDF8',
    rgb: [56, 189, 248],
    hue: 199,
    // How D1 perceives/weights [D1, D2, D3, D4, D5] internally
    perceptionMatrix: [1.0, 0.52, -0.35, 0.42, 0.68],
  },
  D2: {
    id: 'D2',
    index: 1,
    name: 'Evolution',
    arrow: '↔',
    directionLabel: 'Lateral & Branching',
    markerRule: 'Two Titles',
    description: 'Propagates horizontally through hexagram crossover and changing-line adaptation. Identified by paired dual titles.',
    colorHex: '#34D399',
    rgb: [52, 211, 153],
    hue: 158,
    perceptionMatrix: [0.58, 1.0, 0.48, 0.55, 0.78],
  },
  D3: {
    id: 'D3',
    index: 2,
    name: 'Being',
    arrow: '↓',
    directionLabel: 'Top to Bottom',
    markerRule: 'Numbers',
    description: 'Originates at the upper zenith and settles downward line 6 to line 1. Identified strictly by symbolic numbers.',
    colorHex: '#F59E0B',
    rgb: [245, 158, 11],
    hue: 38,
    perceptionMatrix: [-0.32, 0.44, 1.0, 0.64, 0.72],
  },
  D4: {
    id: 'D4',
    index: 3,
    name: 'Design',
    arrow: '◇',
    directionLabel: 'Inward Lattice',
    markerRule: 'Structural Form',
    description: 'Folds spacetime trajectories into symmetric lattices, golden proportions, and compositional frames.',
    colorHex: '#818CF8',
    rgb: [129, 140, 248],
    hue: 234,
    perceptionMatrix: [0.46, 0.58, 0.66, 1.0, 0.82],
  },
  D5: {
    id: 'D5',
    index: 4,
    name: 'Emergence',
    arrow: '◈',
    directionLabel: 'Holographic Bloom',
    markerRule: 'Unified Convergence',
    description: 'Emerges spontaneously where ascending Movement, descending Being, Evolution, and Design phase-lock in spacetime.',
    colorHex: '#FEF3C7',
    rgb: [254, 243, 199],
    hue: 46,
    perceptionMatrix: [0.85, 0.85, 0.85, 0.85, 1.0],
  },
};

export const DIMENSION_LIST = [
  DIMENSIONS.D1,
  DIMENSIONS.D2,
  DIMENSIONS.D3,
  DIMENSIONS.D4,
  DIMENSIONS.D5,
];

/**
 * Deterministic fast PRNG (Mulberry32) so seeded symbolic runs are reproducible
 */
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Compute the State Space Address of a unit
 * Format: D1↑·H11[111000]·S(04,09)·Φ0.72
 */
export function formatStateSpaceAddress(unit) {
  const dim = DIMENSIONS[unit.dimensionId];
  const hex = unit.genotype.hexagram;
  const numStr = String(hex.number).padStart(2, '0');
  const qx = String(Math.max(0, Math.min(15, Math.floor(unit.phenotype.x * 16)))).padStart(2, '0');
  const qy = String(Math.max(0, Math.min(15, Math.floor(unit.phenotype.y * 16)))).padStart(2, '0');
  const phi = unit.phenotype.coherence.toFixed(2);
  return `${dim.id}${dim.arrow}·H${numStr}[${hex.binaryStr}]·S(${qx},${qy})·Φ${phi}`;
}

/**
 * Build the dimension-specific Phenotype identifier (how you tell what dimension a unit belongs to)
 *   - D1 Movement: ONE title (e.g. "Ascent")
 *   - D2 Evolution: TWO titles (e.g. "Seed / Rift")
 *   - D3 Being: NUMBERS (e.g. "38 · 6.42")
 *   - D4 Design: Structural geometric form (e.g. "3:3 Mirror")
 *   - D5 Emergence: Unified convergence glyph + coherence (e.g. "◈ 63 · 0.91")
 */
export function computePhenotypeIdentifier(unit) {
  const hex = unit.genotype.hexagram;
  switch (unit.dimensionId) {
    case 'D1':
      return {
        kind: 'single-title',
        primary: hex.singleTitle,
        secondary: null,
        badge: hex.singleTitle,
      };
    case 'D2':
      return {
        kind: 'dual-titles',
        primary: hex.dualTitles[0],
        secondary: hex.dualTitles[1],
        badge: `${hex.dualTitles[0]} / ${hex.dualTitles[1]}`,
      };
    case 'D3': {
      // Being is distinguished strictly by numbers: King Wen # + harmonic depth coordinate
      const harmonicNumber = (
        hex.number * 0.1 +
        (1 - unit.phenotype.y) * 6.0 +
        hex.yangRatio * 3.0
      ).toFixed(2);
      return {
        kind: 'numbers',
        primary: `${String(hex.number).padStart(2, '0')} · ${harmonicNumber}`,
        secondary: String(unit.genotype.bits.toString(8).padStart(2, '0')),
        badge: `${String(hex.number).padStart(2, '0')} · ${harmonicNumber}`,
      };
    }
    case 'D4':
      return {
        kind: 'design-form',
        primary: hex.designGeometry,
        secondary: `${Math.round(hex.symmetry * 100)}% sym`,
        badge: hex.designGeometry,
      };
    case 'D5':
    default:
      return {
        kind: 'emergence',
        primary: `${hex.unicode} ${String(hex.number).padStart(2, '0')} · Φ${unit.phenotype.coherence.toFixed(2)}`,
        secondary: `${hex.singleTitle} ↔ ${hex.dualTitles[1]}`,
        badge: `◈ ${hex.number} · Φ${unit.phenotype.coherence.toFixed(2)}`,
      };
  }
}

/**
 * Evaluate the 5-within-1 holographic expression vector from a unit's genotype & spacetime state.
 * Every dimension computes all 5 internal dimensions through its own directional perception rules.
 */
function evaluateHolographicInner(unit, neighborPressures) {
  const hex = unit.genotype.hexagram;
  const dim = DIMENSIONS[unit.dimensionId];
  const p = unit.phenotype;
  const speed = Math.hypot(p.vx, p.vy);

  // Raw observables from genotype (6-bit I Ching) + spacetime phenotype
  const rawMove = Math.min(1, 0.25 + speed * 42 + hex.lowerTrigram.freq * 0.14 + (1 - p.y) * 0.2);
  const rawEvolve = Math.min(1, 0.18 + hex.complexity * 0.55 + (unit.genotype.changingMask > 0 ? 0.28 : 0));
  const rawBeing = Math.min(1, 0.22 + (1 - Math.min(1, speed * 30)) * 0.4 + p.y * 0.28 + (1 - hex.yangRatio) * 0.2);
  const rawDesign = Math.min(1, 0.2 + hex.symmetry * 0.55 + Math.abs(Math.sin(p.x * Math.PI * 3) * Math.cos(p.y * Math.PI * 3)) * 0.25);
  const rawEmerge = p.coherence;

  const raw = [rawMove, rawEvolve, rawBeing, rawDesign, rawEmerge];
  const weights = dim.perceptionMatrix;

  // Apply this dimension's own perceptual filter & neighbor spacetime coupling
  const clamp01 = (v) => Math.max(0.04, Math.min(1, v));
  return {
    D1: clamp01(raw[0] * (0.65 + 0.35 * Math.abs(weights[0])) + neighborPressures[0] * 0.22),
    D2: clamp01(raw[1] * (0.65 + 0.35 * Math.abs(weights[1])) + neighborPressures[1] * 0.22),
    D3: clamp01(raw[2] * (0.65 + 0.35 * Math.abs(weights[2])) + neighborPressures[2] * 0.22),
    D4: clamp01(raw[3] * (0.65 + 0.35 * Math.abs(weights[3])) + neighborPressures[3] * 0.22),
    D5: clamp01(raw[4] * 0.72 + (raw[0] * raw[1] * raw[2] * raw[3]) ** 0.25 * 0.35),
  };
}

/**
 * Pure JavaScript SwarmEngine Class
 */
export class SwarmEngine {
  constructor(options = {}) {
    this.seed = options.seed ?? 42064;
    this.rng = createRng(this.seed);
    this.tick = 0;
    this.time = 0;

    // Configurable real-time parameters
    this.config = {
      unitsPerDimension: options.unitsPerDimension ?? 16,
      coupling: options.coupling ?? 0.62,
      mutationRate: options.mutationRate ?? 0.28,
      fieldPersistence: options.fieldPersistence ?? 0.88,
      speedScale: options.speedScale ?? 1.0,
      emergenceThreshold: options.emergenceThreshold ?? 0.52,
      cycleConfig: options.cycleConfig ? JSON.parse(JSON.stringify(options.cycleConfig)) : createDefaultCycleConfig(),
      dimensionWeights: {
        D1: 1.0,
        D2: 1.0,
        D3: 1.0,
        D4: 1.0,
        D5: 1.0,
      },
    };

    // Active pointer interaction state (normalized 0..1 coords)
    this.pointer = {
      active: false,
      down: false,
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      tool: 'impulse', // 'probe' | 'impulse' | 'mutate' | 'gravity'
    };

    this.units = [];
    this.links = []; // Harmonic resonant links between dual-pair units
    this.emergenceZones = []; // Spatial hotspots where D5 emerges
    this.selectedUnitId = null;

    // Live metrics for time-series and telemetry
    this.metrics = {
      globalEmergence: 0,
      activeMutations: 0,
      dimensionEnergy: { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 },
      dominantHexagram: getHexagramByNumber(11),
      emergentUnitCount: 0,
      ternaryCounts: { include: 0, unresolved: 0, exclude: 0 },
      cycleFingerprint: '0/5·0/7·0/12',
      history: [], // Ring buffer of last 90 frames for waveform chart
    };

    this.initSwarm();
  }

  initSwarm() {
    this.rng = createRng(this.seed);
    this.tick = 0;
    this.time = 0;
    this.units = [];
    this.links = [];
    this.emergenceZones = [];
    this.metrics.history = [];

    const count = this.config.unitsPerDimension;
    let uid = 1;

    // Spawn each of the 4 explicit dimensions according to its native spatial rule & direction
    const baseDims = ['D1', 'D2', 'D3', 'D4'];
    for (const dimId of baseDims) {
      for (let i = 0; i < count; i++) {
        const unit = this.createDualUnit(uid++, dimId, i, count);
        this.units.push(unit);
      }
    }

    // Select an interesting initial unit (Movement D1) so the inspector is immediately alive
    this.selectedUnitId = this.units[0]?.id ?? null;
    this.step(0.016);
  }

  createDualUnit(id, dimensionId, index, total) {
    const t = total > 1 ? index / (total - 1) : 0.5;
    let x = 0.1 + this.rng() * 0.8;
    let y = 0.1 + this.rng() * 0.8;
    let vx = 0;
    let vy = 0;

    // Respect each dimension's starting origin and directional rule:
    if (dimensionId === 'D1') {
      // Movement: starts at the bottom and works its way up
      x = 0.08 + t * 0.84 + (this.rng() - 0.5) * 0.04;
      y = 0.72 + this.rng() * 0.24;
      vx = (this.rng() - 0.5) * 0.0025;
      vy = -(0.0025 + this.rng() * 0.003);
    } else if (dimensionId === 'D2') {
      // Evolution: lateral & branching currents across mid-band
      x = this.rng() < 0.5 ? 0.06 + this.rng() * 0.28 : 0.66 + this.rng() * 0.28;
      y = 0.18 + t * 0.64;
      vx = (x < 0.5 ? 1 : -1) * (0.0022 + this.rng() * 0.0025);
      vy = (this.rng() - 0.5) * 0.002;
    } else if (dimensionId === 'D3') {
      // Being: starts at the top and works its way down
      x = 0.08 + t * 0.84 + (this.rng() - 0.5) * 0.04;
      y = 0.04 + this.rng() * 0.24;
      vx = (this.rng() - 0.5) * 0.0016;
      vy = 0.002 + this.rng() * 0.0024;
    } else if (dimensionId === 'D4') {
      // Design: geometric symmetry lattice nodes
      const cols = Math.ceil(Math.sqrt(total));
      const rows = Math.ceil(total / cols);
      const col = index % cols;
      const row = Math.floor(index / cols);
      x = 0.16 + (col / Math.max(1, cols - 1)) * 0.68;
      y = 0.16 + (row / Math.max(1, rows - 1)) * 0.68;
      const angle = (index / Math.max(1, total)) * Math.PI * 2;
      vx = Math.cos(angle) * 0.0014;
      vy = Math.sin(angle) * 0.0014;
    } else {
      // D5 Emergence: crystallizes at a spacetime convergence coordinate
      vx = (this.rng() - 0.5) * 0.0018;
      vy = (this.rng() - 0.5) * 0.0018;
    }

    const bits = Math.floor(this.rng() * 64) & 63;
    const hexagram = getHexagramByBits(bits);
    const dim = DIMENSIONS[dimensionId];

    const unit = {
      id: `${dimensionId}-${id}`,
      numericId: id,
      dimensionId,
      address: '',
      age: 0,
      lifespan: dimensionId === 'D5' ? 320 + Math.floor(this.rng() * 240) : Infinity,
      // DUAL PAIR PART 1: GENOTYPE (expression of actions)
      genotype: {
        bits,
        lines: [...hexagram.lines],
        changingMask: 0,
        hexagram,
        relatingHexagram: hexagram,
        actionVector: [
          hexagram.lowerTrigram.freq / 3.2,
          hexagram.complexity,
          1 - hexagram.yangRatio,
          hexagram.symmetry,
          0.25,
        ],
        expressionRate: 0.6 + this.rng() * 0.4,
        generation: 1,
        mutationCooldown: Math.floor(this.rng() * 40),
      },
      // DUAL PAIR PART 2: PHENOTYPE (real-time visual manifestation)
      phenotype: {
        x,
        y,
        vx,
        vy,
        phase: this.rng() * Math.PI * 2,
        energy: 0.55 + this.rng() * 0.35,
        luminance: 0.65,
        hue: dim.hue,
        saturation: 78,
        radius: dimensionId === 'D5' ? 9.5 : 5.5 + hexagram.yangRatio * 3.5,
        waveFrequency: (hexagram.lowerTrigram.freq + hexagram.upperTrigram.freq) * 0.5,
        coherence: dimensionId === 'D5' ? 0.82 : 0.25,
        trail: [],
        identifier: null,
        innerDimensions: { D1: 0.4, D2: 0.4, D3: 0.4, D4: 0.4, D5: 0.2 },
      },
    };

    unit.phenotype.identifier = computePhenotypeIdentifier(unit);
    unit.address = formatStateSpaceAddress(unit);
    return unit;
  }

  /**
   * Flip a specific I Ching line (0 = bottom line 1 .. 5 = top line 6) on any unit's genotype.
   * Immediately updates its hexagram, action rules, state space address, and triggers phenotypic shift.
   */
  flipUnitLine(unitId, lineIndex) {
    const unit = this.units.find((u) => u.id === unitId);
    if (!unit || lineIndex < 0 || lineIndex > 5) return null;
    const bitMask = 1 << lineIndex;
    const nextBits = (unit.genotype.bits ^ bitMask) & 63;
    this.applyGenotypeBits(unit, nextBits, bitMask);
    // Inject local phenotypic impulse so the user sees immediate live video reaction
    unit.phenotype.energy = Math.min(1.35, unit.phenotype.energy + 0.45);
    unit.phenotype.phase += 0.9;
    return unit;
  }

  /**
   * Apply a specific King Wen hexagram (1..64) across either a selected unit or an entire dimension
   */
  injectHexagram(hexNumber, targetDimension = 'ALL') {
    const targetHex = getHexagramByNumber(hexNumber);
    for (const u of this.units) {
      if (targetDimension === 'ALL' || u.dimensionId === targetDimension) {
        const diffMask = (u.genotype.bits ^ targetHex.bits) & 63;
        this.applyGenotypeBits(u, targetHex.bits, diffMask);
        u.phenotype.energy = Math.min(1.25, u.phenotype.energy + 0.35);
      }
    }
  }

  applyGenotypeBits(unit, newBits, changingMask = 0) {
    const hex = getHexagramByBits(newBits);
    const relating = getHexagramByBits((newBits ^ changingMask) & 63);
    unit.genotype.bits = hex.bits;
    unit.genotype.lines = [...hex.lines];
    unit.genotype.changingMask = changingMask & 63;
    unit.genotype.hexagram = hex;
    unit.genotype.relatingHexagram = relating;
    unit.genotype.generation += 1;
    unit.genotype.actionVector = [
      hex.lowerTrigram.freq / 3.2,
      hex.complexity,
      1 - hex.yangRatio,
      hex.symmetry,
      unit.phenotype.coherence,
    ];
    unit.phenotype.waveFrequency = (hex.lowerTrigram.freq + hex.upperTrigram.freq) * 0.5;
    unit.phenotype.identifier = computePhenotypeIdentifier(unit);
    unit.address = formatStateSpaceAddress(unit);
  }

  setConfig(partial) {
    const prevCount = this.config.unitsPerDimension;
    this.config = {
      ...this.config,
      ...partial,
      dimensionWeights: {
        ...this.config.dimensionWeights,
        ...(partial.dimensionWeights || {}),
      },
    };
    if (partial.unitsPerDimension && partial.unitsPerDimension !== prevCount) {
      this.initSwarm();
    }
  }

  setPointer(state) {
    const prevX = this.pointer.x;
    const prevY = this.pointer.y;
    this.pointer = {
      ...this.pointer,
      ...state,
      vx: state.x !== undefined ? state.x - prevX : this.pointer.vx * 0.8,
      vy: state.y !== undefined ? state.y - prevY : this.pointer.vy * 0.8,
    };
  }

  findNearestUnit(nx, ny, maxDist = 0.075) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const u of this.units) {
      const dx = u.phenotype.x - nx;
      const dy = u.phenotype.y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = u;
      }
    }
    return best;
  }

  /**
   * Advance the entire 5D spacetime swarm by dt seconds.
   * Pure symbolic + geometric dynamical system (no neural nets).
   */
  step(dt = 0.016) {
    const scaledDt = Math.min(0.04, dt) * this.config.speedScale;
    this.tick += 1;
    this.time += scaledDt;

    const units = this.units;
    const n = units.length;
    const coupling = this.config.coupling;
    const dimWeights = this.config.dimensionWeights;
    const mutRate = this.config.mutationRate;

    // Spatial grid (8x6) to detect 4D intersections where the 5th Dimension (Emergence) crystallizes
    const cols = 8;
    const rows = 6;
    const cellDimPresence = new Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) {
      cellDimPresence[i] = { D1: 0, D2: 0, D3: 0, D4: 0, sumX: 0, sumY: 0, count: 0, bitsAcc: 0 };
    }

    for (let i = 0; i < n; i++) {
      const u = units[i];
      const cx = Math.max(0, Math.min(cols - 1, Math.floor(u.phenotype.x * cols)));
      const cy = Math.max(0, Math.min(rows - 1, Math.floor(u.phenotype.y * rows)));
      const cell = cellDimPresence[cy * cols + cx];
      if (u.dimensionId !== 'D5') {
        cell[u.dimensionId] += u.phenotype.energy * dimWeights[u.dimensionId];
        cell.sumX += u.phenotype.x;
        cell.sumY += u.phenotype.y;
        cell.count += 1;
        cell.bitsAcc ^= u.genotype.bits;
      }
    }

    // Identify spacetime emergence zones where D1, D2, D3, and D4 overlap simultaneously
    const zones = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = cellDimPresence[r * cols + c];
        const presentDims =
          (cell.D1 > 0.1 ? 1 : 0) +
          (cell.D2 > 0.1 ? 1 : 0) +
          (cell.D3 > 0.1 ? 1 : 0) +
          (cell.D4 > 0.1 ? 1 : 0);
        if (presentDims >= 3 && cell.count >= 3) {
          const geometricMean = Math.pow(
            Math.max(0.05, cell.D1) *
              Math.max(0.05, cell.D2) *
              Math.max(0.05, cell.D3) *
              Math.max(0.05, cell.D4),
            0.25
          );
          const strength = Math.min(1, geometricMean * (presentDims / 4) * 1.15);
          if (strength >= this.config.emergenceThreshold * 0.65) {
            zones.push({
              x: cell.sumX / cell.count,
              y: cell.sumY / cell.count,
              strength,
              bits: cell.bitsAcc & 63,
              presentDims,
            });
          }
        }
      }
    }
    this.emergenceZones = zones;

    // Dynamically crystallize emergent D5 units when strong convergence zones exist
    const currentD5 = units.filter((u) => u.dimensionId === 'D5');
    const maxD5 = Math.max(4, Math.floor(this.config.unitsPerDimension * 0.65));
    if (zones.length > 0 && currentD5.length < maxD5 && this.tick % 14 === 0 && dimWeights.D5 > 0.05) {
      const hottest = zones.reduce((a, b) => (b.strength > a.strength ? b : a), zones[0]);
      if (hottest.strength >= this.config.emergenceThreshold) {
        const newId = this.tick * 10 + currentD5.length;
        const emergent = this.createDualUnit(newId, 'D5', currentD5.length, maxD5);
        emergent.phenotype.x = hottest.x;
        emergent.phenotype.y = hottest.y;
        emergent.phenotype.coherence = hottest.strength;
        this.applyGenotypeBits(emergent, hottest.bits, getNuclearBits(hottest.bits));
        units.push(emergent);
      }
    }

    const links = [];
    let mutationCount = 0;
    const dimEnergy = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 };
    const dimCounts = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 };
    const hexHistogram = new Uint16Array(64);
    let totalCoherence = 0;

    // Pairwise spacetime semantics & dimension-specific motion rules
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const p = u.phenotype;
      const g = u.genotype;
      const hex = g.hexagram;
      const wSelf = dimWeights[u.dimensionId];

      let fx = 0;
      let fy = 0;
      let localCoherence = 0;
      let neighborCount = 0;
      const neighborPressures = [0, 0, 0, 0, 0];
      const dimsSeen = new Set([u.dimensionId]);

      // 1. Native Dimension Directional Rule (driven by Genotype I Ching hexagram)
      const trigLower = hex.lowerTrigram;
      const trigUpper = hex.upperTrigram;
      const waveOsc = Math.sin(this.time * p.waveFrequency + p.phase);

      if (u.dimensionId === 'D1') {
        // Movement: starts at bottom, works its way UP (bottom-up hexagram reading)
        const lift = (0.00055 + hex.yangRatio * 0.00065) * wSelf;
        fy -= lift;
        fx += (trigLower.vector[0] * 0.00038 + waveOsc * 0.00024) * wSelf;
      } else if (u.dimensionId === 'D2') {
        // Evolution: lateral branching & sinusoidal adaptation across time
        const dirSign = (g.bits & 1) === 1 ? 1 : -1;
        fx += dirSign * (0.00042 + hex.complexity * 0.00045) * wSelf;
        fy += Math.cos(this.time * (1.2 + hex.complexity) + p.x * 8) * 0.00038 * wSelf;
      } else if (u.dimensionId === 'D3') {
        // Being: starts at top, works its way DOWN (top-down hexagram reading)
        const settle = (0.00046 + (1 - hex.yangRatio) * 0.00058) * wSelf;
        fy += settle;
        fx += (trigUpper.vector[0] * 0.00022 - p.vx * 0.03) * wSelf;
      } else if (u.dimensionId === 'D4') {
        // Design: inward architectural lattice folding & golden symmetry attraction
        const gridN = 4 + (hex.bits % 3); // 4, 5, or 6-fold compositional grid
        const targetX = (Math.round(p.x * gridN) / gridN) * 0.82 + 0.09;
        const targetY = (Math.round(p.y * gridN) / gridN) * 0.82 + 0.09;
        fx += (targetX - p.x) * 0.0032 * wSelf;
        fy += (targetY - p.y) * 0.0032 * wSelf;
        // Gentle orbital rotation around lattice anchor
        const dxC = p.x - 0.5;
        const dyC = p.y - 0.5;
        fx += -dyC * 0.00045 * (hex.symmetry + 0.3) * wSelf;
        fy += dxC * 0.00045 * (hex.symmetry + 0.3) * wSelf;
      } else {
        // D5 Emergence: orbits & bridges nearest convergence zone omnidirectionally
        const dxC = 0.5 - p.x;
        const dyC = 0.5 - p.y;
        fx += dxC * 0.0009 * wSelf + Math.cos(this.time * 1.8 + p.phase) * 0.00032;
        fy += dyC * 0.0009 * wSelf + Math.sin(this.time * 1.8 + p.phase) * 0.00032;
      }

      // 2. Neighbor Spacetime Coupling & Symbolic I Ching Interaction
      const interactRadius = 0.19;
      const interactR2 = interactRadius * interactRadius;

      for (let j = 0; j < units.length; j++) {
        if (i === j) continue;
        const other = units[j];
        const dx = other.phenotype.x - p.x;
        const dy = other.phenotype.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > interactR2 || d2 < 1e-6) continue;

        const d = Math.sqrt(d2);
        const falloff = 1 - d / interactRadius;
        const res = hexagramResonance(g.bits, other.genotype.bits);
        const otherDimIdx = DIMENSIONS[other.dimensionId].index;
        const perceptionSign = DIMENSIONS[u.dimensionId].perceptionMatrix[otherDimIdx];

        neighborPressures[otherDimIdx] += falloff * res;
        dimsSeen.add(other.dimensionId);
        neighborCount += 1;
        localCoherence += falloff * res;

        // Separation at very close range so swarm stays fluid and readable
        if (d < 0.042) {
          const push = (0.042 - d) * 0.022;
          fx -= (dx / d) * push;
          fy -= (dy / d) * push;
        } else {
          // Symbolic attraction/shear modulated by this dimension's own perception matrix
          const pull = falloff * coupling * 0.00042 * (res - 0.35) * perceptionSign;
          fx += (dx / d) * pull;
          fy += (dy / d) * pull;

          // Velocity harmonic alignment
          fx += (other.phenotype.vx - p.vx) * falloff * coupling * 0.028 * res;
          fy += (other.phenotype.vy - p.vy) * falloff * coupling * 0.028 * res;
        }

        // Record crisp resonant links for visual harmonic topology (cap to keep 60fps)
        if (j > i && d < 0.135 && res > 0.74 && links.length < 140) {
          links.push({
            x1: p.x,
            y1: p.y,
            x2: other.phenotype.x,
            y2: other.phenotype.y,
            dimA: u.dimensionId,
            dimB: other.dimensionId,
            resonance: res * falloff,
            isCrossDim: u.dimensionId !== other.dimensionId,
          });
        }

        // Evolution / Symbolic Crossover: when units cross paths closely, genotype lines can transform
        if (
          d < 0.055 &&
          g.mutationCooldown <= 0 &&
          (u.dimensionId === 'D2' || other.dimensionId === 'D2' || mutRate > 0.45) &&
          this.rng() < mutRate * 0.035 * falloff
        ) {
          // Determine which line transforms based on dimension direction!
          // Movement mutates bottom-up; Being mutates top-down; Evolution swaps nuclear lines; Design mirrors pairs
          let lineIdx = Math.floor(this.rng() * 6);
          if (u.dimensionId === 'D1') lineIdx = (this.tick + u.numericId) % 6; // 0 -> 5 bottom-up
          else if (u.dimensionId === 'D3') lineIdx = 5 - ((this.tick + u.numericId) % 6); // 5 -> 0 top-down
          else if (u.dimensionId === 'D2') lineIdx = 1 + (this.tick % 4); // nuclear lines 2..5
          const mask = 1 << lineIdx;
          const donorBit = (other.genotype.bits & mask) !== 0 ? mask : 0;
          const flippedBits = ((g.bits & ~mask) | donorBit) ^ (this.rng() < 0.35 ? mask : 0);
          if (flippedBits !== g.bits) {
            this.applyGenotypeBits(u, flippedBits, mask);
            g.mutationCooldown = 48;
            mutationCount += 1;
          }
        }
      }

      if (g.mutationCooldown > 0) g.mutationCooldown -= 1;

      // 3. Interactive Pointer Force / Symbolic Perturbation
      if (this.pointer.active && this.pointer.down && this.pointer.tool !== 'probe') {
        const pdx = this.pointer.x - p.x;
        const pdy = this.pointer.y - p.y;
        const pd2 = pdx * pdx + pdy * pdy;
        const pRadius = 0.24;
        if (pd2 < pRadius * pRadius && pd2 > 1e-6) {
          const pd = Math.sqrt(pd2);
          const pFall = 1 - pd / pRadius;
          if (this.pointer.tool === 'impulse') {
            fx += this.pointer.vx * pFall * 0.42 + (pdx / pd) * pFall * 0.0012;
            fy += this.pointer.vy * pFall * 0.42 + (pdy / pd) * pFall * 0.0012;
            p.energy = Math.min(1.4, p.energy + pFall * 0.08);
          } else if (this.pointer.tool === 'gravity') {
            fx += (pdx / pd) * pFall * 0.0024 - (pdy / pd) * pFall * 0.0011;
            fy += (pdy / pd) * pFall * 0.0024 + (pdx / pd) * pFall * 0.0011;
            p.energy = Math.min(1.35, p.energy + pFall * 0.05);
          } else if (this.pointer.tool === 'mutate' && g.mutationCooldown <= 0 && this.rng() < pFall * 0.25) {
            const lineIdx = Math.floor(this.rng() * 6);
            const mask = 1 << lineIdx;
            this.applyGenotypeBits(u, g.bits ^ mask, mask);
            g.mutationCooldown = 18;
            p.energy = Math.min(1.4, p.energy + 0.25);
            mutationCount += 1;
          }
        }
      }

      // 4. Integrate Velocity & Position with Dimensional Boundary Semantics
      const damping = u.dimensionId === 'D3' ? 0.945 : u.dimensionId === 'D4' ? 0.94 : 0.965;
      p.vx = (p.vx + fx * (scaledDt * 60)) * damping;
      p.vy = (p.vy + fy * (scaledDt * 60)) * damping;

      // Clamp max velocity
      const maxV = u.dimensionId === 'D1' ? 0.0095 : u.dimensionId === 'D3' ? 0.0075 : 0.0085;
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > maxV) {
        p.vx = (p.vx / spd) * maxV;
        p.vy = (p.vy / spd) * maxV;
      }

      p.x += p.vx * (scaledDt * 60);
      p.y += p.vy * (scaledDt * 60);

      // Directional Spacetime Wrapping so Movement loops bottom->top and Being loops top->bottom
      let wrapped = false;
      if (u.dimensionId === 'D1') {
        // Movement rises from bottom to top, cycles cleanly back to bottom floor & advances a hexagram line
        if (p.y < 0.02) {
          p.y = 0.97;
          wrapped = true;
          const nextBits = ((g.bits << 1) | ((g.bits >> 5) & 1)) & 63;
          this.applyGenotypeBits(u, nextBits, g.bits ^ nextBits);
        } else if (p.y > 0.98) {
          p.y = 0.97;
          p.vy = -Math.abs(p.vy);
        }
        if (p.x < 0.02) p.x = 0.98;
        if (p.x > 0.98) p.x = 0.02;
      } else if (u.dimensionId === 'D3') {
        // Being starts at top, descends to bottom floor, cycles cleanly back to top zenith
        if (p.y > 0.98) {
          p.y = 0.03;
          wrapped = true;
          const nextBits = ((g.bits >> 1) | ((g.bits & 1) << 5)) & 63;
          this.applyGenotypeBits(u, nextBits, g.bits ^ nextBits);
        } else if (p.y < 0.02) {
          p.y = 0.03;
          p.vy = Math.abs(p.vy);
        }
        if (p.x < 0.02) p.x = 0.98;
        if (p.x > 0.98) p.x = 0.02;
      } else if (u.dimensionId === 'D2') {
        // Evolution wraps laterally with soft vertical bounce
        if (p.x < 0.02) {
          p.x = 0.98;
          wrapped = true;
        } else if (p.x > 0.98) {
          p.x = 0.02;
          wrapped = true;
        }
        if (p.y < 0.04 || p.y > 0.96) {
          p.vy *= -0.85;
          p.y = Math.max(0.04, Math.min(0.96, p.y));
        }
      } else {
        // Design & Emergence stay softly framed inside viewport
        if (p.x < 0.05 || p.x > 0.95) {
          p.vx *= -0.85;
          p.x = Math.max(0.05, Math.min(0.95, p.x));
        }
        if (p.y < 0.05 || p.y > 0.95) {
          p.vy *= -0.85;
          p.y = Math.max(0.05, Math.min(0.95, p.y));
        }
      }

      // Update trail (clear on wrap so no streaks cross screen)
      if (wrapped) {
        p.trail.length = 0;
      } else if (this.tick % 2 === 0) {
        p.trail.push([p.x, p.y]);
        if (p.trail.length > 14) p.trail.shift();
      }

      // 5. Update Phenotype Coherence, Energy, Inner 5D Holographic Matrix, and State Space Address
      const multiDimDiversity = Math.min(1, (dimsSeen.size - 1) / 3);
      const targetCoherence = Math.min(
        1,
        (neighborCount > 0 ? localCoherence / Math.max(2.2, neighborCount * 0.72) : 0.12) *
          (0.45 + 0.55 * multiDimDiversity)
      );
      p.coherence = p.coherence * 0.9 + targetCoherence * 0.1;
      p.phase += scaledDt * (1.2 + p.waveFrequency * 0.7);
      p.energy = Math.max(0.35, Math.min(1.3, p.energy * 0.98 + (0.45 + p.coherence * 0.55) * 0.02));
      p.luminance = Math.min(1, 0.35 + p.energy * 0.4 + p.coherence * 0.35);

      p.innerDimensions = evaluateHolographicInner(u, neighborPressures);
      p.identifier = computePhenotypeIdentifier(u);
      u.address = formatStateSpaceAddress(u);
      u.age += 1;

      // Native Level-1 recursive Nuclear + Ternary + Cyclical evaluation per unit (on async 4-tick cadence)
      if (!g.nuclear || this.tick % 4 === (u.numericId & 3)) {
        g.nuclear = analyzeNuclearChain(g.bits);
        g.activation = evaluateContextualActivation({
          dimensionId: u.dimensionId,
          dimensionIndex: DIMENSIONS[u.dimensionId].index,
          selfBits: g.bits,
          candidateBits: g.bits,
          tick: this.tick,
          cycleConfig: this.config.cycleConfig,
          strain: 1 - p.coherence,
          morphogenBalance: p.energy * 0.65,
        });
      }

      dimEnergy[u.dimensionId] += p.energy;
      dimCounts[u.dimensionId] += 1;
      hexHistogram[g.bits] += 1;
      totalCoherence += p.coherence;
    }

    const tCounts = { include: 0, unresolved: 0, exclude: 0 };
    for (let i = 0; i < this.units.length; i++) {
      const ft = this.units[i].genotype.activation?.trits?.final ?? 0;
      if (ft > 0) tCounts.include++;
      else if (ft < 0) tCounts.exclude++;
      else tCounts.unresolved++;
    }
    this.metrics.ternaryCounts = tCounts;
    this.metrics.cycleFingerprint = evaluateCycles(this.tick, this.config.cycleConfig, 0).fingerprint;

    // Dissolve aged D5 emergent units whose coherence faded (unless currently inspected by user)
    this.units = units.filter((u) => {
      if (u.dimensionId !== 'D5') return true;
      if (u.id === this.selectedUnitId) return true;
      return u.age < u.lifespan && (u.age < 80 || u.phenotype.coherence > 0.24);
    });

    // Compute aggregate metrics & dominant hexagram
    let bestBits = 0;
    let bestCount = 0;
    for (let b = 0; b < 64; b++) {
      if (hexHistogram[b] > bestCount) {
        bestCount = hexHistogram[b];
        bestBits = b;
      }
    }

    const avgCoherence = units.length > 0 ? totalCoherence / units.length : 0;
    const zoneBoost = Math.min(0.45, zones.length * 0.08);
    const globalEmergence = Math.min(1, avgCoherence * 0.95 + zoneBoost);

    this.links = links;
    this.metrics.globalEmergence = globalEmergence;
    this.metrics.activeMutations = mutationCount;
    this.metrics.dominantHexagram = getHexagramByBits(bestBits);
    this.metrics.emergentUnitCount = dimCounts.D5;
    for (const key of ['D1', 'D2', 'D3', 'D4', 'D5']) {
      this.metrics.dimensionEnergy[key] = dimCounts[key] > 0 ? dimEnergy[key] / dimCounts[key] : 0;
    }

    if (this.tick % 4 === 0) {
      this.metrics.history.push({
        t: this.time,
        D1: this.metrics.dimensionEnergy.D1,
        D2: this.metrics.dimensionEnergy.D2,
        D3: this.metrics.dimensionEnergy.D3,
        D4: this.metrics.dimensionEnergy.D4,
        D5: globalEmergence,
      });
      if (this.metrics.history.length > 84) {
        this.metrics.history.shift();
      }
    }
  }

  getSelectedUnit() {
    return this.units.find((u) => u.id === this.selectedUnitId) || this.units[0] || null;
  }
}
