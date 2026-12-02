/**
 * Build Two: Occupied & Completed Dual-Record Memory Engine (Sections 12 & 20)
 *
 * Implements native dual-record knowing without destroying existing provenance:
 *   1. Occupied Record (Present):
 *      Current canonical address, present occupant ID, current active relationships,
 *      currently observable condition, and active dimensional projections (D1..D5).
 *   2. Completed Record (History):
 *      Only fully executed transitions (Maya elapsed counting), completed Promise bindings,
 *      causal dependencies, previous occupied positions, trace-back checkpoints for
 *      non-invertible operations, and promoted higher-scale channel nodes.
 *
 * Also integrates SAIDO-style Scene Core recognition (immediate revisit recognition with
 * zero unnecessary line changes when structural core evidence matches).
 *
 * Pure browser-native JavaScript. Zero neural networks.
 */

import { getHexagramByBits } from './iching.js';
import { ElapsedMayaCounter, formatVigesimalGlyphs, formatVigesimalNotation } from './maya.js';

export class DualKnowingUnit {
  constructor({
    occupantId,
    initialBits = 0,
    initialAddress = 'D1:G01:L1:C1:T1:B1',
    dimensionId = 'D1',
    tick = 0,
  }) {
    this.occupantId = occupantId;
    this.zeroPoint = {
      bits: initialBits & 63,
      address: initialAddress,
      dimensionId,
      tick,
    };

    // 1) OCCUPIED RECORD: what currently occupies this position
    this.occupied = {
      occupantId,
      address: initialAddress,
      bits: initialBits & 63,
      hexagram: getHexagramByBits(initialBits & 63),
      dimensionId,
      activeRelationships: [],
      observableCondition: {
        tick,
        strain: 0,
        resonance: 0.5,
      },
      dimensionalProjections: {
        D1: dimensionId === 'D1' ? 1 : 0.4,
        D2: dimensionId === 'D2' ? 1 : 0.4,
        D3: dimensionId === 'D3' ? 1 : 0.4,
        D4: dimensionId === 'D4' ? 1 : 0.4,
        D5: 0.25,
      },
    };

    // 2) COMPLETED RECORD: only fully executed transitions (elapsed counting!)
    this.completed = {
      elapsedCounter: new ElapsedMayaCounter(0n, initialBits & 63),
      transitions: [],
      completedBindings: [],
      previousPositions: [
        {
          seq: 0,
          address: initialAddress,
          bits: initialBits & 63,
          tick,
          role: 'zero-point',
        },
      ],
      promotedChannels: [],
    };
  }

  /**
   * Begin a transition (updates occupied cursor without incrementing elapsed completed count yet).
   */
  stageTransition(nextBits, nextAddress) {
    this.completed.elapsedCounter.beginTransition(nextBits & 63);
    this.pendingStage = {
      fromBits: this.occupied.bits,
      fromAddress: this.occupied.address,
      toBits: nextBits & 63,
      toAddress: nextAddress,
    };
  }

  /**
   * Commit a completed transition: updates Occupied Record AND increments Maya elapsed count
   * and Completed Record ONLY now that the transition is complete.
   */
  commitCompletedTransition({
    toBits,
    toAddress,
    operator = 'line-flip',
    invertible = true,
    inverseMask = null,
    binding = null,
    echo = null,
    encounteredChainId = null,
    causalDependencies = [],
    tick = 0,
    meaningfulReturn = false,
  }) {
    const prevBits = this.occupied.bits;
    const prevAddress = this.occupied.address;
    const nextBitsClean = toBits & 63;

    if (!this.completed.elapsedCounter.pendingTransition) {
      this.completed.elapsedCounter.beginTransition(nextBitsClean);
    }
    this.completed.elapsedCounter.completeTransition();
    this.pendingStage = null;

    const seq = this.completed.transitions.length + 1;
    const elapsedVal = this.completed.elapsedCounter.getCompletedValue();
    const elapsedNotation = formatVigesimalNotation(this.completed.elapsedCounter.completedPlaces);
    const elapsedGlyphs = formatVigesimalGlyphs(this.completed.elapsedCounter.completedPlaces);

    // Retain checkpoint whenever transformation is non-invertible so trace-back never invents history
    const record = {
      seq,
      fromBits: prevBits,
      toBits: nextBitsClean,
      fromAddress: prevAddress,
      toAddress,
      operator,
      invertible: Boolean(invertible),
      inverseMask: inverseMask !== null ? inverseMask & 63 : (prevBits ^ nextBitsClean) & 63,
      checkpointBefore: invertible
        ? null
        : {
            bits: prevBits,
            address: prevAddress,
            dimensionId: this.occupied.dimensionId,
          },
      binding,
      echo,
      encounteredChainId,
      causalDependencies: [...causalDependencies],
      meaningfulReturn: Boolean(meaningfulReturn),
      completedAtTick: tick,
      elapsedCount: elapsedVal.toString(),
      elapsedNotation,
      elapsedGlyphs,
    };

    this.completed.transitions.push(record);
    if (binding) {
      this.completed.completedBindings.push(binding);
    }
    this.completed.previousPositions.push({
      seq,
      address: toAddress,
      bits: nextBitsClean,
      tick,
      operator,
    });

    // Update Occupied Record
    this.occupied.bits = nextBitsClean;
    this.occupied.hexagram = getHexagramByBits(nextBitsClean);
    this.occupied.address = toAddress;
    this.occupied.observableCondition.tick = tick;
    if (binding) {
      this.occupied.activeRelationships = [
        ...this.occupied.activeRelationships.slice(-11),
        binding,
      ];
    }

    return record;
  }

