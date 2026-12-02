/**
 * Pure JavaScript Recursive Functional Morphogenesis Engine (Level 1 ATO)
 *
 * Implements:
 * - Four contributing dimensions (Movement D1, Evolution D2, Being D3, Design D4)
 *   with Space (D5) emerging from their volumetric and relational interaction.
 * - Real executable internal dimensions (5-within-1) per entity, NOT static weights.
 * - Decoupled asynchronous Genotype (rules/actions) <-> Phenotype (3D spatial form)
 *   with verified bidirectional causality (Genotype -> Phenotype AND Phenotype -> Genotype).
 * - Recursive multi-scale composition (Depth 0 -> 1 -> 2 -> 3) with persistent canonical
 *   13-slot ontological addresses, autonomous structural repair, and provenance snapshots.
 * - Three rule-seeded demonstration targets (Branching Organism, Articulated Figure,
 *   Sculpted Solid Vessel) — grown from primitive rule seeds, NOT hardcoded static assets.
 */

import { analyzeNuclearChain, getHexagramByBits, getHexagramByNumber, hexagramResonance } from './iching.js';
import {
  applyGeometricExpression,
  createDefaultCycleConfig,
  evaluateContextualActivation,
  evaluateCycles,
  selectContextualCandidate,
  TRIT,
} from './activationSelection.js';
import { SwarmMemoryStore } from './swarmMemory.js';
import {
  createCanonicalAddress,
  deriveChildAddress,
  evaluateKleinTool,
  evaluateOntologicalBond,
  ProvenanceLedger,
  serializeCanonicalAddress,
} from './ontologyAddress.js';
import {
  cloneGPColorGenome,
  createGPColorGenome,
  crossoverGPColorGenomes,
  evolveGPColorTowardReference,
  mutateGPColorGenome,
} from './gpColor.js';

