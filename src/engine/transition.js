/**
 * Build One (Trace-Back Selection) & Build Three (Native Return Hold via Bars & Dots)
 * Sections 8, 11, 13, 15, 16
 *
 * Implements:
 *   - All existing transformation operators preserved (Transit, Line flips, Klein D = A^B^C,
 *     Base/Tone/Color/Line carries, Acceptance, Concord, Space gates, Diagonal advance)
 *   - Configuration switch: 'traceback' (meeting of two causal chains via Promise Theory)
 *     vs. 'weighted-random' (preserved original comparison baseline)
 *   - Inert Structure Rule: NEVER manufactures an answer when encountered provenance is
 *     missing or competing outcomes tie; explicitly preserves `status: 'unresolved'`
 *   - Return Hold / Damping Comparison Switch:
 *       'none' | 'fixed' | 'tzolkin' (w_return = w / (1 + r)) | 'bar-dot-hold' (experimental Maya place hold)
 *   - Distinguishes redundant oscillation from meaningful causal/regenerative returns
 *   - Deterministic 10-seed × 2,000-move benchmark runner reproducing comparative metrics.
 */

import { getHexagramByBits, getNuclearBits, hexagramResonance } from './iching.js';
import { encodeMayaDigit, resolveTzolkin } from './maya.js';
import {
  buildSemanticHexagram,
  createVectorPromise,
  evaluatePromiseBinding,
  PROMISE_POLARITY,
} from './promiseSemantics.js';

export const SELECTION_MODES = Object.freeze({
  TRACEBACK: 'traceback',
  WEIGHTED_RANDOM: 'weighted-random',
});

export const DAMPING_MODES = Object.freeze({
  NONE: 'none',
  FIXED: 'fixed',
  TZOLKIN: 'tzolkin',
  BAR_DOT_HOLD: 'bar-dot-hold',
});

export const AVAILABLE_TRANSFORMS = Object.freeze([
  'transit',
  'line-flip',
  'klein-xor',
  'base-tone-color-carry',
  'acceptance',
  'concord',
  'space-gate',
  'diagonal-advance',
]);

/**
 * Klein Analogical Transform Operator (ATO): D = A XOR B XOR C
 */
export function kleinAnalogicalTransform(bitsA, bitsB, bitsC) {
  return (bitsA ^ bitsB ^ bitsC) & 63;
}

/**
 * Exact Hamming distance: popcount(A XOR B)
 */
export function hammingDistance6(bitsA, bitsB) {
  let x = (bitsA ^ bitsB) & 63;
  let count = 0;
  while (x) {
    count += x & 1;
    x >>= 1;
  }
  return count;
}

/**
 * Derive default +b provision and -b acceptance promises from a causal chain's current state & history.
 */
export function deriveChainPromises(chain, role = 'unit') {
  const bits = (chain.bits ?? 0) & 63;
  const hex = getHexagramByBits(bits);
  const nuclearBits = getNuclearBits(bits);
  const features = [
    `upper:${hex.upperTrigram.bits}`,
    `lower:${hex.lowerTrigram.bits}`,
    `nuclear:${nuclearBits}`,
    `dim:${chain.dimensionId || 'D1'}`,
  ];
  if (chain.bodyTag) features.push(`tag:${chain.bodyTag}`);

  const offer = createVectorPromise({
    promiser: chain.id,
    target: '*',
    polarity: PROMISE_POLARITY.PROVISION,
    body: chain.offerBody || `state:${hex.lowerTrigram.bits}`,
    relationType: chain.relationType || 'CAUSES',
    features,
    scope: 'exterior',
  });

  const accept = createVectorPromise({
    promiser: chain.id,
    target: '*',
    polarity: PROMISE_POLARITY.ACCEPTANCE,
    body: chain.acceptBody || `state:${hex.upperTrigram.bits}`,
    relationType: chain.relationType || 'FOLLOWS',
    features,
    scope: 'exterior',
  });

  return { offer, accept, role };
}

/**
 * BUILD ONE: Native Trace-Back Selection via the Meeting of Two Causal Chains (Sections 8 & 11)
 *
 * The underlying structure is INERT:
 *   - A shared address alone is insufficient without causal provenance.
 *   - Provision without compatible acceptance does NOT bind.
 *   - If provenance is missing or multiple candidate transformations tie with equal causal
 *     support, returns `status: 'unresolved'` instead of manufacturing an answer.
 */
