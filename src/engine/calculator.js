/**
 * Build Four: HexaSwarm Native Semantic Calculator (Sections 4, 5, 6, 14, 15, 20, 21, 22)
 *
 * Governing Principle:
 *   The size of a possibility space does not determine the computational cost of
 *   identifying, transforming, or rendering one state within that space.
 *   Address -> Resolve -> Relate -> Transform -> Regenerate -> Render.
 *
 * Implements:
 *   - Simultaneous lossless 3+3 (Paired Trigrams) and 3+2+1 (8×4×2 Mixed-Resolution)
 *     projections on the SAME unchanged 6-bit binary hexagram register
 *   - Exact BigInt hierarchical hexagram coordinates (6 hexagrams = 64^6 = 68,719,476,736
 *     in 36 raw address bits, arbitrary depth k >= 1, zero 32-bit overflow, zero enumeration)
 *   - Universal 64 primitives (4×4×4) & 16 Boolean operation families (2, 4, 8, and 2 [unresolved])
 *   - Dimension-specific orders (King Wen, Mawangdui, Fu Xi, Design Activation, Space)
 *     preserving both Reading Order and JUT Birth Order without collapsing them
 *   - Native single-bit local delta propagation (reports changed vs persistent values)
 *   - Forward calculation & Reverse recognition (explicitly preserving ambiguity on many-to-one maps)
 *   - Native-scale vs flattened-representation benchmark.
 */

import { analyzeNuclearChain, getHexagramByBits, getHexagramByNumber, TRIGRAMS } from './iching.js';
import { createCanonicalAddress, serializeCanonicalAddress } from './ontologyAddress.js';
import { resolveLongCountTzolkin, resolveTzolkin, toVigesimalPlaces, tzolkinDirectJump } from './maya.js';
import { evaluatePromiseBinding, createVectorPromise, PROMISE_POLARITY } from './promiseSemantics.js';

// ---------------------------------------------------------------------------
// 1. READING ORDER vs JUT BIRTH ORDER (Section 4 — Never Collapsed Into One)
// ---------------------------------------------------------------------------

export const READING_ORDER = Object.freeze(['D1', 'D2', 'D3', 'D4', 'D5']);
export const BIRTH_ORDER = Object.freeze(['D3', 'D1', 'D5', 'D4', 'D2']);

export const DIMENSION_ROLES = Object.freeze({
  D1: { name: 'Movement', orderName: 'King Wen', macro: 'I Ching', micro: 'Klein ATO', geometry: 'straight-vertical' },
  D2: { name: 'Evolution', orderName: 'Mawangdui', macro: 'Temporal Recurrence', micro: 'Morphogen Gradient', geometry: 'cross-horizontal' },
  D3: { name: 'Being', orderName: 'Fu Xi Binary', macro: 'Semantic Spacetime', micro: 'Human Design', geometry: 'straight-vertical-inverse' },
  D4: { name: 'Design', orderName: 'Color·Tone·Base Activation', macro: 'Structural Topology', micro: 'Gate·Line·C·T·B', geometry: 'diagonal-activation' },
  D5: { name: 'Space', orderName: 'Originating-Dimension Reading', macro: 'Emergent Field', micro: 'Realized Binding R(A,B)', geometry: 'emergent-condition' },
});

// Mawangdui upper-trigram grouping order (Rutt, Zhouyi):
// Qian (7), Gen (4), Kan (2), Zhen (1), Kun (0), Dui (3), Li (5), Xun (6)
export const MAWANGDUI_UPPER_TRIGRAM_ORDER = Object.freeze([7, 4, 2, 1, 0, 3, 5, 6]);

// ---------------------------------------------------------------------------
// 2. UNIVERSAL 64 PRIMITIVES (4×4×4) & 16 BOOLEAN OPERATOR FAMILIES (2, 4, 8, 2)
// ---------------------------------------------------------------------------

export function getUniversalPrimitiveAddress(bits) {
  const b = bits & 63;
  return {
    bits: b,
    contributingDimSlot: (b >> 4) & 3, // 0..3 (4 contributing dimensions)
    rungSlot: (b >> 2) & 3,            // 0..3 (4 rungs)
    subItemSlot: b & 3,                // 0..3 (4 sub-items)
    formula: '4 × 4 × 4 = 64',
  };
}