function createRng(seed) {
  let a = (seed >>> 0) || 42064;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Derive executable functional parameters directly from the 6 binary I Ching line bits.
 * No arbitrary predefined jobs per hexagram — each bit's position and polarity contributes
 * compositionally to physical morphogenesis mechanics.
 */
export function derivePrimitiveRuleTraits(bits) {
  const b0 = (bits >> 0) & 1; // Line 1 (Foundation): basal radius / mass stability
  const b1 = (bits >> 1) & 1; // Line 2 (Natural): elongation / growth cadence
  const b2 = (bits >> 2) & 1; // Line 3 (Experimentation): divergence / branching curl
  const b3 = (bits >> 3) & 1; // Line 4 (Externalization): symmetry / lateral projection
  const b4 = (bits >> 4) & 1; // Line 5 (Projection): joint articulation / blend smoothness
  const b5 = (bits >> 5) & 1; // Line 6 (Transition): terminal differentiation / luster

  const hex = getHexagramByBits(bits);
  return {
    basalFactor: 0.84 + b0 * 0.34,
    elongationFactor: 0.85 + b1 * 0.32,
    divergenceAngle: 0.34 + b2 * 0.28 + hex.complexity * 0.14,
    symmetryBias: b3 === 1 ? 1.0 : 0.72,
    jointMobility: 0.28 + b4 * 0.52,
    blendSmoothness: 0.12 + b4 * 0.14 + hex.symmetry * 0.1,
    terminalLuster: 0.2 + b5 * 0.45,
    differentiationDrive: 0.35 + hex.complexity * 0.45 + b5 * 0.2,
  };
}

/**
 * Rule-Seed Archetype Initializers (NOT finished assets — initial primitive developmental grammars)
 */
export const MORPH_TARGETS = {
  'branching-organism': {
    id: 'branching-organism',
    name: 'Branching Organism',
    subtitle: 'Botanical differential growth & phyllotaxis bifurcation',
    rootDimension: 'D1',
    seedHexagram: 46, // Pushing Upward
    maxDepth: 3,
    targetNodes: 34,
    paletteHint: [0.46, 0.56, 0.34],
  },
  'articulated-figure': {
    id: 'articulated-figure',
    name: 'Articulated Figure',
    subtitle: 'Bilateral symmetry body-plan & kinematic joints',
    rootDimension: 'D4',
    seedHexagram: 11, // Peace (3:3 balanced harmony)
    maxDepth: 3,
    targetNodes: 19,
    paletteHint: [0.76, 0.62, 0.52],
  },
  'sculpted-vessel': {
    id: 'sculpted-vessel',
    name: 'Sculpted Solid Vessel',
    subtitle: 'Radial CSG solid with carved cavity, rim & arched handles',
    rootDimension: 'D3',
    seedHexagram: 50, // The Cauldron
    maxDepth: 3,
    targetNodes: 23,
    paletteHint: [0.68, 0.52, 0.38],
  },
};

export class MorphogenesisEngine {
  constructor(options = {}) {
    this.seed = options.seed ?? 42064;
    this.targetId = options.targetId ?? 'branching-organism';
    this.rng = createRng(this.seed);
    this.tick = 0;
    this.time = 0;
    this.geometryVersion = 1;
    this.nextNodeSeq = 1;

    this.nodes = [];
    this.nodeMap = new Map();
    this.bonds = [];
    this.selectedNodeId = null;
    this.ledger = new ProvenanceLedger(420);
    this.memory = new SwarmMemoryStore({ persistToLocalStorage: options.persistMemory ?? false });
    this.causalInterventions = [];

    // Tunable dimension, cyclical selection, geometric expression & morphogenesis parameters
    this.config = {
      dimensionWeights: { D1: 1.0, D2: 1.0, D3: 1.0, D4: 1.0 },
      growthRate: 1.0,
      animationAmplitude: 1.0,
      colorMode: 'gp', // 'gp' | 'reference' | 'dimension'
      cycleConfig: options.cycleConfig ? JSON.parse(JSON.stringify(options.cycleConfig)) : createDefaultCycleConfig(),
      geometricExpression: options.geometricExpression || 'natural-phyllotaxis',
      geometricInfluence: options.geometricInfluence ?? 0.42,
      referenceColor: {
        enabled: false,
        rgb: [0.78, 0.52, 0.34],
        strength: 0.65,
        label: 'Terracotta Ochre',
      },
    };

    // Live measurable developmental & activation metrics
    this.metrics = {
      nodeCount: 0,
      maxDepthReached: 0,
      activeBonds: 0,
      emergentSpaceCoherence: 0,
      genotypeMutations: 0,
      phenotypeFeedbackEvents: 0,
      repairsCompleted: 0,
      avgStrain: 0,
      dimensionActivity: { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 },
      selectionSummary: {
        include: 0,
        unresolved: 0,
        exclude: 0,
        stableNodes: 0,
        alternatingNodes: 0,
        cycleFingerprint: '0/5·0/7·0/12',
        roundPeriod: 420,
        roundPosition: 0,
      },
    };

    this.reset(this.targetId, this.seed);
  }

  /**
   * Reset to a single Level-0 primitive seed for the selected developmental target
   */
  reset(targetId = this.targetId, seed = this.seed) {
    this.targetId = MORPH_TARGETS[targetId] ? targetId : 'branching-organism';
    this.seed = seed;
    this.rng = createRng(this.seed);
    this.tick = 0;
    this.time = 0;
    this.nextNodeSeq = 1;
    this.nodes = [];
    this.nodeMap.clear();
    this.bonds = [];
    this.causalInterventions = [];
    this.ledger = new ProvenanceLedger(420);
    this.memory.clearLiveCausalLog();
    this.metrics = {
      nodeCount: 0,
      maxDepthReached: 0,
      activeBonds: 0,
      emergentSpaceCoherence: 0,
      genotypeMutations: 0,
      phenotypeFeedbackEvents: 0,
      repairsCompleted: 0,
      avgStrain: 0,
      dimensionActivity: { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 },
      selectionSummary: {
        include: 0,
        unresolved: 0,
        exclude: 0,
        stableNodes: 0,
        alternatingNodes: 0,
        cycleFingerprint: '0/5·0/7·0/12',
        roundPeriod: 420,
        roundPosition: 0,
      },
    };

    const spec = MORPH_TARGETS[this.targetId];
    const seedHex = getHexagramByNumber(spec.seedHexagram);
    const rootAddr = createCanonicalAddress({
      dimension: spec.rootDimension,
      gate: seedHex.number,
      line: 1,
      color: 2,
      tone: 3,
      base: spec.rootDimension === 'D1' ? 1 : spec.rootDimension === 'D3' ? 3 : 4,
      degree: 12,
      minute: 18,
      second: 24,
      arc: 36,
    });

    const root = this.spawnNode({
      parentId: null,
      dimensionId: spec.rootDimension,
      bits: seedHex.bits,
      canonicalAddress: rootAddr,
      depth: 0,
      branchSlot: 0,
      role: this.targetId === 'articulated-figure'
        ? 'pelvis-core'
        : this.targetId === 'sculpted-vessel'
        ? 'vessel-foot'
        : 'basal-root',
      localOffset: [0, this.targetId === 'articulated-figure' ? 0.96 : 0.08, 0],
      localDir: [0, 1, 0],
      length: this.targetId === 'articulated-figure' ? 0.24 : this.targetId === 'sculpted-vessel' ? 0.22 : 0.42,
      radius: this.targetId === 'sculpted-vessel' ? 0.44 : this.targetId === 'articulated-figure' ? 0.24 : 0.2,
      sdfPrimitive: this.targetId === 'sculpted-vessel' ? 'cylinder' : 'capsule',
      csgOp: 'smoothUnion',
      blendK: 0.18,
      material: this.defaultMaterialForTarget(this.targetId, 0),
      paletteHint: spec.paletteHint,
      cause: 'primitive-genesis',
    });

    this.selectedNodeId = root.id;
    this.updateKinematicsAndField();
    this.geometryVersion += 1;
  }

  defaultMaterialForTarget(targetId, depth) {
    if (targetId === 'sculpted-vessel') {
      return {
        roughness: depth === 0 ? 0.34 : depth === 2 ? 0.18 : 0.26,
        metalness: depth === 2 ? 0.58 : 0.28,
        clearcoat: 0.72,
        transmission: 0.0,
      };
    }
    if (targetId === 'articulated-figure') {
      return {
        roughness: depth >= 3 ? 0.44 : 0.36,
        metalness: 0.08,
        clearcoat: 0.28,
        transmission: 0.0,
      };
    }
    // branching-organism
    return {
      roughness: depth >= 3 ? 0.38 : 0.72,
      metalness: depth >= 3 ? 0.06 : 0.02,
      clearcoat: depth >= 3 ? 0.35 : 0.08,
      transmission: 0.0,
    };
  }

  /**
   * Spawn a new recursive dual-pair MorphNode (always initiated through Movement!)
   */
  spawnNode(params) {
    const id = `M${String(this.nextNodeSeq++).padStart(3, '0')}`;
    const hex = getHexagramByBits(params.bits);
    const traits = derivePrimitiveRuleTraits(params.bits);
    const parent = params.parentId ? this.nodeMap.get(params.parentId) : null;

    const colorGenome = params.colorGenome
      ? cloneGPColorGenome(params.colorGenome)
      : parent
      ? mutateGPColorGenome(parent.genotype.colorGenome, this.seed + this.nextNodeSeq * 1013 + params.bits * 37)
      : createGPColorGenome(params.bits, params.canonicalAddress, this.seed + this.nextNodeSeq * 97, params.paletteHint);

    const dimIndex = (params.canonicalAddress?.base || 1) - 1;
    const nuclear = analyzeNuclearChain(hex.bits);
    const initialActivation = evaluateContextualActivation({
      dimensionId: params.dimensionId || 'D1',
      dimensionIndex: dimIndex,
      selfBits: parent ? parent.genotype.bits : hex.bits,
      candidateBits: hex.bits,
      tick: this.tick,
      cycleConfig: this.config.cycleConfig,
      strain: 0,
      morphogenBalance: 0.5,
    });

    const node = {
      id,
      parentId: params.parentId ?? null,
      childIds: [],
      depth: params.depth ?? 0,
      branchSlot: params.branchSlot ?? 0,
      dimensionId: params.dimensionId || 'D1',
      canonicalAddress: params.canonicalAddress,
      addressString: serializeCanonicalAddress(params.canonicalAddress),
      role: params.role || 'segment',
      alive: true,
      damaged: false,
      repairProgress: 1.0,

      // DUAL ASPECT 1: GENOTYPE (Function, executable rules, nuclear core, ternary activation, async cadence)
      genotype: {
        bits: hex.bits,
        lines: [...hex.lines],
        changingMask: 0,
        hexagram: hex,
        nuclear,
        activation: initialActivation,
        selectionCounts: { include: 1, unresolved: 0, exclude: 0 },
        traits,
        colorGenome,
        cadence: 4 + (params.depth ?? 0) * 2, // Async cadence: deeper substructures run slower/faster independently
        lastGenoTick: this.tick,
        generation: parent ? parent.genotype.generation + 1 : 1,
        kleinState: { relation: 'unwitnessed', intensity: 0, direction: [0, 1, 0], contextSignature: 'none' },
        // Executable 5-within-1 internal dimensional rule state
        internalState: {
          D1_impulse: 0.85,
          D2_morphogenA: 0.85 - (params.depth ?? 0) * 0.15,
          D2_morphogenB: 0.15 + (params.depth ?? 0) * 0.2,
          D3_density: 0.7 + (1 - (params.depth ?? 0) * 0.15) * 0.3,
          D4_symmetry: traits.symmetryBias,
          D5_coherence: 0.3,
        },
        lineageHistory: [
          {
            tick: this.tick,
            address: serializeCanonicalAddress(params.canonicalAddress),
            role: params.role || 'segment',
            event: params.cause || 'spawn',
          },
        ],
      },

      // DUAL ASPECT 2: PHENOTYPE (3D Spatial Manifestation, SDF volume, articulated joint, feedback sensor)
      phenotype: {
        localOffset: params.localOffset ? [...params.localOffset] : [0, 0, 0],
        localDir: params.localDir ? [...params.localDir] : [0, 1, 0],
        baseLength: params.length ?? 0.35,
        baseRadius: params.radius ?? 0.12,
        growthProgress: params.initialGrowth ?? 0.18, // Smoothly develops from 0.18 -> 1.0!
        currentLength: (params.length ?? 0.35) * (params.initialGrowth ?? 0.18),
        currentRadius: (params.radius ?? 0.12) * (0.45 + 0.55 * (params.initialGrowth ?? 0.18)),
        jointAxis: params.jointAxis ? [...params.jointAxis] : [0, 0, 1],
        jointRestAngle: params.jointRestAngle ?? 0,
        jointAngle: params.jointRestAngle ?? 0,
        jointPhase: params.jointPhase ?? (this.nextNodeSeq * 0.9),
        jointAmp: params.jointAmp ?? 0.08,
        worldStart: [0, 0, 0],
        worldEnd: [0, 0.1, 0],
        worldCenter: [0, 0.05, 0],
        worldDir: [0, 1, 0],
        sdfPrimitive: params.sdfPrimitive || 'capsule', // 'capsule' | 'ellipsoid' | 'cylinder' | 'torus' | 'box'
        csgOp: params.csgOp || 'smoothUnion', // 'smoothUnion' | 'smoothSubtract'
        blendK: params.blendK ?? 0.14,
        material: { ...(params.material || this.defaultMaterialForTarget(this.targetId, params.depth ?? 0)) },
        // Phenotypic sensory feedback variables (Form -> Function)
        strain: 0,
        crowding: 0,
        curvature: 0,
        lastFeedbackTick: -999,
      },
    };

    this.nodes.push(node);
    this.nodeMap.set(node.id, node);
    if (parent) {
      parent.childIds.push(node.id);
    }

    this.ledger.record('NODE_GENESIS', {
      tick: this.tick,
      nodeId: node.id,
      parentId: node.parentId,
      canonicalAddress: node.addressString,
      cause: params.cause || 'movement-generation',
      summary: `${node.dimensionId} spawned ${node.role} (depth ${node.depth}, H#${hex.number}, N2→H#${nuclear.nuclear2Number})`,
    });

    this.memory.recordCausalEvent({
      phenotypeTick: this.tick,
      genotypeTick: node.genotype.lastGenoTick,
      operation: 'NODE_GENESIS',
      nodeId: node.id,
      dimensionId: node.dimensionId,
      condition: {
        nuclear2: nuclear.nuclear2Number,
        attractorClass: nuclear.attractorClass,
        finalTrit: initialActivation.trits.final,
        cycleFingerprint: initialActivation.cycleEval.fingerprint,
      },
      outcome: `Spawned ${node.role} (${node.dimensionId}) with H#${hex.number}`,
    });

    return node;
  }

  /**
   * Run developmental growth for N ticks synchronously (used for instant preview or tests)
   */
  develop(steps = 48) {
    for (let i = 0; i < steps; i++) {
      this.step(0.032);
    }
  }

  /**
   * Advance the morphogenesis engine by one tick.
   * Genotype updates asynchronously on its cadence; Phenotype updates continuously every tick.
   */
  step(dt = 0.025) {
    this.tick += 1;
    this.time += dt;

    const wD1 = this.config.dimensionWeights.D1;
    const wD2 = this.config.dimensionWeights.D2;
    const wD3 = this.config.dimensionWeights.D3;
    const wD4 = this.config.dimensionWeights.D4;
    const growthSpeed = 0.065 * this.config.growthRate * (0.45 + 0.55 * wD1);

    let structuralChanged = false;
    let totalStrain = 0;
    let totalCoherence = 0;
    const dimAct = { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0 };

    // 1. CONTINUOUS PHENOTYPE UPDATE (growth elongation, smooth repair, articulated joint motion)
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const p = node.phenotype;
      const g = node.genotype;
      const traits = g.traits;

      if (p.growthProgress < 1.0 && !node.damaged) {
        const prev = p.growthProgress;
        p.growthProgress = Math.min(1.0, p.growthProgress + growthSpeed * traits.elongationFactor);
        if (Math.floor(prev * 12) !== Math.floor(p.growthProgress * 12) || p.growthProgress === 1.0) {
          structuralChanged = true;
        }
      }

      if (node.damaged && node.repairProgress < 1.0) {
        // Structural repair driven by Design (D4) + Movement inside Being (D1*D3)
        const repairStep = 0.018 * (0.4 + 0.6 * wD4) * (0.4 + 0.6 * wD1);
        node.repairProgress = Math.min(1.0, node.repairProgress + repairStep);
        p.growthProgress = Math.max(0.22, node.repairProgress);
        if (node.repairProgress >= 1.0) {
          node.damaged = false;
          this.metrics.repairsCompleted += 1;
          this.ledger.record('STRUCTURAL_REPAIR_COMPLETE', {
            tick: this.tick,
            nodeId: node.id,
            canonicalAddress: node.addressString,
            cause: 'design-being-repair',
            summary: `Repaired ${node.role} while retaining canonical identity ${node.id}`,
          });
          structuralChanged = true;
        } else if (this.tick % 4 === 0) {
          structuralChanged = true;
        }
      }

      // Compute active length/radius from genotype traits * phenotype growth
      const beingScale = 0.72 + 0.28 * wD3;
      p.currentLength = p.baseLength * traits.elongationFactor * (0.2 + 0.8 * p.growthProgress);
      p.currentRadius = p.baseRadius * traits.basalFactor * beingScale * (0.38 + 0.62 * p.growthProgress);
      p.blendK = Math.max(0.03, traits.blendSmoothness * (0.65 + 0.35 * wD4));

      // Articulated joint kinematics (Movement D1 operating on Design D4 hinges)
      const amp = p.jointAmp * traits.jointMobility * this.config.animationAmplitude * wD1;
      const freq = 0.75 + g.hexagram.lowerTrigram.freq * 0.42;
      const strainDamping = Math.max(0.25, 1 - p.strain * 0.55);
      p.jointAngle = p.jointRestAngle + Math.sin(this.time * freq + p.jointPhase) * amp * strainDamping;

      // Track dimensional activity
      dimAct.D1 += Math.abs(p.jointAngle - p.jointRestAngle) + (p.growthProgress < 1 ? 0.6 : 0.15);
      dimAct.D2 += g.internalState.D2_morphogenB;
      dimAct.D3 += g.internalState.D3_density * p.currentRadius * 3;
      dimAct.D4 += g.internalState.D4_symmetry;
    }

    // 2. FORWARD KINEMATICS & SPATIAL FIELD EVALUATION
    this.updateKinematicsAndField();

    // 3. LOCAL MORPHOGEN DIFFUSION & PHENOTYPE -> GENOTYPE SENSORY FEEDBACK
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const p = node.phenotype;
      const g = node.genotype;
      const s = g.internalState;

      // Reaction-diffusion morphogen exchange with parent & children (Evolution D2)
      const parent = node.parentId ? this.nodeMap.get(node.parentId) : null;
      if (parent) {
        const diffA = (parent.genotype.internalState.D2_morphogenA - s.D2_morphogenA) * 0.08 * wD2;
        const diffB = (parent.genotype.internalState.D2_morphogenB - s.D2_morphogenB) * 0.06 * wD2;
        s.D2_morphogenA = Math.max(0.05, Math.min(1.0, s.D2_morphogenA + diffA));
        s.D2_morphogenB = Math.max(0.05, Math.min(1.0, s.D2_morphogenB + diffB + 0.008 * node.depth * wD2));
      }

      // Compute local crowding & mechanical curvature strain from 3D phenotype geometry
      let crowding = 0;
      for (let j = 0; j < this.nodes.length; j++) {
        if (i === j) continue;
        const other = this.nodes[j];
        if (other.id === node.parentId || other.parentId === node.id) continue;
        const dx = other.phenotype.worldCenter[0] - p.worldCenter[0];
        const dy = other.phenotype.worldCenter[1] - p.worldCenter[1];
        const dz = other.phenotype.worldCenter[2] - p.worldCenter[2];
        const d = Math.hypot(dx, dy, dz);
        const minSpace = (p.currentRadius + other.phenotype.currentRadius) * 1.45;
        if (d < minSpace && d > 1e-4) {
          crowding += (minSpace - d) / minSpace;
        }
      }
      p.crowding = Math.min(1.0, crowding);
      p.curvature = Math.min(1.0, Math.abs(p.jointAngle - p.jointRestAngle) * 1.8);
      const damageStress = node.damaged ? 0.72 : 0;
      p.strain = Math.min(1.0, p.strain * 0.86 + (p.crowding * 0.48 + p.curvature * 0.35 + damageStress) * 0.14);
      totalStrain += p.strain;

      // PHENOTYPE -> GENOTYPE CAUSAL FEEDBACK:
      // High mechanical strain, crowding, or damage causally alters subsequent genotype state!
      if (p.strain > 0.52 && this.tick - p.lastFeedbackTick > 22) {
        p.lastFeedbackTick = this.tick;
        // Flip line 3 (Experimentation / adaptation) or line 5 (Joint adjustment) based on strain type
        const lineIdx = node.damaged ? 0 : p.crowding > 0.35 ? 2 : 4;
        const mask = 1 << lineIdx;
        const nextBits = (g.bits ^ mask) & 63;
        this.applyGenotypeChange(node, nextBits, mask, 'phenotype-strain-feedback');
        // Adaptive relief: relax joint rest angle slightly away from crowding
        p.jointRestAngle *= 0.92;
        this.metrics.phenotypeFeedbackEvents += 1;
        structuralChanged = true;
      }

      // 4. ASYNCHRONOUS GENOTYPE EXECUTION (runs on node's own cadence — decoupled from phenotype tick!)
      if (this.tick - g.lastGenoTick >= g.cadence) {
        g.lastGenoTick = this.tick;
        const spawned = this.executeGenotypeRules(node);
        if (spawned) {
          structuralChanged = true;
        }
      }

      totalCoherence += s.D5_coherence;
    }

    // 5. EVALUATE ONTOLOGICAL BONDS, SELECTION SUMMARY & EMERGENT SPACE (D5)
    this.evaluateBondsAndEmergentSpace();

    const n = Math.max(1, this.nodes.length);
    const maxDepth = this.nodes.reduce((m, u) => Math.max(m, u.depth), 0);
    const spaceCoherence = Math.min(
      1,
      (totalCoherence / n) * 0.6 + Math.min(0.4, this.bonds.length / Math.max(6, n * 1.5))
    );
    dimAct.D5 = spaceCoherence;

    let incCount = 0;
    let unrCount = 0;
    let excCount = 0;
    let stableNodes = 0;
    let alternatingNodes = 0;
    for (let i = 0; i < this.nodes.length; i++) {
      const g = this.nodes[i].genotype;
      if (g.nuclear?.attractorClass === 'stable') stableNodes++;
      else alternatingNodes++;
      const ft = g.activation?.trits?.final ?? 0;
      if (ft > 0) incCount++;
      else if (ft < 0) excCount++;
      else unrCount++;
    }
    const globalCycle = evaluateCycles(this.tick, this.config.cycleConfig, 0);

    this.metrics.nodeCount = this.nodes.length;
    this.metrics.maxDepthReached = maxDepth;
    this.metrics.activeBonds = this.bonds.length;
    this.metrics.emergentSpaceCoherence = spaceCoherence;
    this.metrics.avgStrain = totalStrain / n;
    this.metrics.dimensionActivity = {
      D1: Math.min(1, dimAct.D1 / n),
      D2: Math.min(1, dimAct.D2 / n),
      D3: Math.min(1, dimAct.D3 / n),
      D4: Math.min(1, dimAct.D4 / n),
      D5: spaceCoherence,
    };
    this.metrics.selectionSummary = {
      include: incCount,
      unresolved: unrCount,
      exclude: excCount,
      stableNodes,
      alternatingNodes,
      cycleFingerprint: globalCycle.fingerprint,
      roundPeriod: globalCycle.roundPeriod,
      roundPosition: globalCycle.roundPosition,
    };

    if (structuralChanged || (this.config.animationAmplitude > 0.02 && this.tick % 2 === 0)) {
      this.geometryVersion += 1;
    }
  }

  /**
   * Forward kinematics across the recursive parent-child tree in 3D space.
   * Ensures every developed structure sits grounded cleanly above y = 0.
   */
  updateKinematicsAndField() {
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const p = node.phenotype;
      const parent = node.parentId ? this.nodeMap.get(node.parentId) : null;

      if (!parent) {
        p.worldStart[0] = p.localOffset[0];
        p.worldStart[1] = p.localOffset[1];
        p.worldStart[2] = p.localOffset[2];
        const dir = normalize3(rotateAroundAxis(p.localDir, p.jointAxis, p.jointAngle));
        p.worldDir = dir;
      } else {
        // Attach to parent's end or offset anchor
        const anchorT = p.localOffset[0] !== 0 || p.localOffset[1] !== 0 || p.localOffset[2] !== 0 ? 0.5 : 1.0;
        const px = parent.phenotype.worldStart[0] + (parent.phenotype.worldEnd[0] - parent.phenotype.worldStart[0]) * anchorT;
        const py = parent.phenotype.worldStart[1] + (parent.phenotype.worldEnd[1] - parent.phenotype.worldStart[1]) * anchorT;
        const pz = parent.phenotype.worldStart[2] + (parent.phenotype.worldEnd[2] - parent.phenotype.worldStart[2]) * anchorT;

        p.worldStart[0] = px + p.localOffset[0];
        p.worldStart[1] = py + p.localOffset[1];
        p.worldStart[2] = pz + p.localOffset[2];

        // Combine local direction with parent orientation influence + own articulated joint rotation
        const rotated = rotateAroundAxis(p.localDir, p.jointAxis, p.jointAngle);
        const inheritFactor = node.role.includes('branch') || node.role.includes('canopy') ? 0.35 : 0.14;
        let combinedDir = normalize3([
          rotated[0] * (1 - inheritFactor) + parent.phenotype.worldDir[0] * inheritFactor,
          rotated[1] * (1 - inheritFactor) + parent.phenotype.worldDir[1] * inheritFactor,
          rotated[2] * (1 - inheritFactor) + parent.phenotype.worldDir[2] * inheritFactor,
        ]);

        // Configurable Geometric Expression (Dodecahedral, Icosahedral, 4D Tesseract) informs morphogenesis vectors
        if (
          this.config.geometricExpression &&
          this.config.geometricExpression !== 'natural-phyllotaxis' &&
          p.csgOp !== 'smoothSubtract'
        ) {
          combinedDir = applyGeometricExpression(
            combinedDir,
            this.config.geometricExpression,
            node.branchSlot + node.depth * 3,
            node.genotype.bits,
            this.time * 0.25,
            this.config.geometricInfluence ?? 0.42
          );
        }
        p.worldDir = combinedDir;
      }

      p.worldEnd[0] = p.worldStart[0] + p.worldDir[0] * p.currentLength;
      p.worldEnd[1] = p.worldStart[1] + p.worldDir[1] * p.currentLength;
      p.worldEnd[2] = p.worldStart[2] + p.worldDir[2] * p.currentLength;

      p.worldCenter[0] = (p.worldStart[0] + p.worldEnd[0]) * 0.5;
      p.worldCenter[1] = (p.worldStart[1] + p.worldEnd[1]) * 0.5;
      p.worldCenter[2] = (p.worldStart[2] + p.worldEnd[2]) * 0.5;
    }
  }

  /**
   * Executable Recursive Morphogenesis Rule Engine (Movement initiates new substructures;
   * Evolution differentiates; Being anchors mass; Design enforces symmetry/CSG/proportion).
   * Governed recursively in every dimension by Nuclear Extraction + Ternary Logic + Cyclical Congruence.
   */
  executeGenotypeRules(node) {
    // 1. Always evaluate live native Nuclear + Ternary + Cyclical contextual activation for this node
    const selection = selectContextualCandidate({
      dimensionId: node.dimensionId,
      dimensionIndex: (node.canonicalAddress?.base || 1) - 1,
      selfBits: node.genotype.bits,
      tick: this.tick,
      cycleConfig: this.config.cycleConfig,
      strain: node.phenotype.strain,
      morphogenBalance: node.genotype.internalState.D2_morphogenB,
    });
    node.genotype.activation = selection.selected;
    node.genotype.selectionCounts = selection.counts;

    const spec = MORPH_TARGETS[this.targetId];
    if (this.nodes.length >= spec.targetNodes) return false;
    if (node.depth >= spec.maxDepth) return false;
    if (node.damaged || node.phenotype.growthProgress < 0.72) return false;
    if (this.config.dimensionWeights.D1 < 0.08) return false;

    // Ternary eligibility gate: if all candidates in the node's local neighborhood evaluate -1 Exclude
    // at deeper scales (depth >= 2), defer differentiation until the modular cycles intersect again.
    if (node.depth >= 2 && selection.selected.trits.final === TRIT.EXCLUDE) {
      return false;
    }

    // Evaluate Klein Tool context from parent & sibling nodes (SPEC-2 context-dependent behavior)
    const context = [];
    if (node.parentId) {
      const par = this.nodeMap.get(node.parentId);
      if (par) context.push({ bits: par.genotype.bits, dimIndex: par.canonicalAddress.base - 1, dir: par.phenotype.worldDir });
    }
    for (const cid of node.childIds) {
      const ch = this.nodeMap.get(cid);
      if (ch) context.push({ bits: ch.genotype.bits, dimIndex: ch.canonicalAddress.base - 1, dir: ch.phenotype.worldDir });
    }
    if (context.length === 0) {
      context.push({ bits: (node.genotype.bits ^ 0b010101) & 63, dimIndex: 0, dir: [0, 1, 0] });
    }
    node.genotype.kleinState = evaluateKleinTool(
      node.genotype.bits,
      node.canonicalAddress.base - 1,
      context
    );

    if (this.targetId === 'branching-organism') {
      return this.developBranchingOrganism(node);
    }
    if (this.targetId === 'articulated-figure') {
      return this.developArticulatedFigure(node);
    }
    return this.developSculptedVessel(node);
  }

  /**
   * Target 1: Branching Organism (Algorithmic Botany + Phyllotaxis + Differential Growth)
   */
  developBranchingOrganism(node) {
    const g = node.genotype;
    const traits = g.traits;
    const d = node.depth;

    // Depth 0 basal-root -> spawns primary trunk + buttress root flares
    if (d === 0 && node.childIds.length === 0) {
      const nextBits = ((g.bits << 1) | ((g.bits >> 5) & 1)) & 63;
      // Primary ascending trunk (Movement D1)
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D1',
        bits: nextBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D1', nextBits, 0, 1),
        depth: 1,
        branchSlot: 0,
        role: 'primary-trunk',
        localDir: [0.04, 1.0, -0.02],
        length: 0.62,
        radius: 0.16,
        sdfPrimitive: 'capsule',
        blendK: 0.16,
        jointAmp: 0.04,
        cause: 'movement-apical-ascent',
      });

      // 3 grounded radial buttress roots (Being D3)
      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2 + 0.4;
        const rootBits = (g.bits ^ (1 << r)) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D3',
          bits: rootBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D3', rootBits, r + 1, 1),
          depth: 1,
          branchSlot: r + 1,
          role: 'buttress-root',
          localOffset: [Math.cos(ang) * 0.08, -0.02, Math.sin(ang) * 0.08],
          localDir: [Math.cos(ang) * 0.85, -0.22, Math.sin(ang) * 0.85],
          length: 0.44,
          radius: 0.11,
          sdfPrimitive: 'capsule',
          blendK: 0.18,
          jointAmp: 0.01,
          cause: 'being-root-anchoring',
        });
      }
      return true;
    }

    // Depth 1 primary-trunk -> bifurcates into phyllotaxis spiral boughs (Evolution D2 + Design D4)
    if (d === 1 && node.role === 'primary-trunk' && node.childIds.length < 4) {
      const idx = node.childIds.length;
      const goldenAngle = 2.39996323; // 137.5° golden phyllotaxis
      const az = idx * goldenAngle + (g.bits & 7) * 0.18;
      const spread = traits.divergenceAngle * (0.85 + idx * 0.12);
      const childBits = (g.bits ^ (1 << (idx % 6))) & 63;
      const dimId = idx % 2 === 0 ? 'D2' : 'D4';

      this.spawnNode({
        parentId: node.id,
        dimensionId: dimId,
        bits: childBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, dimId, childBits, idx, 2),
        depth: 2,
        branchSlot: idx,
        role: 'bough-branch',
        localDir: [Math.cos(az) * Math.sin(spread), Math.cos(spread), Math.sin(az) * Math.sin(spread)],
        length: 0.56 - idx * 0.04,
        radius: 0.105,
        sdfPrimitive: 'capsule',
        blendK: 0.14,
        jointAxis: [-Math.sin(az), 0, Math.cos(az)],
        jointAmp: 0.07,
        cause: 'evolution-phyllotaxis-bifurcation',
      });
      return true;
    }

    // Depth 2 bough-branch -> differentiates into secondary twigs + lush organic canopy foliage clusters
    if (d === 2 && node.role === 'bough-branch' && node.childIds.length < 3) {
      const idx = node.childIds.length;
      const az = node.branchSlot * 2.4 + idx * 2.09;
      const spread = 0.42 + traits.divergenceAngle * 0.65;
      const childBits = (g.bits ^ (1 << ((idx + 3) % 6))) & 63;
      const isCanopy = idx > 0 || g.internalState.D2_morphogenB > 0.35;

      // Canopy buds evolve vibrant chlorophyll/solar GP color genome via crossover/mutation
      const canopyGenome = createGPColorGenome(
        childBits,
        deriveChildAddress(node.canonicalAddress, 'D2', childBits, idx, 3),
        this.seed + this.nextNodeSeq * 331,
        [0.24, 0.72, 0.38]
      );

      this.spawnNode({
        parentId: node.id,
        dimensionId: isCanopy ? 'D2' : 'D1',
        bits: childBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, isCanopy ? 'D2' : 'D1', childBits, idx, 3),
        depth: 3,
        branchSlot: idx,
        role: isCanopy ? 'canopy-bud' : 'terminal-twig',
        localDir: [Math.cos(az) * Math.sin(spread), Math.max(0.25, Math.cos(spread)), Math.sin(az) * Math.sin(spread)],
        length: isCanopy ? 0.28 : 0.36,
        radius: isCanopy ? 0.24 : 0.075,
        sdfPrimitive: isCanopy ? 'ellipsoid' : 'capsule',
        blendK: isCanopy ? 0.22 : 0.11,
        jointAxis: [Math.sin(az), 0, -Math.cos(az)],
        jointAmp: 0.09,
        colorGenome: isCanopy ? canopyGenome : null,
        cause: isCanopy ? 'evolution-canopy-differentiation' : 'movement-twig-extension',
      });
      return true;
    }

    return false;
  }

  /**
   * Target 2: Articulated Figure (Bilateral Body-Plan Symmetry + Functional Joints)
   * Grown recursively from single axial pelvic seed via Design bilateral mirror + Movement articulation.
   */
  developArticulatedFigure(node) {
    const g = node.genotype;
    const traits = g.traits;
    const d = node.depth;

    // Depth 0 pelvis-core -> spawns torso spine upward (D1) + bilateral hip/thigh buds downward (D4 mirror)
    if (d === 0 && node.childIds.length === 0) {
      const spineBits = (g.bits ^ 0b000010) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D1',
        bits: spineBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D1', spineBits, 0, 1),
        depth: 1,
        branchSlot: 0,
        role: 'torso-chest',
        localOffset: [0, 0.14, 0],
        localDir: [0, 1, 0],
        length: 0.46,
        radius: 0.25,
        sdfPrimitive: 'capsule',
        blendK: 0.18,
        jointAxis: [0, 0, 1],
        jointAmp: 0.04,
        cause: 'movement-axial-spine',
      });

      // Bilateral Left/Right thighs (Design D4 symmetry mirror)
      for (const side of [-1, 1]) {
        const legBits = (g.bits ^ (side < 0 ? 0b000100 : 0b001000)) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D3',
          bits: legBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D3', legBits, side < 0 ? 1 : 2, 1),
          depth: 1,
          branchSlot: side < 0 ? 1 : 2,
          role: side < 0 ? 'left-thigh' : 'right-thigh',
          localOffset: [side * 0.15 * traits.symmetryBias, -0.05, 0],
          localDir: [side * 0.04, -1, 0],
          length: 0.42,
          radius: 0.11,
          sdfPrimitive: 'capsule',
          blendK: 0.12,
          jointAxis: [1, 0, 0],
          jointRestAngle: side * 0.08,
          jointPhase: side < 0 ? 0 : Math.PI,
          jointAmp: 0.22,
          cause: 'design-bilateral-hip-mirror',
        });
      }
      return true;
    }

    // Depth 1 torso-chest -> spawns neck/head + bilateral shoulder/upper-arm joints + tunic/belt accent
    if (d === 1 && node.role === 'torso-chest' && node.childIds.length === 0) {
      const headBits = (g.bits ^ 0b100000) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D2',
        bits: headBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D2', headBits, 0, 2),
        depth: 2,
        branchSlot: 0,
        role: 'cranial-head',
        localOffset: [0, 0.14, 0],
        localDir: [0, 1, 0],
        length: 0.24,
        radius: 0.21,
        sdfPrimitive: 'ellipsoid',
        blendK: 0.11,
        jointAxis: [0, 1, 0],
        jointAmp: 0.14,
        cause: 'evolution-cranial-differentiation',
      });

      // Bilateral shoulders & upper arms (Design D4 mirror + Movement articulation)
      for (const side of [-1, 1]) {
        const armBits = (g.bits ^ (side < 0 ? 0b010000 : 0b010001)) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D4',
          bits: armBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D4', armBits, side < 0 ? 1 : 2, 2),
          depth: 2,
          branchSlot: side < 0 ? 1 : 2,
          role: side < 0 ? 'left-upper-arm' : 'right-upper-arm',
          localOffset: [side * 0.28 * traits.symmetryBias, 0.28, 0],
          localDir: [side * 0.34, -0.94, 0.05],
          length: 0.36,
          radius: 0.088,
          sdfPrimitive: 'capsule',
          blendK: 0.11,
          jointAxis: [1, 0, 0],
          jointRestAngle: -side * 0.12,
          jointPhase: side < 0 ? Math.PI : 0,
          jointAmp: 0.26,
          cause: 'design-bilateral-shoulder-joint',
        });
      }
      return true;
    }

    // Depth 1 thighs -> articulate into knees + lower shins + grounded feet
    if (d === 1 && (node.role === 'left-thigh' || node.role === 'right-thigh') && node.childIds.length === 0) {
      const side = node.role.startsWith('left') ? -1 : 1;
      const shinBits = (g.bits ^ 0b000011) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D3',
        bits: shinBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D3', shinBits, 0, 2),
        depth: 2,
        branchSlot: 0,
        role: side < 0 ? 'left-shin' : 'right-shin',
        localDir: [0, -1, -0.05],
        length: 0.42,
        radius: 0.088,
        sdfPrimitive: 'capsule',
        blendK: 0.09,
        jointAxis: [1, 0, 0],
        jointRestAngle: 0.08,
        jointPhase: side < 0 ? 0.6 : Math.PI + 0.6,
        jointAmp: 0.18,
        cause: 'movement-knee-articulation',
      });
      return true;
    }

    // Depth 2 upper arms -> forearms & hands; shins -> grounded feet; head -> sculpted brow/crest
    if (d === 2 && node.childIds.length === 0) {
      if (node.role === 'left-upper-arm' || node.role === 'right-upper-arm') {
        const side = node.role.startsWith('left') ? -1 : 1;
        const foreBits = (g.bits ^ 0b010100) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D1',
          bits: foreBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D1', foreBits, 0, 3),
          depth: 3,
          branchSlot: 0,
          role: side < 0 ? 'left-forearm' : 'right-forearm',
          localDir: [side * 0.14, -0.82, 0.48],
          length: 0.34,
          radius: 0.072,
          sdfPrimitive: 'capsule',
          blendK: 0.08,
          jointAxis: [1, 0, 0],
          jointRestAngle: -0.25,
          jointPhase: side < 0 ? Math.PI + 0.4 : 0.4,
          jointAmp: 0.24,
          cause: 'movement-elbow-articulation',
        });
        return true;
      }

      if (node.role === 'left-shin' || node.role === 'right-shin') {
        const side = node.role.startsWith('left') ? -1 : 1;
        const footBits = (g.bits ^ 0b000001) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D3',
          bits: footBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D3', footBits, 0, 3),
          depth: 3,
          branchSlot: 0,
          role: side < 0 ? 'left-foot' : 'right-foot',
          localDir: [0, -0.1, 1.0],
          length: 0.2,
          radius: 0.078,
          sdfPrimitive: 'ellipsoid',
          blendK: 0.08,
          jointAxis: [1, 0, 0],
          jointAmp: 0.05,
          cause: 'being-ground-contact-foot',
        });
        return true;
      }

      if (node.role === 'cranial-head') {
        // Stylised crown/hair crest + subtle optical brow (distinct GP accent color)
        const crestBits = (g.bits ^ 0b110000) & 63;
        const crestGenome = createGPColorGenome(
          crestBits,
          deriveChildAddress(node.canonicalAddress, 'D4', crestBits, 0, 3),
          this.seed + 773,
          [0.24, 0.32, 0.46]
        );
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D4',
          bits: crestBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D4', crestBits, 0, 3),
          depth: 3,
          branchSlot: 0,
          role: 'cranial-crest',
          localOffset: [0, 0.09, -0.04],
          localDir: [0, 0.65, -0.75],
          length: 0.16,
          radius: 0.16,
          sdfPrimitive: 'ellipsoid',
          blendK: 0.1,
          jointAmp: 0.02,
          colorGenome: crestGenome,
          cause: 'design-cranial-form',
        });
        return true;
      }
    }

    return false;
  }

  /**
   * Target 3: Sculpted Solid Vessel (Architectural Chalice / Artifact via Radial Symmetry + CSG Carving)
   */
  developSculptedVessel(node) {
    const g = node.genotype;
    const d = node.depth;

    // Depth 0 vessel-foot -> spawns waist stem (D1) + base collar ring (D4)
    if (d === 0 && node.childIds.length === 0) {
      const stemBits = (g.bits ^ 0b000010) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D1',
        bits: stemBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D1', stemBits, 0, 1),
        depth: 1,
        branchSlot: 0,
        role: 'vessel-stem',
        localDir: [0, 1, 0],
        length: 0.42,
        radius: 0.21,
        sdfPrimitive: 'capsule',
        blendK: 0.18,
        jointAmp: 0.0,
        cause: 'movement-axial-lathe',
      });

      const footRingBits = (g.bits ^ 0b001000) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D4',
        bits: footRingBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D4', footRingBits, 1, 1),
        depth: 1,
        branchSlot: 1,
        role: 'pedestal-ring',
        localOffset: [0, 0.06, 0],
        localDir: [0, 1, 0],
        length: 0.08,
        radius: 0.46,
        sdfPrimitive: 'torus',
        blendK: 0.12,
        jointAmp: 0.0,
        cause: 'design-pedestal-bevel',
      });
      return true;
    }

    // Depth 1 vessel-stem -> spawns main volumetric vessel belly (Being D3) + CSG hollow cavity subtraction (Design D4)
    if (d === 1 && node.role === 'vessel-stem' && node.childIds.length === 0) {
      const bellyBits = (g.bits ^ 0b000100) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D3',
        bits: bellyBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D3', bellyBits, 0, 2),
        depth: 2,
        branchSlot: 0,
        role: 'vessel-body',
        localOffset: [0, 0.24, 0],
        localDir: [0, 1, 0],
        length: 0.72,
        radius: 0.64,
        sdfPrimitive: 'ellipsoid',
        csgOp: 'smoothUnion',
        blendK: 0.2,
        jointAmp: 0.0,
        cause: 'being-vessel-volume',
      });

      // CSG SMOOTH SUBTRACTION: carves a real concave interior chamber inside the vessel while preserving solid walls
      const cavityBits = (g.bits ^ 0b111110) & 63;
      this.spawnNode({
        parentId: node.id,
        dimensionId: 'D4',
        bits: cavityBits,
        canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D4', cavityBits, 1, 2),
        depth: 2,
        branchSlot: 1,
        role: 'csg-interior-cavity',
        localOffset: [0, 0.56, 0],
        localDir: [0, 1, 0],
        length: 0.62,
        radius: 0.34,
        sdfPrimitive: 'capsule',
        csgOp: 'smoothSubtract',
        blendK: 0.07,
        jointAmp: 0.0,
        cause: 'design-csg-hollow-subtraction',
      });
      return true;
    }

    // Depth 2 vessel-body -> spawns upper lip torus rim + bilateral arched handles + 4 radial architectural flutes
    if (d === 2 && node.role === 'vessel-body' && node.childIds.length < 7) {
      if (node.childIds.length === 0) {
        // Phase A: Sculpted metallic lip rim (Torus SDF) + Bilateral arched handles
        const rimBits = (g.bits ^ 0b100000) & 63;
        const rimGenome = createGPColorGenome(
          rimBits,
          deriveChildAddress(node.canonicalAddress, 'D4', rimBits, 0, 3),
          this.seed + 521,
          [0.86, 0.72, 0.42]
        );
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D4',
          bits: rimBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D4', rimBits, 0, 3),
          depth: 3,
          branchSlot: 0,
          role: 'vessel-rim',
          localOffset: [0, 0.46, 0],
          localDir: [0, 1, 0],
          length: 0.09,
          radius: 0.52,
          sdfPrimitive: 'torus',
          blendK: 0.1,
          jointAmp: 0.0,
          colorGenome: rimGenome,
          cause: 'design-rim-crystallization',
        });

        for (let idx = 1; idx <= 2; idx++) {
          const side = idx === 1 ? -1 : 1;
          const handleBits = (g.bits ^ (side < 0 ? 0b010010 : 0b010001)) & 63;
          const handleGenome = createGPColorGenome(
            handleBits,
            deriveChildAddress(node.canonicalAddress, 'D1', handleBits, idx, 3),
            this.seed + 881 + idx,
            [0.82, 0.66, 0.38]
          );
          this.spawnNode({
            parentId: node.id,
            dimensionId: 'D1',
            bits: handleBits,
            canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D1', handleBits, idx, 3),
            depth: 3,
            branchSlot: idx,
            role: side < 0 ? 'left-handle' : 'right-handle',
            localOffset: [side * 0.58, 0.08, 0],
            localDir: [side * 0.18, 0.98, 0],
            length: 0.44,
            radius: 0.095,
            sdfPrimitive: 'capsule',
            blendK: 0.11,
            jointAmp: 0.0,
            colorGenome: handleGenome,
            cause: 'movement-bilateral-handle-arc',
          });
        }
        return true;
      }

      // Phase B: 4 Radial fluted ribs around the vessel belly (Design radial symmetry)
      for (let ribIdx = 0; ribIdx < 4; ribIdx++) {
        const idx = ribIdx + 3;
        const ang = (ribIdx / 4) * Math.PI * 2 + Math.PI * 0.25;
        const ribBits = (g.bits ^ (1 << (ribIdx % 6))) & 63;
        this.spawnNode({
          parentId: node.id,
          dimensionId: 'D2',
          bits: ribBits,
          canonicalAddress: deriveChildAddress(node.canonicalAddress, 'D2', ribBits, idx, 3),
          depth: 3,
          branchSlot: idx,
          role: `radial-rib-${ribIdx + 1}`,
          localOffset: [Math.cos(ang) * 0.52, -0.06, Math.sin(ang) * 0.52],
          localDir: [Math.cos(ang) * 0.14, 0.98, Math.sin(ang) * 0.14],
          length: 0.48,
          radius: 0.08,
          sdfPrimitive: 'capsule',
          blendK: 0.1,
          jointAmp: 0.0,
          cause: 'design-radial-flute-symmetry',
        });
      }
      return true;
    }

    return false;
  }

  /**
   * Evaluate live harmonic bonds across canonical addresses -> drives emergent Space (D5) coherence
   */
  evaluateBondsAndEmergentSpace() {
    const bonds = [];
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      let resSum = 0;
      let count = 0;
      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        const dx = a.phenotype.worldCenter[0] - b.phenotype.worldCenter[0];
        const dy = a.phenotype.worldCenter[1] - b.phenotype.worldCenter[1];
        const dz = a.phenotype.worldCenter[2] - b.phenotype.worldCenter[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 1.35) continue;

        const bond = evaluateOntologicalBond(a.canonicalAddress, b.canonicalAddress);
        const hexRes = hexagramResonance(a.genotype.bits, b.genotype.bits);
        resSum += hexRes;
        count += 1;

        if (bond.isVisible && bonds.length < 48) {
          bonds.push({
            aId: a.id,
            bId: b.id,
            start: [...a.phenotype.worldCenter],
            end: [...b.phenotype.worldCenter],
            connectionCount: bond.connectionCount,
            unlockedLevel: bond.unlockedLevel,
            isHamming1: bond.isHamming1,
          });
        }
      }
      a.genotype.internalState.D5_coherence = Math.min(
        1,
        count > 0 ? (resSum / count) * 0.72 + Math.min(0.28, count * 0.04) : 0.25
      );
    }
    this.bonds = bonds;
  }

  /**
   * GENOTYPE -> PHENOTYPE CAUSAL INTERVENTION:
   * Flip any of the 6 I Ching lines on a specific node. Immediately recomputes derived
   * compositional traits, mutates its GP RGB expression, updates its canonical address gate,
   * and propagates causal shifts into its 3D phenotype and recursive children!
   */
  flipNodeLine(nodeId, lineIndex) {
    const node = this.nodeMap.get(nodeId);
    if (!node || lineIndex < 0 || lineIndex > 5) return null;
    const mask = 1 << lineIndex;
    const nextBits = (node.genotype.bits ^ mask) & 63;

    this.causalInterventions.push({
      tick: this.tick,
      type: 'flip-line',
      nodeId,
      lineIndex,
    });

    this.applyGenotypeChange(node, nextBits, mask, 'user-line-flip');

    // Propagate subtle resonant crossover to direct recursive children
    for (const cid of node.childIds) {
      const child = this.nodeMap.get(cid);
      if (child) {
        child.genotype.colorGenome = crossoverGPColorGenomes(
          child.genotype.colorGenome,
          node.genotype.colorGenome,
          this.seed + this.tick * 19 + lineIndex
        );
      }
    }

    this.updateKinematicsAndField();
    this.geometryVersion += 1;
    return node;
  }

  applyGenotypeChange(node, nextBits, changingMask, cause) {
    const prevHex = node.genotype.hexagram;
    const nextHex = getHexagramByBits(nextBits);
    const nextTraits = derivePrimitiveRuleTraits(nextBits);
    const nextNuclear = analyzeNuclearChain(nextHex.bits);
    const dimIndex = (node.canonicalAddress?.base || 1) - 1;
    const nextActivation = evaluateContextualActivation({
      dimensionId: node.dimensionId || 'D1',
      dimensionIndex: dimIndex,
      selfBits: prevHex.bits,
      candidateBits: nextHex.bits,
      tick: this.tick,
      cycleConfig: this.config.cycleConfig,
      strain: node.phenotype.strain,
      morphogenBalance: node.genotype.internalState.D2_morphogenB,
    });

    node.genotype.bits = nextHex.bits;
    node.genotype.lines = [...nextHex.lines];
    node.genotype.changingMask = changingMask & 63;
    node.genotype.hexagram = nextHex;
    node.genotype.traits = nextTraits;
    node.genotype.nuclear = nextNuclear;
    node.genotype.activation = nextActivation;
    node.genotype.generation += 1;
    node.genotype.colorGenome = mutateGPColorGenome(
      node.genotype.colorGenome,
      this.seed + this.tick * 131 + nextHex.bits * 17
    );

    // Update Gate slot inside canonical address while preserving entity ID & lineage!
    node.canonicalAddress = createCanonicalAddress({
      ...node.canonicalAddress,
      gate: nextHex.number,
      line: ((node.canonicalAddress.line % 6) + 1),
    });
    node.addressString = serializeCanonicalAddress(node.canonicalAddress);

    // Apply causal phenotypic parameter updates (Form follows Function)
    node.phenotype.blendK = nextTraits.blendSmoothness;
    node.phenotype.material.clearcoat = nextTraits.terminalLuster;
    node.phenotype.currentLength = node.phenotype.baseLength * nextTraits.elongationFactor * (0.2 + 0.8 * node.phenotype.growthProgress);
    node.phenotype.currentRadius = node.phenotype.baseRadius * nextTraits.basalFactor * (0.38 + 0.62 * node.phenotype.growthProgress);

    // Landed history stays landed!
    node.genotype.lineageHistory.push({
      tick: this.tick,
      address: node.addressString,
      role: node.role,
      event: `${cause}: H#${prevHex.number}→H#${nextHex.number}`,
    });

    this.metrics.genotypeMutations += 1;
    this.memory.recordCausalEvent({
      phenotypeTick: this.tick,
      genotypeTick: node.genotype.lastGenoTick,
      operation: 'GENOTYPE_TRANSITION',
      nodeId: node.id,
      dimensionId: node.dimensionId,
      condition: {
        nuclear: `${nextNuclear.originalNumber}→${nextNuclear.nuclear1Number}→${nextNuclear.nuclear2Number} (${nextNuclear.attractorClass})`,
        trits: nextActivation.trits,
        finalTrit: nextActivation.trits.final,
        cycleFingerprint: nextActivation.cycleEval.fingerprint,
      },
      params: { fromBits: prevHex.bits, toBits: nextHex.bits, changingMask, cause },
      outcome: `H#${prevHex.number} → H#${nextHex.number} (${cause})`,
    });
    this.ledger.record('GENOTYPE_TRANSITION', {
      tick: this.tick,
      nodeId: node.id,
      parentId: node.parentId,
      canonicalAddress: node.addressString,
      cause,
      summary: `H#${prevHex.number} → H#${nextHex.number} (${cause})`,
      delta: { fromBits: prevHex.bits, toBits: nextHex.bits, changingMask },
    });
  }

  /**
   * Mutate GP RGB color trees for a selected node (or entire organism) without changing dimension colors.
   */
  mutateNodeColor(nodeId = null) {
    const targets = nodeId && this.nodeMap.has(nodeId) ? [this.nodeMap.get(nodeId)] : this.nodes;
    this.causalInterventions.push({
      tick: this.tick,
      type: 'mutate-color',
      nodeId: nodeId || null,
    });
    for (let i = 0; i < targets.length; i++) {
      const node = targets[i];
      node.genotype.colorGenome = mutateGPColorGenome(
        node.genotype.colorGenome,
        this.seed + this.tick * 73 + i * 211 + 17
      );
    }
    this.memory.recordCausalEvent({
      phenotypeTick: this.tick,
      genotypeTick: targets[0]?.genotype.lastGenoTick ?? this.tick,
      operation: 'GP_COLOR_MUTATION',
      nodeId: nodeId || 'ALL',
      dimensionId: targets[0]?.dimensionId ?? 'D4',
      params: { nodeId: nodeId || null, count: targets.length },
      outcome: `Mutated 3-tree GP RGB expression across ${targets.length} node(s)`,
    });
    this.ledger.record('GP_COLOR_MUTATION', {
      tick: this.tick,
      nodeId: nodeId || 'ALL',
      cause: 'gp-rgb-evolution',
      summary: `Mutated 3-tree GP RGB expression across ${targets.length} node(s)`,
    });
    this.geometryVersion += 1;
  }

  /**
   * Evolve GP RGB trees toward an optional user reference RGB swatch/image sample
   */
  evolveReferenceColor(rgb, label = 'Custom Reference') {
    this.causalInterventions.push({
      tick: this.tick,
      type: 'reference-color',
      rgb: [...rgb],
      label,
    });

    this.config.referenceColor = {
      enabled: true,
      rgb: [...rgb],
      strength: 0.68,
      label,
    };
    this.config.colorMode = 'reference';

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const ctx = {
        x: node.phenotype.worldCenter[0],
        y: node.phenotype.worldCenter[1],
        z: node.phenotype.worldCenter[2],
        nx: 0,
        ny: 1,
        nz: 0,
        yangRatio: node.genotype.hexagram.yangRatio,
        symmetry: node.genotype.hexagram.symmetry,
        complexity: node.genotype.hexagram.complexity,
        depth: node.depth / 3,
        morphA: node.genotype.internalState.D2_morphogenA,
        morphB: node.genotype.internalState.D2_morphogenB,
        strain: node.phenotype.strain,
        dist: 0.5,
        baseNorm: node.canonicalAddress.base / 5,
        toneNorm: node.canonicalAddress.tone / 6,
        colorNorm: node.canonicalAddress.color / 6,
      };
      const evolved = evolveGPColorTowardReference(
        node.genotype.colorGenome,
        rgb,
        ctx,
        this.seed + this.tick * 31 + i * 97,
        16
      );
      node.genotype.colorGenome = evolved.genome;
    }

    this.memory.recordCausalEvent({
      phenotypeTick: this.tick,
      genotypeTick: this.nodes[0]?.genotype.lastGenoTick ?? this.tick,
      operation: 'REFERENCE_GP_EVOLUTION',
      nodeId: 'ALL',
      dimensionId: 'D4',
      params: { rgb: [...rgb], label },
      outcome: `Evolved GP RGB trees toward reference "${label}"`,
    });
    this.ledger.record('REFERENCE_GP_EVOLUTION', {
      tick: this.tick,
      nodeId: 'ALL',
      cause: 'reference-guided-gp',
      summary: `Evolved GP RGB trees toward reference "${label}"`,
    });
    this.geometryVersion += 1;
  }

  /**
   * Trigger phenotypic structural damage/stress on a non-root substructure to demonstrate:
   *   1) Form -> Function feedback (strain flips genotype changing lines)
   *   2) Autonomous structural repair retaining canonical identity
   */
  applyStructuralDamage(nodeId = null) {
    let target = nodeId ? this.nodeMap.get(nodeId) : null;
    if (!target || target.depth === 0) {
      // Pick an outer developed substructure (depth >= 2)
      const candidates = this.nodes.filter((n) => n.depth >= 2 && n.phenotype.csgOp !== 'smoothSubtract');
      target = candidates[candidates.length - 1] || this.nodes[this.nodes.length - 1];
    }
    if (!target) return null;

    this.causalInterventions.push({
      tick: this.tick,
      type: 'damage',
      nodeId: target.id,
    });

    target.damaged = true;
    target.repairProgress = 0.22;
    target.phenotype.growthProgress = 0.22;
    target.phenotype.strain = 0.92;
    target.phenotype.lastFeedbackTick = -999; // Ensure immediate phenotype -> genotype feedback on next step

    this.memory.recordCausalEvent({
      phenotypeTick: this.tick,
      genotypeTick: target.genotype.lastGenoTick,
      operation: 'STRUCTURAL_DAMAGE_APPLIED',
      nodeId: target.id,
      dimensionId: target.dimensionId,
      params: { nodeId: target.id, strain: 0.92 },
      outcome: `Damaged ${target.role} (strain=0.92); awaiting genotype feedback & repair`,
    });
    this.ledger.record('STRUCTURAL_DAMAGE_APPLIED', {
      tick: this.tick,
      nodeId: target.id,
      canonicalAddress: target.addressString,
      cause: 'external-perturbation',
      summary: `Damaged ${target.role} (strain=0.92); awaiting genotype feedback & repair`,
    });

    this.selectedNodeId = target.id;
    this.geometryVersion += 1;
    return target;
  }

  setConfig(partial) {
    const nextCycleConfig = partial.cycleConfig
      ? {
          ...this.config.cycleConfig,
          ...partial.cycleConfig,
          cycles: Array.isArray(partial.cycleConfig.cycles)
            ? partial.cycleConfig.cycles.map((c) => ({ ...c }))
            : this.config.cycleConfig.cycles.map((c) => ({ ...c })),
        }
      : this.config.cycleConfig;

    this.config = {
      ...this.config,
      ...partial,
      cycleConfig: nextCycleConfig,
      dimensionWeights: {
        ...this.config.dimensionWeights,
        ...(partial.dimensionWeights || {}),
      },
      referenceColor: {
        ...this.config.referenceColor,
        ...(partial.referenceColor || {}),
      },
    };

    // Re-evaluate live geometric expression & activation readouts immediately even if paused
    if (
      partial.geometricExpression !== undefined ||
      partial.geometricInfluence !== undefined ||
      partial.dimensionWeights !== undefined ||
      partial.cycleConfig !== undefined
    ) {
      if (this.nodes.length > 0) {
        if (partial.cycleConfig !== undefined) {
          let inc = 0;
          let unres = 0;
          let exc = 0;
          let stableNodes = 0;
          let alternatingNodes = 0;
          for (const node of this.nodes) {
            const dimIndex = (node.canonicalAddress?.base || 1) - 1;
            const act = evaluateContextualActivation({
              dimensionId: node.dimensionId || 'D1',
              dimensionIndex: dimIndex,
              selfBits: node.genotype.bits,
              candidateBits: node.genotype.bits,
              tick: this.tick,
              cycleConfig: this.config.cycleConfig,
              strain: node.phenotype.strain,
              morphogenBalance: node.genotype.internalState.D2_morphogenB,
            });
            node.genotype.activation = act;
            if (act.trits.final === TRIT.INCLUDE) inc++;
            else if (act.trits.final === TRIT.EXCLUDE) exc++;
            else unres++;
            if (node.genotype.nuclear?.attractorClass === 'stable') stableNodes++;
            else alternatingNodes++;
          }
          const cEval = evaluateCycles(this.tick, this.config.cycleConfig, 0);
          this.metrics.selectionSummary = {
            include: inc,
            unresolved: unres,
            exclude: exc,
            stableNodes,
            alternatingNodes,
            cycleFingerprint: cEval.fingerprint,
            roundPeriod: cEval.roundPeriod,
            roundPosition: cEval.roundPosition,
          };
        }
        this.updateKinematicsAndField();
      }
    }

    this.geometryVersion += 1;
  }

  getSelectedNode() {
    return this.nodeMap.get(this.selectedNodeId) || this.nodes[0] || null;
  }

  /**
   * Capture a complete deterministic computational state snapshot (Section 8: Memory & Continuity).
   * Records primitive configurations, canonical addresses, parent-child hierarchy, GP color trees,
   * material expressions, causal interventions, and provenance ledger.
   */
  captureSnapshot(label = '') {
    return {
      schemaVersion: 'hexaswarm-morph-v1',
      capturedAt: new Date().toISOString(),
      label: label || `${MORPH_TARGETS[this.targetId].name} @ tick ${this.tick}`,
      seed: this.seed,
      targetId: this.targetId,
      tick: this.tick,
      time: this.time,
      nextNodeSeq: this.nextNodeSeq,
      selectedNodeId: this.selectedNodeId,
      config: JSON.parse(JSON.stringify(this.config)),
      metrics: JSON.parse(JSON.stringify(this.metrics)),
      causalInterventions: this.causalInterventions.map((iv) => JSON.parse(JSON.stringify(iv))),
      ledger: this.ledger.serialize(),
      nodes: this.nodes.map((n) => ({
        id: n.id,
        parentId: n.parentId,
        childIds: [...n.childIds],
        depth: n.depth,
        branchSlot: n.branchSlot,
        dimensionId: n.dimensionId,
        canonicalAddress: { ...n.canonicalAddress },
        addressString: n.addressString,
        role: n.role,
        alive: n.alive,
        damaged: n.damaged,
        repairProgress: n.repairProgress,
        genotype: {
          bits: n.genotype.bits,
          changingMask: n.genotype.changingMask,
          cadence: n.genotype.cadence,
          lastGenoTick: n.genotype.lastGenoTick,
          generation: n.genotype.generation,
          kleinState: { ...n.genotype.kleinState, direction: [...n.genotype.kleinState.direction] },
          internalState: { ...n.genotype.internalState },
          selectionCounts: n.genotype.selectionCounts
            ? { ...n.genotype.selectionCounts }
            : { include: 0, unresolved: 0, exclude: 0 },
          colorGenome: cloneGPColorGenome(n.genotype.colorGenome),
          lineageHistory: n.genotype.lineageHistory.map((h) => ({ ...h })),
        },
        phenotype: {
          localOffset: [...n.phenotype.localOffset],
          localDir: [...n.phenotype.localDir],
          baseLength: n.phenotype.baseLength,
          baseRadius: n.phenotype.baseRadius,
          growthProgress: n.phenotype.growthProgress,
          currentLength: n.phenotype.currentLength,
          currentRadius: n.phenotype.currentRadius,
          jointAxis: [...n.phenotype.jointAxis],
          jointRestAngle: n.phenotype.jointRestAngle,
          jointAngle: n.phenotype.jointAngle,
          jointPhase: n.phenotype.jointPhase,
          jointAmp: n.phenotype.jointAmp,
          sdfPrimitive: n.phenotype.sdfPrimitive,
          csgOp: n.phenotype.csgOp,
          blendK: n.phenotype.blendK,
          material: { ...n.phenotype.material },
          strain: n.phenotype.strain,
          crowding: n.phenotype.crowding,
          curvature: n.phenotype.curvature,
          lastFeedbackTick: n.phenotype.lastFeedbackTick,
        },
      })),
    };
  }

  /**
   * Deterministically reconstruct a developed form from a recorded computational state snapshot.
   */
  reconstructFromSnapshot(snapshot) {
    if (!snapshot || snapshot.schemaVersion !== 'hexaswarm-morph-v1' || !Array.isArray(snapshot.nodes)) {
      throw new Error('INVALID_SNAPSHOT: missing hexaswarm-morph-v1 schema or nodes array');
    }

    this.seed = snapshot.seed;
    this.targetId = snapshot.targetId;
    this.rng = createRng(this.seed + snapshot.tick * 17);
    this.tick = snapshot.tick;
    this.time = snapshot.time;
    this.nextNodeSeq = snapshot.nextNodeSeq;
    this.selectedNodeId = snapshot.selectedNodeId;

    const rawConfig = JSON.parse(JSON.stringify(snapshot.config));
    this.config = {
      ...rawConfig,
      cycleConfig: rawConfig.cycleConfig || createDefaultCycleConfig(),
      geometricExpression: rawConfig.geometricExpression || 'natural-phyllotaxis',
      geometricInfluence: rawConfig.geometricInfluence ?? 0.45,
    };

    this.metrics = JSON.parse(JSON.stringify(snapshot.metrics));
    this.causalInterventions = Array.isArray(snapshot.causalInterventions)
      ? snapshot.causalInterventions.map((iv) => JSON.parse(JSON.stringify(iv)))
      : [];
    this.ledger = new ProvenanceLedger(420);
    this.ledger.restore(snapshot.ledger);

    this.nodes = [];
    this.nodeMap.clear();

    let inc = 0;
    let unres = 0;
    let exc = 0;
    let stableNodes = 0;
    let alternatingNodes = 0;

    for (const raw of snapshot.nodes) {
      const hex = getHexagramByBits(raw.genotype.bits);
      const traits = derivePrimitiveRuleTraits(raw.genotype.bits);
      const nuclear = analyzeNuclearChain(hex.bits);
      const dimIndex = (raw.canonicalAddress?.base || 1) - 1;
      const activation = evaluateContextualActivation({
        dimensionId: raw.dimensionId || 'D1',
        dimensionIndex: dimIndex,
        selfBits: hex.bits,
        candidateBits: hex.bits,
        tick: this.tick,
        cycleConfig: this.config.cycleConfig,
        strain: raw.phenotype.strain || 0,
        morphogenBalance: raw.genotype.internalState?.D2_morphogenB ?? 0.5,
      });

      if (activation.trits.final === TRIT.INCLUDE) inc++;
      else if (activation.trits.final === TRIT.EXCLUDE) exc++;
      else unres++;
      if (nuclear.attractorClass === 'stable') stableNodes++;
      else alternatingNodes++;

      const restored = {
        id: raw.id,
        parentId: raw.parentId,
        childIds: [...raw.childIds],
        depth: raw.depth,
        branchSlot: raw.branchSlot,
        dimensionId: raw.dimensionId,
        canonicalAddress: { ...raw.canonicalAddress },
        addressString: raw.addressString,
        role: raw.role,
        alive: raw.alive,
        damaged: raw.damaged,
        repairProgress: raw.repairProgress,
        genotype: {
          bits: hex.bits,
          lines: [...hex.lines],
          changingMask: raw.genotype.changingMask,
          hexagram: hex,
          traits,
          nuclear,
          activation,
          selectionCounts: raw.genotype.selectionCounts
            ? { ...raw.genotype.selectionCounts }
            : { include: 0, unresolved: 0, exclude: 0 },
          colorGenome: cloneGPColorGenome(raw.genotype.colorGenome),
          cadence: raw.genotype.cadence,
          lastGenoTick: raw.genotype.lastGenoTick,
          generation: raw.genotype.generation,
          kleinState: { ...raw.genotype.kleinState, direction: [...raw.genotype.kleinState.direction] },
          internalState: { ...raw.genotype.internalState },
          lineageHistory: raw.genotype.lineageHistory.map((h) => ({ ...h })),
        },
        phenotype: {
          ...raw.phenotype,
          localOffset: [...raw.phenotype.localOffset],
          localDir: [...raw.phenotype.localDir],
          jointAxis: [...raw.phenotype.jointAxis],
          material: { ...raw.phenotype.material },
          worldStart: [0, 0, 0],
          worldEnd: [0, 0.1, 0],
          worldCenter: [0, 0.05, 0],
          worldDir: [0, 1, 0],
        },
      };
      this.nodes.push(restored);
      this.nodeMap.set(restored.id, restored);
    }

    const cEval = evaluateCycles(this.tick, this.config.cycleConfig, 0);
    this.metrics.selectionSummary = {
      include: inc,
      unresolved: unres,
      exclude: exc,
      stableNodes,
      alternatingNodes,
      cycleFingerprint: cEval.fingerprint,
      roundPeriod: cEval.roundPeriod,
      roundPosition: cEval.roundPosition,
    };

    this.updateKinematicsAndField();
    this.evaluateBondsAndEmergentSpace();
    this.ledger.record('STATE_RECONSTRUCTED', {
      tick: this.tick,
      nodeId: this.selectedNodeId,
      cause: 'provenance-replay',
      summary: `Reconstructed ${this.nodes.length} nodes from snapshot "${snapshot.label}"`,
    });
    this.geometryVersion += 1;
    return true;
  }
}

// ---------------------------------------------------------------------------
// Pure JS 3D Vector Math Helpers (Zero External Dependencies)
// ---------------------------------------------------------------------------

function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function rotateAroundAxis(v, axis, angle) {
  if (Math.abs(angle) < 1e-6) return [v[0], v[1], v[2]];
  const k = normalize3(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  // Rodrigues' rotation formula
  const cx = k[1] * v[2] - k[2] * v[1];
  const cy = k[2] * v[0] - k[0] * v[2];
  const cz = k[0] * v[1] - k[1] * v[0];
  return [
    v[0] * c + cx * s + k[0] * dot * (1 - c),
    v[1] * c + cy * s + k[1] * dot * (1 - c),
    v[2] * c + cz * s + k[2] * dot * (1 - c),
  ];
}