export function selectByTraceBack(unitKnowing, encounteredChain, options = {}) {
  const tick = options.tick ?? 0;

  // Step 1 & 2: Resolve occupied address & unit's completed causal history (Chain 1)
  const unitBits = unitKnowing.occupied.bits & 63;
  const unitAddress = unitKnowing.occupied.address;
  const unitHistoryCount = unitKnowing.completed.transitions.length;
  const prevUnitBits =
    unitHistoryCount > 0
      ? unitKnowing.completed.transitions[unitHistoryCount - 1].fromBits
      : unitKnowing.zeroPoint.bits;

  // Step 3: Verify observable encountered chain (Chain 2) carries actual provenance
  if (
    !encounteredChain ||
    !encounteredChain.id ||
    !encounteredChain.provenance ||
    encounteredChain.provenance.length === 0
  ) {
    return {
      status: 'unresolved',
      realized: false,
      reason: 'INSUFFICIENT_ENCOUNTERED_PROVENANCE',
      missingInformation:
        'A shared address or bare symbol alone cannot form an echo; encountered chain requires observable causal provenance.',
      binding: null,
      echo: null,
      candidates: [],
    };
  }

  const encBits = (encounteredChain.bits ?? 0) & 63;
  const encPriorBits =
    (encounteredChain.priorBits !== undefined ? encounteredChain.priorBits : encounteredChain.provenance[0]?.bits ?? encBits) & 63;

  // Step 4 & 5: Evaluate Promise Theory +b provision / -b acceptance overlap
  const unitPromises = encounteredChain.explicitUnitOffer
    ? { offer: encounteredChain.explicitUnitOffer }
    : deriveChainPromises(
        {
          id: unitKnowing.occupantId,
          bits: unitBits,
          dimensionId: unitKnowing.occupied.dimensionId,
          offerBody: options.unitOfferBody,
          bodyTag: options.unitTag,
        },
        'unit'
      );

  const encPromises = encounteredChain.explicitAccept
    ? { accept: encounteredChain.explicitAccept }
    : deriveChainPromises(
        {
          id: encounteredChain.id,
          bits: encBits,
          dimensionId: encounteredChain.dimensionId || 'D2',
          acceptBody: encounteredChain.acceptBody,
          bodyTag: encounteredChain.bodyTag,
        },
        'encountered'
      );

  const semanticHex = buildSemanticHexagram(
    unitBits,
    unitPromises.offer,
    encPromises.accept,
    {
      tick,
      chainA: unitKnowing.getCausalHistorySignature(),
      chainB: `${encounteredChain.id}[${encounteredChain.provenance.length}]`,
    }
  );

  if (!semanticHex.bound) {
    return {
      status: 'unresolved',
      realized: false,
      reason: semanticHex.reason,
      missingInformation:
        'No compatible +b provision and -b acceptance overlap between meeting chains; structure remains inert.',
      binding: null,
      echo: null,
      semanticHexagram: semanticHex,
      candidates: [],
    };
  }

  // Step 6: Enumerate permitted existing transformations from the realized meeting
  const kleinBits = kleinAnalogicalTransform(prevUnitBits, unitBits, encBits);
  const kleinDist = hammingDistance6(unitBits, kleinBits);
  const encDist = hammingDistance6(unitBits, encBits);
  const diffMask = (unitBits ^ encBits) & 63;

  // Lowest changed line bit for single-line flip candidate
  let lowestBitIdx = -1;
  for (let i = 0; i < 6; i++) {
    if ((diffMask >> i) & 1) {
      lowestBitIdx = i;
      break;
    }
  }

  const candidates = [];

  // Candidate 1: Klein Analogical Transform (D = prevUnit XOR curUnit XOR encountered)
  if (kleinBits !== unitBits) {
    candidates.push({
      operator: 'klein-xor',
      nextBits: kleinBits,
      invertible: true,
      inverseMask: (unitBits ^ kleinBits) & 63,
      causalScore: Number(
        (semanticHex.R.strength * 0.55 + (1 - Math.abs(kleinDist - 2) / 6) * 0.45).toFixed(4)
      ),
      basis: `Klein ATO D = ${prevUnitBits} ^ ${unitBits} ^ ${encBits} = ${kleinBits} (Hamming ${kleinDist})`,
    });
  }

  // Candidate 2: Single Line Flip toward encountered state (if differing)
  if (lowestBitIdx >= 0) {
    const flipMask = 1 << lowestBitIdx;
    const flipBits = (unitBits ^ flipMask) & 63;
    candidates.push({
      operator: 'line-flip',
      nextBits: flipBits,
      invertible: true,
      inverseMask: flipMask,
      causalScore: Number(
        (semanticHex.R.strength * 0.5 + hexagramResonance(flipBits, encBits) * 0.5).toFixed(4)
      ),
      basis: `Line ${lowestBitIdx + 1} flip toward encountered chain (Hamming ${encDist} -> ${encDist - 1})`,
    });
  }

  // Candidate 3: Diagonal Advance (simultaneous dimensional order + activation shift)
  const diagMask = ((encPriorBits ^ encBits) & 63) || 0b001001;
  const diagBits = (unitBits ^ diagMask) & 63;
  if (diagBits !== unitBits && options.allowDiagonal !== false) {
    candidates.push({
      operator: 'diagonal-advance',
      nextBits: diagBits,
      invertible: true,
      inverseMask: diagMask,
      causalScore: Number(
        (semanticHex.R.strength * 0.48 + hexagramResonance(diagBits, encBits) * 0.42).toFixed(4)
      ),
      basis: `Diagonal order+activation shift via encountered delta mask ${diagMask.toString(2).padStart(6, '0')}`,
    });
  }

  // Candidate 4: Concord / Space Gate (when both chains share exact bits with distinct histories)
  if (unitBits === encBits && candidates.length === 0) {
    const nuclearNext = getNuclearBits(unitBits);
    candidates.push({
      operator: 'space-gate',
      nextBits: nuclearNext,
      invertible: false, // Nuclear extraction is many-to-one -> knowing.js retains checkpoint!
      inverseMask: (unitBits ^ nuclearNext) & 63,
      causalScore: Number((semanticHex.R.strength * 0.82).toFixed(4)),
      basis: `Concordant meeting at bits=${unitBits} resolves via nuclear space-gate -> ${nuclearNext}`,
    });
  }

  if (candidates.length === 0) {
    return {
      status: 'unresolved',
      realized: false,
      reason: 'NO_PERMITTED_TRANSFORMATION',
      missingInformation: 'Meeting chains produced no permitted transformation candidate.',
      binding: semanticHex.R,
      echo: null,
      semanticHexagram: semanticHex,
      candidates: [],
    };
  }

  // Sort deterministically by causal support; check for exact unresolvable tie!
  candidates.sort((a, b) => b.causalScore - a.causalScore);
  if (
    candidates.length >= 2 &&
    Math.abs(candidates[0].causalScore - candidates[1].causalScore) < 1e-6 &&
    candidates[0].nextBits !== candidates[1].nextBits
  ) {
    return {
      status: 'unresolved',
      realized: false,
      reason: 'AMBIGUOUS_CAUSAL_TIE',
      missingInformation: `Competing transformations (${candidates[0].operator} vs ${candidates[1].operator}) tied at score ${candidates[0].causalScore}; not silently broken by randomness.`,
      binding: semanticHex.R,
      echo: null,
      semanticHexagram: semanticHex,
      candidates,
    };
  }

  const chosen = candidates[0];
  const isReturn = chosen.nextBits === prevUnitBits;
  const meaningfulReturn = isReturn && (semanticHex.R.strength >= 0.7 || Boolean(options.repairContext));

  const echo = {
    chainA: unitKnowing.getCausalHistorySignature(),
    chainB: `${encounteredChain.id}:${encounteredChain.provenance.map((p) => p.bits).join('>')}`,
    meetingAddress: unitAddress,
    bindingNotation: semanticHex.R.notation,
    operator: chosen.operator,
    basis: chosen.basis,
    fromBits: unitBits,
    toBits: chosen.nextBits,
    isReturn,
    meaningfulReturn,
    tick,
  };

  return {
    status: 'resolved',
    realized: true,
    reason: 'CAUSAL_CHAINS_MET',
    chosenTransform: chosen,
    nextBits: chosen.nextBits,
    binding: semanticHex.R,
    semanticHexagram: semanticHex,
    echo,
    candidates,
  };
}