export const BOOLEAN_OPERATION_FAMILIES = Object.freeze({
  constants2: {
    size: 2,
    placementStatus: 'placed',
    ops: [
      { id: 0, name: 'FALSE', eval: () => 0 },
      { id: 15, name: 'TRUE', eval: () => 1 },
    ],
  },
  unary4: {
    size: 4,
    placementStatus: 'placed',
    ops: [
      { id: 3, name: 'PROJ_A', eval: (a) => a & 1 },
      { id: 5, name: 'PROJ_B', eval: (_a, b) => b & 1 },
      { id: 12, name: 'NOT_A', eval: (a) => (a & 1) ^ 1 },
      { id: 10, name: 'NOT_B', eval: (_a, b) => (b & 1) ^ 1 },
    ],
  },
  binaryAsymmetric8: {
    size: 8,
    placementStatus: 'placed',
    ops: [
      { id: 1, name: 'AND', eval: (a, b) => (a & b) & 1 },
      { id: 7, name: 'OR', eval: (a, b) => (a | b) & 1 },
      { id: 14, name: 'NAND', eval: (a, b) => ((a & b) ^ 1) & 1 },
      { id: 8, name: 'NOR', eval: (a, b) => ((a | b) ^ 1) & 1 },
      { id: 2, name: 'A_AND_NOT_B', eval: (a, b) => (a & (b ^ 1)) & 1 },
      { id: 4, name: 'NOT_A_AND_B', eval: (a, b) => ((a ^ 1) & b) & 1 },
      { id: 11, name: 'A_IMPLIES_B', eval: (a, b) => ((a ^ 1) | b) & 1 },
      { id: 13, name: 'B_IMPLIES_A', eval: (a, b) => (a | (b ^ 1)) & 1 },
    ],
  },
  unresolvedPair2: {
    size: 2,
    placementStatus: 'unresolved', // Explicitly unresolved per Section 5 & UR-02!
    ops: [
      { id: 6, name: 'XOR', eval: (a, b) => (a ^ b) & 1 },
      { id: 9, name: 'XNOR', eval: (a, b) => ((a ^ b) ^ 1) & 1 },
    ],
  },
});

// ---------------------------------------------------------------------------
// 3. DUAL LOSSLESS 6-BIT HEXAGRAM REGISTER PROJECTIONS (Section 6.1 & 6.2)
//    Same unchanged 6-bit register supports BOTH 3+3 and 3+2+1 simultaneously!
// ---------------------------------------------------------------------------

export function decodeHexagram3Plus3(bits) {
  const reg = bits & 63;
  const receptive3 = reg & 0b111;          // Lower trigram (bits 0..2)
  const expressive3 = (reg >> 3) & 0b111;  // Upper trigram (bits 3..5)
  return {
    registerBits: reg,
    decomposition: '3+3',
    expressive3,
    receptive3,
    upperTrigram: TRIGRAMS[expressive3],
    lowerTrigram: TRIGRAMS[receptive3],
  };
}

export function encodeHexagram3Plus3(expressive3, receptive3) {
  return (((expressive3 & 0b111) << 3) | (receptive3 & 0b111)) & 63;
}

/**
 * Mixed-resolution 3+2+1 local swarm parameters (8 × 4 × 2 = 64).
 * Intentionally neutral field names (no invented permanent semantic assignments).
 */
export function decodeHexagram3Plus2Plus1(bits) {
  const reg = bits & 63;
  const field3 = (reg >> 3) & 0b111; // 3 bits -> 8 states (0..7)
  const field2 = (reg >> 1) & 0b11;  // 2 bits -> 4 states (0..3)
  const field1 = reg & 0b1;          // 1 bit  -> 2 states (0..1)
  return {
    registerBits: reg,
    decomposition: '3+2+1',
    field3,
    field2,
    field1,
    cardinalities: [8, 4, 2],
  };
}

export function encodeHexagram3Plus2Plus1(field3, field2, field1) {
  return (((field3 & 0b111) << 3) | ((field2 & 0b11) << 1) | (field1 & 0b1)) & 63;
}

// ---------------------------------------------------------------------------
// 4. HIERARCHICAL BIGINT HEXAGRAM COORDINATES (Section 6.3)
//    6 hexagrams = 64^6 = 68,719,476,736 states in 36 raw BigInt bits.
//    NEVER enumerates the possibility space; executes strictly in O(depth).
// ---------------------------------------------------------------------------

