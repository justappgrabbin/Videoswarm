/**
 * Level 1 Dual Memory & Regeneration Engine (Recovered from Synthia Architecture)
 *
 * Explicitly separates and couples two memory structures without forcing Genotype
 * and Phenotype to operate at identical rates:
 *   1. State Memory (What Exists):
 *      Canonical identity, Genotype (hexagram, nuclear core, GP RGB, cadence),
 *      Phenotype (SDF primitive, CSG op, dimensions, joints, strain),
 *      Relationships (parent/children, harmonic ontological bonds), and
 *      Landed-History Stack (positions occupied stay in history, decomposable across scales).
 *   2. Causal Memory (What Happened to Produce It):
 *      Conditions (independent cycle remainders, nuclear attractor class, ternary trits,
 *      dimensional weights, Klein context), Operations, Asynchronous Tick Delta
 *      (genotypeTick vs phenotypeTick), and Replayable Causal Interventions.
 *
 * Supports:
 *   - Recall (inspect State + Causal history without overwriting live state)
 *   - Recognition (deterministic similarity matching against current live conditions)
 *   - Regeneration:
 *       a) 'exact-state': restores exact Genotype + Phenotype + landed history
 *       b) 'causal-replay': regenerates from Depth-0 primitive seed by replaying
 *          the recorded initial conditions, cycles, geometry, and causal operations.
 *
 * Pure browser-native JavaScript (Level 1 ATO). Zero neural networks, zero LLMs.
 */

import { analyzeNuclearChain, hexagramResonance } from './iching.js';
import { evaluateCycles } from './activationSelection.js';

const STORAGE_KEY = 'hexaswarm_level1_memory_v1';

/**
 * Extract a deterministic Condition Signature from a live MorphogenesisEngine
 * so the swarm can recognize previously encountered conditions without neural embeddings.
 */
export function extractConditionSignature(engine) {
  const root = engine.nodes[0];
  const rootBits = root ? root.genotype.bits : 0;
  const nuclear = analyzeNuclearChain(rootBits);
  const cycleEval = evaluateCycles(engine.tick, engine.config.cycleConfig, 0);

  // Aggregate dominant hexagram bits and attractor distribution across all active nodes
  let stableCount = 0;
  let alternatingCount = 0;
  const dimCounts = { D1: 0, D2: 0, D3: 0, D4: 0 };
  for (let i = 0; i < engine.nodes.length; i++) {
    const n = engine.nodes[i];
    const nc = n.genotype.nuclear || analyzeNuclearChain(n.genotype.bits);
    if (nc.attractorClass === 'stable') stableCount++;
    else alternatingCount++;
    if (dimCounts[n.dimensionId] !== undefined) dimCounts[n.dimensionId]++;
  }
  const total = Math.max(1, engine.nodes.length);

  return {
    targetId: engine.targetId,
    geometricExpression: engine.config.geometricExpression || 'natural-phyllotaxis',
    rootBits,
    rootNumber: nuclear.originalNumber,
    nuclear1Number: nuclear.nuclear1Number,
    nuclear2Number: nuclear.nuclear2Number,
    attractorClass: nuclear.attractorClass,
    stableRatio: Number((stableCount / total).toFixed(3)),
    alternatingRatio: Number((alternatingCount / total).toFixed(3)),
    cycleFingerprint: cycleEval.fingerprint,
    cycleModuli: cycleEval.states.map((s) => s.modulus),
    cycleResidues: cycleEval.states.map((s) => s.residue),
    roundPeriod: cycleEval.roundPeriod,
    dimensionWeights: { ...engine.config.dimensionWeights },
    avgStrain: Number((engine.metrics.avgStrain || 0).toFixed(3)),
    nodeCount: engine.nodes.length,
    maxDepth: engine.metrics.maxDepthReached || 0,
  };
}

/**
 * Compute deterministic Condition Recognition score [0..1] between a live condition
 * and a stored memory episode's condition signature, returning human-readable match reasons.
 */