/**
 * Preserved Weighted Random Comparison Baseline (explicit switch, never silently used in traceback mode)
 */
export function selectByWeightedRandom(currentBits, prevBits, rng, options = {}) {
  const dampingMode = options.dampingMode || DAMPING_MODES.TZOLKIN;
  const cycleReturnCount = options.cycleReturnCount || 0;
  const barDotHold = options.barDotHold || null;
  const allowDiagonal = options.allowDiagonal !== false;

  const candidates = [];
  // 6 single-line flips + optional diagonal 2-line flip
  for (let i = 0; i < 6; i++) {
    const nextBits = (currentBits ^ (1 << i)) & 63;
    candidates.push({ operator: 'line-flip', mask: 1 << i, nextBits, baseWeight: 1.0 });
  }
  if (allowDiagonal) {
    // Diagonal advance shifts both lower and upper trigram simultaneously (2-bit diagonal)
    const diagMask1 = 0b001001;
    const diagMask2 = 0b010010;
    const diagMask3 = 0b100100;
    candidates.push({ operator: 'diagonal-advance', mask: diagMask1, nextBits: (currentBits ^ diagMask1) & 63, baseWeight: 0.9 });
    candidates.push({ operator: 'diagonal-advance', mask: diagMask2, nextBits: (currentBits ^ diagMask2) & 63, baseWeight: 0.9 });
    candidates.push({ operator: 'diagonal-advance', mask: diagMask3, nextBits: (currentBits ^ diagMask3) & 63, baseWeight: 0.9 });
  }

  let totalW = 0;
  const weighted = candidates.map((c) => {
    let w = c.baseWeight;
    const isReturn = c.nextBits === prevBits;
    if (isReturn) {
      if (dampingMode === DAMPING_MODES.NONE) {
        w = c.baseWeight;
      } else if (dampingMode === DAMPING_MODES.FIXED) {
        w = c.baseWeight * 0.22;
      } else if (dampingMode === DAMPING_MODES.TZOLKIN) {
        // Existing formula: w_return = w / (1 + r) over completed 13-position cycle
        w = c.baseWeight / (1 + cycleReturnCount);
      } else if (dampingMode === DAMPING_MODES.BAR_DOT_HOLD && barDotHold) {
        w = barDotHold.modulateReturnWeight(c.baseWeight, false);
      }
    }
    totalW += w;
    return { ...c, weight: w, isReturn };
  });

  let pick = rng() * totalW;
  let chosen = weighted[weighted.length - 1];
  for (const item of weighted) {
    pick -= item.weight;
    if (pick <= 0) {
      chosen = item;
      break;
    }
  }
  return chosen;
}