export function encodeHierarchicalAddress(hexBitsArray) {
  if (!Array.isArray(hexBitsArray) || hexBitsArray.length === 0) {
    throw new RangeError('HIERARCHICAL_EMPTY: expected non-empty array of 6-bit hexagram registers');
  }
  let raw = 0n;
  const depth = hexBitsArray.length;
  for (let i = 0; i < depth; i++) {
    const b = BigInt(hexBitsArray[i] & 63);
    raw = (raw << 6n) | b;
  }
  const bitWidth = depth * 6;
  const spaceSize = 1n << BigInt(bitWidth);
  return {
    depth,
    bitWidth,
    rawBigInt: raw,
    rawHex: `0x${raw.toString(16).padStart(Math.ceil(bitWidth / 4), '0')}`,
    spaceSizeBigInt: spaceSize,
    spaceSizeFormatted: spaceSize.toLocaleString('en-US'),
    coords: hexBitsArray.map((b) => b & 63),
    opsCount: depth,
  };
}

export function decodeHierarchicalAddress(rawBigInt, depth = 6) {
  const val = BigInt(rawBigInt);
  const coords = new Array(depth);
  for (let i = depth - 1; i >= 0; i--) {
    const shift = BigInt((depth - 1 - i) * 6);
    coords[i] = Number((val >> shift) & 63n);
  }
  const bitWidth = depth * 6;
  const spaceSize = 1n << BigInt(bitWidth);
  return {
    depth,
    bitWidth,
    rawBigInt: val,
    rawHex: `0x${val.toString(16).padStart(Math.ceil(bitWidth / 4), '0')}`,
    spaceSizeBigInt: spaceSize,
    spaceSizeFormatted: spaceSize.toLocaleString('en-US'),
    coords,
    opsCount: depth,
  };
}

/**
 * Modify a single hexagram coordinate at `levelIndex` (0 = most significant, depth-1 = least)
 * in O(1) BigInt operations without touching any other coordinate!
 */
export function modifyHierarchicalCoordinate(rawBigInt, depth, levelIndex, newBits) {
  if (levelIndex < 0 || levelIndex >= depth) {
    throw new RangeError(`LEVEL_OUT_OF_RANGE: ${levelIndex} for depth ${depth}`);
  }
  const shift = BigInt((depth - 1 - levelIndex) * 6);
  const clearMask = ~(63n << shift);
  const updated = (BigInt(rawBigInt) & clearMask) | (BigInt(newBits & 63) << shift);
  return {
    rawBigInt: updated,
    changedLevel: levelIndex,
    persistentLevels: depth - 1,
    opsCount: 1,
  };
}

// ---------------------------------------------------------------------------
// 5. DIMENSION-SPECIFIC ORDERS & PROJECTIONS (Section 15)
// ---------------------------------------------------------------------------