  /**
   * Trace-back from the current completed state all the way to the zero point.
   * Recovers prior bits via exact inverse when invertible, or retained checkpoint when non-invertible.
   */
  traceBackToZero() {
    const steps = [];
    let cursorBits = this.occupied.bits;
    let cursorAddress = this.occupied.address;
    let recoveredExact = true;

    for (let i = this.completed.transitions.length - 1; i >= 0; i--) {
      const tr = this.completed.transitions[i];
      let priorBits;
      let recoveryMethod;

      if (tr.invertible) {
        priorBits = (cursorBits ^ tr.inverseMask) & 63;
        recoveryMethod = 'exact-inverse-operator';
      } else if (tr.checkpointBefore) {
        priorBits = tr.checkpointBefore.bits & 63;
        recoveryMethod = 'retained-checkpoint';
      } else {
        priorBits = tr.fromBits & 63;
        recoveryMethod = 'provenance-log-fallback';
        recoveredExact = false;
      }

      if (priorBits !== tr.fromBits) {
        recoveredExact = false;
      }

      steps.push({
        seq: tr.seq,
        fromBits: cursorBits,
        recoveredPriorBits: priorBits,
        fromAddress: cursorAddress,
        recoveredPriorAddress: tr.fromAddress,
        operator: tr.operator,
        recoveryMethod,
        encounteredChainId: tr.encounteredChainId,
      });

      cursorBits = priorBits;
      cursorAddress = tr.fromAddress;
    }

    const reachedZeroPoint =
      cursorBits === this.zeroPoint.bits && cursorAddress === this.zeroPoint.address;

    return {
      occupantId: this.occupantId,
      stepsReversed: steps.length,
      reachedZeroPoint,
      recoveredExact: recoveredExact && reachedZeroPoint,
      zeroPointBits: this.zeroPoint.bits,
      recoveredZeroBits: cursorBits,
      trace: steps,
    };
  }

  /**
   * Scale Promotion (Section 12):
   * A completed channel (path of completed transitions) becomes a higher-scale node
   * and the beginning of a subsequent count at the next scale!
   */
  promoteCompletedChannel(channelLabel = 'Channel') {
    const count = this.completed.transitions.length;
    if (count === 0) return null;

    const startPos = this.completed.previousPositions[0];
    const endPos = this.completed.previousPositions[this.completed.previousPositions.length - 1];
    const pathBits = this.completed.transitions.map((t) => t.toBits);
    const channelNode = {
      nodeId: `CHN-${this.occupantId}-${this.completed.promotedChannels.length + 1}`,
      scale: this.completed.promotedChannels.length + 1,
      label: channelLabel,
      occupantId: this.occupantId,
      originAddress: startPos.address,
      terminalAddress: endPos.address,
      originBits: startPos.bits,
      terminalBits: endPos.bits,
      completedTransitionCount: count,
      elapsedVigesimal: formatVigesimalNotation(this.completed.elapsedCounter.completedPlaces),
      constituentSeqRange: [1, count],
      pathDigest: pathBits.join('-'),
      // Starts a fresh higher-scale elapsed counter anchored at this promoted node
      higherScaleCounter: new ElapsedMayaCounter(0n, endPos.bits).serialize(),
    };

    this.completed.promotedChannels.push(channelNode);
    return channelNode;
  }