export function scoreConditionRecognition(liveCond, memCond) {
  const reasons = [];

  // 1. Hexagram symbolic Hamming resonance (0..1)
  const hexRes = hexagramResonance(liveCond.rootBits, memCond.rootBits);
  if (hexRes >= 0.75) {
    reasons.push(`Hexagram resonance ${(hexRes * 100).toFixed(0)}%`);
  }

  // 2. Nuclear attractor class & core alignment (0..1)
  let nuclearScore = 0;
  if (liveCond.nuclear2Number === memCond.nuclear2Number) {
    nuclearScore = 1.0;
    reasons.push(`Nuclear attractor H#${memCond.nuclear2Number} (${memCond.attractorClass})`);
  } else if (liveCond.attractorClass === memCond.attractorClass) {
    nuclearScore = 0.65;
    reasons.push(`Shared ${memCond.attractorClass} nuclear class`);
  } else {
    nuclearScore = 0.15;
  }

  // 3. Modular cycle congruence similarity (works even if cycle lengths differ!)
  let cycleScore = 0.5;
  if (liveCond.cycleModuli.length > 0 && memCond.cycleModuli.length > 0) {
    const n = Math.min(liveCond.cycleModuli.length, memCond.cycleModuli.length);
    let simSum = 0;
    for (let i = 0; i < n; i++) {
      const mA = liveCond.cycleModuli[i] || 1;
      const mB = memCond.cycleModuli[i] || 1;
      const phaseA = liveCond.cycleResidues[i] / mA;
      const phaseB = memCond.cycleResidues[i] / mB;
      const diff = Math.abs(phaseA - phaseB);
      const circDist = Math.min(diff, 1 - diff);
      const modBonus = mA === mB ? 0.18 : 0;
      simSum += Math.min(1, (1 - circDist * 2) * 0.85 + modBonus);
    }
    cycleScore = Math.max(0, Math.min(1, simSum / n));
    if (cycleScore >= 0.72) {
      reasons.push(`Cycle phase match ${(cycleScore * 100).toFixed(0)}%`);
    }
  }

  // 4. Dimensional weight & geometric expression alignment
  let dimDist = 0;
  for (const d of ['D1', 'D2', 'D3', 'D4']) {
    const a = liveCond.dimensionWeights[d] ?? 1;
    const b = memCond.dimensionWeights[d] ?? 1;
    dimDist += Math.abs(a - b);
  }
  const dimScore = Math.max(0, 1 - dimDist / 4);
  const geoBonus = liveCond.geometricExpression === memCond.geometricExpression ? 1.0 : 0.35;
  if (liveCond.geometricExpression === memCond.geometricExpression) {
    reasons.push(`Geometry: ${memCond.geometricExpression}`);
  }
  if (liveCond.targetId === memCond.targetId) {
    reasons.push(`Archetype: ${memCond.targetId}`);
  }

  const totalScore = Number(
    (
      hexRes * 0.28 +
      nuclearScore * 0.24 +
      cycleScore * 0.22 +
      dimScore * 0.14 +
      geoBonus * 0.12
    ).toFixed(3)
  );

  return {
    score: totalScore,
    recognized: totalScore >= 0.62,
    breakdown: {
      hexagram: Number(hexRes.toFixed(2)),
      nuclear: Number(nuclearScore.toFixed(2)),
      cyclical: Number(cycleScore.toFixed(2)),
      dimensional: Number(dimScore.toFixed(2)),
      geometric: Number(geoBonus.toFixed(2)),
    },
    reasons: reasons.length > 0 ? reasons : ['Partial structural correspondence'],
  };
}

/**
 * Dual State + Causal Memory Store (Level 1 Pure JS)
 */
export class SwarmMemoryStore {
  constructor(options = {}) {
    this.persistToLocalStorage = options.persistToLocalStorage ?? true;
    this.maxEpisodes = options.maxEpisodes ?? 24;
    this.episodes = [];
    this.nextEpisodeSeq = 1;
    this.causalLog = []; // Running live causal operations log (what happened)

    if (this.persistToLocalStorage) {
      this.loadFromStorage();
    }
  }