export function projectAcrossDimensions(bits, canonicalAddr = null, originatingDim = 'D1') {
  const b = bits & 63;
  const hex = getHexagramByBits(b);
  const p33 = decodeHexagram3Plus3(b);
  const p321 = decodeHexagram3Plus2Plus1(b);
  const nuclear = analyzeNuclearChain(b);
  const universal = getUniversalPrimitiveAddress(b);

  // Mawangdui upper-trigram group index (0..7)
  const mawangduiUpperIdx = MAWANGDUI_UPPER_TRIGRAM_ORDER.indexOf(p33.expressive3);

  const addr =
    canonicalAddr ||
    createCanonicalAddress({
      dimension: originatingDim,
      gate: hex.number,
      line: (p321.field3 % 6) + 1,
      color: (p321.field2 % 6) + 1,
      tone: ((p321.field3 + p321.field1) % 6) + 1,
      base: (universal.contributingDimSlot % 5) + 1,
    });

  return {
    registerBits: b,
    canonicalAddress: addr,
    canonicalString: serializeCanonicalAddress(addr),
    readingOrder: READING_ORDER,
    birthOrder: BIRTH_ORDER,
    projections: {
      D1: {
        dimension: 'Movement',
        order: 'King Wen',
        index: hex.number, // 1..64
        unicode: hex.unicode,
        name: hex.name,
        nuclearAttractor: `${nuclear.nuclear1Number}→${nuclear.nuclear2Number} (${nuclear.attractorClass})`,
      },
      D2: {
        dimension: 'Evolution',
        order: 'Mawangdui',
        upperGroupIndex: mawangduiUpperIdx,
        upperGroupTrigram: TRIGRAMS[p33.expressive3].name,
        lowerTrigramBits: p33.receptive3,
        lowerTrigramOrderStatus: 'unresolved-manuscript-variants-flagged',
      },
      D3: {
        dimension: 'Being',
        order: 'Fu Xi Binary',
        binaryIndex: b, // 0..63
        binaryString: hex.binaryStr,
        universalSlot: `(${universal.contributingDimSlot},${universal.rungSlot},${universal.subItemSlot})`,
      },
      D4: {
        dimension: 'Design',
        order: 'Gate·Line·Color·Tone·Base Activation',
        chain: `G${addr.gate}.L${addr.line}.C${addr.color}.T${addr.tone}.B${addr.base}`,
        symmetry: hex.symmetry,
      },
      D5: {
        dimension: 'Space',
        order: `Emergent through ${originatingDim} (${DIMENSION_ROLES[originatingDim]?.name || 'Movement'})`,
        originatingDimension: originatingDim,
        commentary: `Space condition emerged from ${DIMENSION_ROLES[originatingDim]?.name || 'Movement'} at ${hex.unicode} #${hex.number} (${nuclear.attractorClass})`,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// 6. COMPLETE NATIVE SEMANTIC CALCULATOR (Sections 14, 20, 21)
// ---------------------------------------------------------------------------

export class NativeSemanticCalculator {
  constructor(options = {}) {
    this.depth = options.depth ?? 6;
    const initCoords =
      options.initialCoords && options.initialCoords.length === this.depth
        ? options.initialCoords
        : [0b101110, 0b000111, 0b110011, 0b010101, 0b111000, 0b001010].slice(0, this.depth);
    this.encoded = encodeHierarchicalAddress(initCoords);
    this.elapsedDays = BigInt(options.elapsedDays ?? 0);
    this.originatingDim = options.originatingDim || 'D1';
    this.lastDeltaReport = null;
  }

  /**
   * Forward Calculation:
   *   Address -> Relationships -> State -> Projections -> Observable Summary
   * Expands ONLY the active depth coordinates (O(depth), never enumerates 64^depth).
   */
  resolveState(options = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const activeLevel = Math.max(0, Math.min(this.depth - 1, options.activeLevel ?? 0));
    const decoded = decodeHierarchicalAddress(this.encoded.rawBigInt, this.depth);
    const activeBits = decoded.coords[activeLevel];
    const hex = getHexagramByBits(activeBits);
    const p33 = decodeHexagram3Plus3(activeBits);
    const p321 = decodeHexagram3Plus2Plus1(activeBits);
    const nuclear = analyzeNuclearChain(activeBits);
    const dims = projectAcrossDimensions(activeBits, null, this.originatingDim);
    const tz = resolveTzolkin(this.elapsedDays);
    const longCountTz = resolveLongCountTzolkin(this.elapsedDays);
    const vigesimal = toVigesimalPlaces(this.elapsedDays);

    // Optional relational promise check between expressive (upper) and receptive (lower) poles
    const offer = createVectorPromise({
      promiser: `E:${p33.upperTrigram.name}`,
      target: '*',
      polarity: PROMISE_POLARITY.PROVISION,
      body: `trigram:${p33.expressive3}`,
      relationType: 'EXPRESSES',
      features: [`yang:${Math.round(hex.yangRatio * 6)}`, `nuc:${nuclear.nuclear2Number}`],
    });
    const accept = createVectorPromise({
      promiser: `R:${p33.lowerTrigram.name}`,
      target: '*',
      polarity: PROMISE_POLARITY.ACCEPTANCE,
      body: options.requireExactPolarMatch ? `trigram:${p33.receptive3}` : '*',
      relationType: 'EXPRESSES',
      features: [`yang:${Math.round(hex.yangRatio * 6)}`, `nuc:${nuclear.nuclear2Number}`],
    });
    const bindingEval = evaluatePromiseBinding(offer, accept, { tick: Number(this.elapsedDays) });

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    return {
      address: decoded,
      activeLevel,
      activeBits,
      hexagram: hex,
      projection3Plus3: p33,
      projection3Plus2Plus1: p321,
      nuclear,
      dimensions: dims,
      maya: {
        elapsedDays: this.elapsedDays.toString(),
        vigesimalPlaces: vigesimal,
        longCount: longCountTz.longCount,
        tzolkin: tz,
      },
      semanticBinding: bindingEval,
      performance: {
        resolvedElements: this.depth,
        totalSpaceSize: decoded.spaceSizeFormatted,
        opsCount: decoded.opsCount + 4,
        resolveMs: Number((t1 - t0).toFixed(4)),
      },
    };
  }

  /**
   * Native Single-Bit Delta: flips ONE bit inside ONE level coordinate.
   * Tracks exact changed vs persistent local values so unrelated state is never rebuilt!
   */
  applyLocalBitDelta(levelIndex, bitIndex) {
    if (bitIndex < 0 || bitIndex > 5) {
      throw new RangeError(`BIT_INDEX_RANGE: expected 0..5, got ${bitIndex}`);
    }
    const beforeDecoded = decodeHierarchicalAddress(this.encoded.rawBigInt, this.depth);
    const oldBits = beforeDecoded.coords[levelIndex];
    const newBits = (oldBits ^ (1 << bitIndex)) & 63;

    const old33 = decodeHexagram3Plus3(oldBits);
    const new33 = decodeHexagram3Plus3(newBits);
    const old321 = decodeHexagram3Plus2Plus1(oldBits);
    const new321 = decodeHexagram3Plus2Plus1(newBits);

    const mod = modifyHierarchicalCoordinate(this.encoded.rawBigInt, this.depth, levelIndex, newBits);
    this.encoded = decodeHierarchicalAddress(mod.rawBigInt, this.depth);

    const changedFields = [];
    const persistentFields = [];

    if (old33.expressive3 !== new33.expressive3) changedFields.push('3+3:expressive3');
    else persistentFields.push('3+3:expressive3');

    if (old33.receptive3 !== new33.receptive3) changedFields.push('3+3:receptive3');
    else persistentFields.push('3+3:receptive3');

    if (old321.field3 !== new321.field3) changedFields.push('3+2+1:field3');
    else persistentFields.push('3+2+1:field3');

    if (old321.field2 !== new321.field2) changedFields.push('3+2+1:field2');
    else persistentFields.push('3+2+1:field2');

    if (old321.field1 !== new321.field1) changedFields.push('3+2+1:field1');
    else persistentFields.push('3+2+1:field1');

    const report = {
      levelIndex,
      bitIndex,
      oldBits,
      newBits,
      changedLevels: 1,
      persistentLevels: this.depth - 1,
      changedFields,
      persistentFields,
      changedCount: changedFields.length,
      persistentCount: persistentFields.length + (this.depth - 1) * 5,
      nativeOps: 1,
    };
    this.lastDeltaReport = report;
    return report;
  }

  /**
   * Direct O(1) Cyclic Seek via CRT without stepping intermediate days.
   */
  seekToTzolkin(targetC13, targetC20) {
    const cur = resolveTzolkin(this.elapsedDays);
    const jump = tzolkinDirectJump(cur, { c13: targetC13, c20: targetC20 });
    this.elapsedDays += BigInt(jump.delta);
    return {
      from: cur,
      to: resolveTzolkin(this.elapsedDays),
      deltaDays: jump.delta,
      operations: jump.operations,
      reconstructedCausalHistory: false,
    };
  }

  /**
   * Reverse Recognition (Section 20):
   *   Observable Features -> Candidate 6-Bit Addresses
   * Explicitly preserves ambiguity when multiple addressed states produce equivalent observations!
   */
  reverseRecognize(observedFeatures = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const candidates = [];

    for (let bits = 0; bits < 64; bits++) {
      const hex = getHexagramByBits(bits);
      const p33 = decodeHexagram3Plus3(bits);
      const p321 = decodeHexagram3Plus2Plus1(bits);
      const nuclear = analyzeNuclearChain(bits);

      let matches = true;
      if (
        observedFeatures.yangCount !== undefined &&
        Math.round(hex.yangRatio * 6) !== observedFeatures.yangCount
      ) {
        matches = false;
      }
      if (
        observedFeatures.attractorClass !== undefined &&
        nuclear.attractorClass !== observedFeatures.attractorClass
      ) {
        matches = false;
      }
      if (
        observedFeatures.nuclear2Number !== undefined &&
        nuclear.nuclear2Number !== observedFeatures.nuclear2Number
      ) {
        matches = false;
      }
      if (
        observedFeatures.expressive3 !== undefined &&
        p33.expressive3 !== observedFeatures.expressive3
      ) {
        matches = false;
      }
      if (
        observedFeatures.receptive3 !== undefined &&
        p33.receptive3 !== observedFeatures.receptive3
      ) {
        matches = false;
      }
      if (
        observedFeatures.field2 !== undefined &&
        p321.field2 !== observedFeatures.field2
      ) {
        matches = false;
      }
      if (
        observedFeatures.field1 !== undefined &&
        p321.field1 !== observedFeatures.field1
      ) {
        matches = false;
      }
      if (
        observedFeatures.symmetry !== undefined &&
        Math.abs(hex.symmetry - observedFeatures.symmetry) > 0.05
      ) {
        matches = false;
      }

      if (matches) {
        candidates.push({
          bits,
          number: hex.number,
          unicode: hex.unicode,
          name: hex.name,
          nuclear2Number: nuclear.nuclear2Number,
          attractorClass: nuclear.attractorClass,
        });
      }
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      query: observedFeatures,
      candidateCount: candidates.length,
      ambiguous: candidates.length > 1,
      uniqueMatch: candidates.length === 1,
      noMatch: candidates.length === 0,
      candidates,
      note:
        candidates.length > 1
          ? `Many-to-one projection: ${candidates.length} distinct 6-bit addresses satisfy the observed features; ambiguity explicitly preserved.`
          : candidates.length === 1
          ? 'Uniquely resolved 6-bit address.'
          : 'No 6-bit address matches the given feature constraints.',
      durationMs: Number((t1 - t0).toFixed(4)),
    };
  }
}

/**
 * Native-Scale vs Flattened-Representation Benchmark (Section 22)
 * Compares honest native BigInt coordinate resolution over 64^6 (68.7B states)
 * against a reasonably implemented flattened array at depth 3 (64^3 = 262,144 states,
 * since a flat array of 68.7B objects cannot even fit in browser RAM!).
 */
export function runNativeScaleBenchmark(iterations = 2000) {
  // 1) Native O(depth) resolution across 64^6 = 68,719,476,736 states (ZERO full-space allocation!)
  const calc = new NativeSemanticCalculator({ depth: 6 });
  const tNat0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let checksumNative = 0;
  for (let i = 0; i < iterations; i++) {
    const level = i % 6;
    const bit = i % 6;
    const delta = calc.applyLocalBitDelta(level, bit);
    const decoded = decodeHierarchicalAddress(calc.encoded.rawBigInt, 6);
    checksumNative += decoded.coords[level] + delta.changedCount;
  }
  const tNat1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // 2) Reasonable flattened array representation at smaller depth 3 (64^3 = 262,144 states)
  const flatSpaceSize = 64 * 64 * 64; // 262,144
  const tFlatAlloc0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const flatTable = new Uint8Array(flatSpaceSize);
  for (let idx = 0; idx < flatSpaceSize; idx++) {
    flatTable[idx] = idx & 63;
  }
  const tFlatAlloc1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const tFlatSeek0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let checksumFlat = 0;
  for (let i = 0; i < iterations; i++) {
    const idx = (i * 131) % flatSpaceSize;
    flatTable[idx] = (flatTable[idx] ^ (1 << (i % 6))) & 63;
    checksumFlat += flatTable[idx];
  }
  const tFlatSeek1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    iterations,
    nativeDepth6: {
      spaceSize: '68,719,476,736 (64^6)',
      allocatedBytesEstimate: 64, // Single BigInt + 6-element decoded buffer
      totalMs: Number((tNat1 - tNat0).toFixed(3)),
      opsPerTransform: 1,
      resolvedElementsPerStep: 6,
      checksum: checksumNative,
    },
    flattenedDepth3Baseline: {
      spaceSize: '262,144 (64^3 — depth 6 flat array would require 68.7 GB minimum)',
      allocatedBytesEstimate: flatTable.byteLength,
      allocationMs: Number((tFlatAlloc1 - tFlatAlloc0).toFixed(3)),
      seekMs: Number((tFlatSeek1 - tFlatSeek0).toFixed(3)),
      totalMs: Number((tFlatAlloc1 - tFlatAlloc0 + (tFlatSeek1 - tFlatSeek0)).toFixed(3)),
      checksum: checksumFlat,
    },
  };
}