  /**
   * Compact provenance signature for causal-chain meeting checks.
   */
  getCausalHistorySignature() {
    const seqs = this.completed.transitions.map((t) => `${t.seq}:${t.operator}:${t.toBits}`);
    return `${this.occupantId}@${this.zeroPoint.bits}[${seqs.join('>')}]`;
  }

  /**
   * Export clean UI/test summary of both records.
   */
  summarize() {
    return {
      occupantId: this.occupantId,
      occupied: {
        address: this.occupied.address,
        bits: this.occupied.bits,
        hexagramNumber: this.occupied.hexagram.number,
        hexagramName: this.occupied.hexagram.name,
        hexagramUnicode: this.occupied.hexagram.unicode,
        dimensionId: this.occupied.dimensionId,
        activeBindingsCount: this.occupied.activeRelationships.length,
      },
      completed: {
        elapsedCount: this.completed.elapsedCounter.getCompletedValue().toString(),
        elapsedNotation: formatVigesimalNotation(this.completed.elapsedCounter.completedPlaces),
        elapsedGlyphs: formatVigesimalGlyphs(this.completed.elapsedCounter.completedPlaces),
        tzolkin: this.completed.elapsedCounter.getTzolkinCoordinate(),
        transitionsCount: this.completed.transitions.length,
        bindingsCount: this.completed.completedBindings.length,
        promotedChannelsCount: this.completed.promotedChannels.length,
        historySignature: this.getCausalHistorySignature(),
      },
    };
  }
}

/**
 * Criterion 14 check: Identical observable states with different causal histories are
 * NEVER falsely treated as identical complete states!
 */
export function compareCompleteStates(unitA, unitB) {
  const observableMatch =
    unitA.occupied.bits === unitB.occupied.bits &&
    unitA.occupied.address === unitB.occupied.address;
  const historyMatch = unitA.getCausalHistorySignature() === unitB.getCausalHistorySignature();
  return {
    observableMatch,
    historyMatch,
    completeStateIdentical: observableMatch && historyMatch,
    distinctHistoriesAtSamePosition: observableMatch && !historyMatch,
  };
}

/**
 * SAIDO-Style Scene Core Recognition & Regenerative Continuity (Section 20)
 * Preserves stable scene cores so revisiting an established scene recognizes it immediately
 * with zero unnecessary line changes.
 */
export class SceneCoreRegistry {
  constructor() {
    this.cores = new Map();
  }

  registerSceneCore(sceneId, nodes, evidenceWeight = 1) {
    const coreSignature = nodes
      .map((n) => `${n.role || n.id}:${n.genotype?.bits ?? n.bits ?? 0}`)
      .sort()
      .join('|');
    const existing = this.cores.get(sceneId);
    const core = {
      sceneId,
      coreSignature,
      nodeCount: nodes.length,
      evidenceCount: existing ? existing.evidenceCount + evidenceWeight : evidenceWeight,
      stableAddresses: nodes.map((n) => n.addressString || n.address || n.id),
      bitVector: nodes.map((n) => (n.genotype ? n.genotype.bits : n.bits ?? 0)),
    };
    this.cores.set(sceneId, core);
    return core;
  }

  recognizeRevisit(sceneId, currentNodes) {
    const core = this.cores.get(sceneId);
    if (!core) {
      return { recognized: false, lineChanges: null, reason: 'SCENE_CORE_NOT_FOUND' };
    }
    const curSig = currentNodes
      .map((n) => `${n.role || n.id}:${n.genotype?.bits ?? n.bits ?? 0}`)
      .sort()
      .join('|');

    if (curSig === core.coreSignature) {
      core.evidenceCount += 1;
      return {
        recognized: true,
        immediateRevisit: true,
        lineChanges: 0,
        evidenceCount: core.evidenceCount,
        reason: 'EXACT_SCENE_CORE_MATCH',
      };
    }

    // Count minimal differing line bits across matching indices
    let lineChanges = 0;
    const len = Math.min(core.bitVector.length, currentNodes.length);
    for (let i = 0; i < len; i++) {
      const curBits = currentNodes[i].genotype ? currentNodes[i].genotype.bits : currentNodes[i].bits ?? 0;
      let xor = (core.bitVector[i] ^ curBits) & 63;
      while (xor) {
        lineChanges += xor & 1;
        xor >>= 1;
      }
    }
    return {
      recognized: lineChanges <= 3,
      immediateRevisit: lineChanges === 0,
      lineChanges,
      evidenceCount: core.evidenceCount,
      reason: lineChanges === 0 ? 'EXACT_SCENE_CORE_MATCH' : 'PARTIAL_CORE_DRIFT',
    };
  }
}