// ---------------------------------------------------------------------------
// BUILD THREE: NATIVE BAR-AND-DOT RETURN HOLD (Section 13)
//
// Uses actual Maya vigesimal bars (5), dots (1), and shell (0) at each place:
//   - Shell (0): no hold at this level (unrestricted)
//   - Dots (1..4): linear hold tension on redundant oscillations
//   - Bars (1..3): cycle-scale hold accumulated from repeated redundant returns
//   - Updated and released ONLY at completed 13-position cycle boundaries
//   - Distinguishes redundant oscillation from meaningful causal/regenerative returns
// ---------------------------------------------------------------------------

export class NativeBarDotHold {
  constructor() {
    this.place0 = encodeMayaDigit(0); // Current cycle redundant oscillation register (0..19)
    this.place1 = encodeMayaDigit(0); // Carry place: persistent multi-cycle drift hold (0..19)
    this.completedInCurrentCycle = 0;
    this.redundantReturnsInCycle = 0;
    this.meaningfulReturnsCount = 0;
    this.cycleBoundariesCrossed = 0;
  }

  /**
   * Compute weight modulation for a candidate return transition.
   * Meaningful causal/regenerative returns bypass oscillation suppression!
   */
  modulateReturnWeight(baseWeight, isMeaningfulReturn = false) {
    if (isMeaningfulReturn) {
      return baseWeight; // Never suppress meaningful causal/regenerative returns!
    }
    if (this.place0.isShell && this.place1.isShell) {
      return baseWeight; // Empty shell = no hold at either level
    }
    // Each bar contributes a structural hold unit (5× dot scale), each dot adds local damping
    const holdPressure = this.place1.bars * 4 + this.place1.dots * 1.5 + this.place0.bars * 1.8 + this.place0.dots * 0.45;
    return baseWeight / (1 + holdPressure);
  }