  /**
   * Record a single causal event into the live Causal Memory log.
   * Explicitly preserves asynchronous genotypeTick vs phenotypeTick rates!
   */
  recordCausalEvent(event) {
    const entry = {
      causalId: `C${this.causalLog.length + 1}`,
      phenotypeTick: event.phenotypeTick ?? 0,
      genotypeTick: event.genotypeTick ?? 0,
      cadenceDelta: (event.phenotypeTick ?? 0) - (event.genotypeTick ?? 0),
      operation: event.operation || 'STATE_TRANSITION',
      nodeId: event.nodeId ?? null,
      dimensionId: event.dimensionId ?? 'D1',
      condition: event.condition || null, // { nuclear, trits, cycleFingerprint, kleinRelation }
      params: event.params || null,       // Replayable intervention payload
      outcome: event.outcome || '',
    };
    this.causalLog.push(entry);
    if (this.causalLog.length > 320) {
      this.causalLog.splice(24, 1);
    }
    return entry;
  }

  clearLiveCausalLog() {
    this.causalLog = [];
  }

  /**
   * Capture a complete Dual Memory Episode (State Memory + Causal Memory)
   * capable of both exact restoration AND causal replay regeneration from primitive seed!
   */
  captureEpisode(engine, label = '') {
    const condition = extractConditionSignature(engine);
    const stateSnapshot = engine.captureSnapshot(label);

    // Explicitly separate State Memory (what exists: identity, genotype, phenotype, relationships, landed history)
    // and Causal Memory (what happened: initial seed/config, asynchronous causal events, replayable interventions)
    const stateMemory = {
      schemaVersion: stateSnapshot.schemaVersion,
      nodeCount: stateSnapshot.nodes.length,
      activeBonds: engine.bonds.length,
      relationships: engine.nodes.map((n) => ({
        nodeId: n.id,
        parentId: n.parentId,
        childIds: [...n.childIds],
        depth: n.depth,
        dimensionId: n.dimensionId,
        canonicalAddress: n.addressString,
        landedHistoryCount: n.genotype.lineageHistory.length,
      })),
      // Full Genotype + Phenotype state preserved asynchronously (without collapsing rates)
      genotypeSummary: {
        cadences: Array.from(new Set(engine.nodes.map((n) => n.genotype.cadence))).sort((a, b) => a - b),
        uniqueHexagrams: new Set(engine.nodes.map((n) => n.genotype.hexagram.number)).size,
        mutations: engine.metrics.genotypeMutations,
      },
      phenotypeSummary: {
        tick: engine.tick,
        avgStrain: condition.avgStrain,
        feedbackEvents: engine.metrics.phenotypeFeedbackEvents,
        repairsCompleted: engine.metrics.repairsCompleted,
      },
      snapshot: stateSnapshot,
    };

    const causalMemory = {
      originSeed: engine.seed,
      targetId: engine.targetId,
      developedTicks: engine.tick,
      initialConfig: JSON.parse(JSON.stringify(engine.config)),
      interventions: Array.isArray(engine.causalInterventions)
        ? engine.causalInterventions.map((iv) => JSON.parse(JSON.stringify(iv)))
        : [],
      causalChain: this.causalLog.slice(-90),
      provenanceEntries: engine.ledger.getRecent(40),
    };

    const episode = {
      id: `MEM-${String(this.nextEpisodeSeq++).padStart(3, '0')}`,
      label: label || `${condition.targetId} · H#${condition.rootNumber} @ t${engine.tick}`,
      capturedAt: new Date().toISOString(),
      condition,
      stateMemory,
      causalMemory,
    };

    this.episodes.unshift(episode);
    if (this.episodes.length > this.maxEpisodes) {
      this.episodes.length = this.maxEpisodes;
    }

    this.saveToStorage();
    return episode;
  }

  /**
   * Recognition: Compare live engine conditions against all stored memory episodes.
   */
  recognize(engine, limit = 5) {
    const liveCond = extractConditionSignature(engine);
    const ranked = this.episodes
      .map((ep) => {
        const match = scoreConditionRecognition(liveCond, ep.condition);
        return {
          episodeId: ep.id,
          label: ep.label,
          capturedAt: ep.capturedAt,
          score: match.score,
          recognized: match.recognized,
          breakdown: match.breakdown,
          reasons: match.reasons,
          nodeCount: ep.stateMemory.nodeCount,
          causalSteps: ep.causalMemory.causalChain.length,
          interventionsCount: ep.causalMemory.interventions.length,
        };
      })
      .sort((a, b) => b.score - a.score);

    return {
      liveCondition: liveCond,
      matches: ranked.slice(0, limit),
      bestMatch: ranked[0] || null,
    };
  }