  /**
   * Observe a completed transition; update bar-dot hold register at completed 13-step cycle boundaries.
   */
  recordCompletedMove({ isReturn, isMeaningfulReturn = false }) {
    this.completedInCurrentCycle += 1;
    if (isReturn) {
      if (isMeaningfulReturn) {
        this.meaningfulReturnsCount += 1;
      } else {
        this.redundantReturnsInCycle += 1;
      }
    }

    // Completed 13-position Tzolk'in trecena boundary -> update & release hold
    if (this.completedInCurrentCycle >= 13) {
      this.cycleBoundariesCrossed += 1;
      if (this.redundantReturnsInCycle > 0) {
        const nextVal = this.place0.value + this.redundantReturnsInCycle;
        if (nextVal >= 20) {
          this.place0 = encodeMayaDigit(nextVal % 20);
          this.place1 = encodeMayaDigit(Math.min(19, this.place1.value + Math.floor(nextVal / 20)));
        } else {
          this.place0 = encodeMayaDigit(nextVal);
        }
      } else {
        // Clean cycle with zero redundant oscillation releases 1 bar (or remaining dots)
        if (this.place0.value > 0) {
          const release = this.place0.bars > 0 ? 5 : this.place0.dots;
          this.place0 = encodeMayaDigit(Math.max(0, this.place0.value - release));
        } else if (this.place1.value > 0) {
          this.place1 = encodeMayaDigit(this.place1.value - 1);
        }
      }
      this.completedInCurrentCycle = 0;
      this.redundantReturnsInCycle = 0;
    }
  }

  getState() {
    return {
      place1: { ...this.place1 },
      place0: { ...this.place0 },
      glyphNotation: `${this.place1.glyph} | ${this.place0.glyph}`,
      numericNotation: `${this.place1.value}.${this.place0.value}`,
      hasHold: !this.place0.isShell || !this.place1.isShell,
      cycleBoundariesCrossed: this.cycleBoundariesCrossed,
      meaningfulReturnsCount: this.meaningfulReturnsCount,
    };
  }
}

function createBenchRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic 10-seed × 2,000-move Damping & Diagonal Benchmark (Sections 13, 15, 22)
 * Independently executes and measures all four modes directly in this build.
 */
export function runDampingBenchmark({ seeds = 10, movesPerSeed = 2000, allowDiagonal = true } = {}) {
  const modes = [
    DAMPING_MODES.NONE,
    DAMPING_MODES.FIXED,
    DAMPING_MODES.TZOLKIN,
    DAMPING_MODES.BAR_DOT_HOLD,
  ];
  const results = {};

  for (const mode of modes) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let totalBackAndForth = 0;
    let totalNewStates = 0;
    let totalMoves = 0;
    let finalHoldGlyph = '◎ | ◎';

    for (let s = 0; s < seeds; s++) {
      const rng = createBenchRng(10007 + s * 7919);
      let cur = (s * 7 + 11) & 63;
      let prev = -1;
      let cycleStep = 0;
      let returnsInCycle = 0;
      let activeCycleReturns = 0;
      const barDot = new NativeBarDotHold();

      // Track sliding window of recent 4 states to measure local novelty per move
      const recentWindow = [cur];

      for (let m = 0; m < movesPerSeed; m++) {
        const chosen = selectByWeightedRandom(cur, prev, rng, {
          dampingMode: mode,
          cycleReturnCount: activeCycleReturns,
          barDotHold: barDot,
          allowDiagonal,
        });

        const isBack = chosen.nextBits === prev;
        if (isBack) {
          totalBackAndForth += 1;
          returnsInCycle += 1;
        }
        if (!recentWindow.includes(chosen.nextBits)) {
          totalNewStates += 1;
        }
        recentWindow.push(chosen.nextBits);
        if (recentWindow.length > 4) recentWindow.shift();

        barDot.recordCompletedMove({ isReturn: isBack, isMeaningfulReturn: false });

        cycleStep += 1;
        if (cycleStep >= 13) {
          activeCycleReturns = returnsInCycle;
          returnsInCycle = 0;
          cycleStep = 0;
        }

        prev = cur;
        cur = chosen.nextBits;
        totalMoves += 1;
      }
      if (s === seeds - 1) {
        finalHoldGlyph = barDot.getState().glyphNotation;
      }
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    results[mode] = {
      mode,
      seeds,
      movesPerSeed,
      totalMoves,
      backAndForthPct: Number(((totalBackAndForth / totalMoves) * 100).toFixed(2)),
      newStatesPerMovePct: Number(((totalNewStates / totalMoves) * 100).toFixed(2)),
      durationMs: Number((t1 - t0).toFixed(2)),
      sampleEndHoldGlyph: mode === DAMPING_MODES.BAR_DOT_HOLD ? finalHoldGlyph : null,
      tzolkinAtEnd: resolveTzolkin(movesPerSeed).traditionalLabel,
    };
  }

  return results;
}