  /**
   * Recall: Retrieve complete State + Causal memory record by ID without modifying the live swarm.
   */
  recall(episodeId) {
    return this.episodes.find((ep) => ep.id === episodeId) || null;
  }

  /**
   * Regeneration:
   *   - mode === 'exact-state': Restores exact State Memory (Genotype + Phenotype + Landed History)
   *   - mode === 'causal-replay': Resets to Depth-0 primitive seed and regenerates by re-executing
   *     the recorded ticks, cycle configuration, geometric expression, and causal interventions!
   */
  regenerate(engine, episodeId, mode = 'exact-state') {
    const ep = this.recall(episodeId);
    if (!ep) {
      throw new Error(`MEMORY_NOT_FOUND: episode ${episodeId} does not exist`);
    }

    if (mode === 'causal-replay') {
      const cm = ep.causalMemory;
      engine.setConfig(JSON.parse(JSON.stringify(cm.initialConfig)));
      engine.reset(cm.targetId, cm.originSeed);

      // Sort recorded causal interventions by tick and replay them faithfully during developmental growth
      const ivByTick = new Map();
      for (const iv of cm.interventions) {
        const arr = ivByTick.get(iv.tick) || [];
        arr.push(iv);
        ivByTick.set(iv.tick, arr);
      }

      const applyTickInterventions = (t) => {
        const tickIvs = ivByTick.get(t);
        if (!tickIvs) return;
        for (const iv of tickIvs) {
          if (iv.type === 'flip-line') {
            engine.flipNodeLine(iv.nodeId, iv.lineIndex);
          } else if (iv.type === 'mutate-color') {
            engine.mutateNodeColor(iv.nodeId);
          } else if (iv.type === 'damage') {
            engine.applyStructuralDamage(iv.nodeId);
          } else if (iv.type === 'reference-color' && iv.rgb) {
            engine.evolveReferenceColor(iv.rgb, iv.label || 'Replayed Reference');
          }
        }
      };

      applyTickInterventions(0);
      const targetTicks = Math.max(0, cm.developedTicks);
      for (let t = 1; t <= targetTicks; t++) {
        engine.step(0.032);
        applyTickInterventions(t);
      }

      engine.ledger.record('MEMORY_CAUSAL_REGENERATION', {
        tick: engine.tick,
        nodeId: engine.selectedNodeId,
        cause: 'causal-memory-replay',
        summary: `Regenerated "${ep.label}" from Depth-0 seed across ${targetTicks} ticks + ${cm.interventions.length} intervention(s)`,
      });

      return {
        mode: 'causal-replay',
        episodeId: ep.id,
        regeneratedNodes: engine.nodes.length,
        replayedTicks: targetTicks,
        replayedInterventions: cm.interventions.length,
      };
    }

    // Default: 'exact-state' restoration of full State Memory + Causal Lineage
    engine.reconstructFromSnapshot(ep.stateMemory.snapshot);
    return {
      mode: 'exact-state',
      episodeId: ep.id,
      regeneratedNodes: engine.nodes.length,
      replayedTicks: ep.stateMemory.snapshot.tick,
      replayedInterventions: ep.causalMemory.interventions.length,
    };
  }

  deleteEpisode(episodeId) {
    this.episodes = this.episodes.filter((e) => e.id !== episodeId);
    this.saveToStorage();
  }

  saveToStorage() {
    if (!this.persistToLocalStorage || typeof window === 'undefined' || !window.localStorage) return;
    try {
      const payload = {
        nextEpisodeSeq: this.nextEpisodeSeq,
        episodes: this.episodes.slice(0, 12),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in restricted sandboxes; memory remains live in RAM
    }
  }

  loadFromStorage() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.episodes)) {
        this.episodes = parsed.episodes;
        this.nextEpisodeSeq = parsed.nextEpisodeSeq || this.episodes.length + 1;
      }
    } catch {
      // Ignore corrupt storage
    }
  }
}
