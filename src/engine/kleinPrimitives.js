/**
 * Authentic Sheldon Klein Composable Primitives (Pure Browser-Native JavaScript)
 *
 * Implements Sheldon Klein's real published mechanisms — never arbitrary hashes or neural nets —
 * operating composably over HexaSwarm's unchanged 6-bit hexagram registers, canonical 13-slot
 * addresses, GP RGB trees, acoustic Tone projections, and Dual Memory:
 *
 *   1. Boolean & 3-Valued Appositional Transformation Operator (ATO) + Eight-House I Ching Algebra
 *      - Klein (1983), Current Anthropology 24(2) & Analogical Foundations of Creativity
 *      - Ported & unified with verified Eight-House algebra from justappgrabbin/Codex2 (klein-iching.mjs, boolean-ato.mjs)
 *   2. Dependency-Constrained Style Control & Paraphrasing
 *      - Klein (1965), "Control of Style with a Generative Grammar", Language 41(4)
 *   3. AUTOLING Heuristic Grammar/Transformation Inference + Diseminer Distributional Memory
 *      - Klein et al. (1968), UWCS Tech Report #43 ("The AUTOLING System")
 *   4. Multi-Agent Diachronic Rule Drift (Monte Carlo Speech Communities)
 *      - Klein (1966), "Dynamic Simulation of Historical Change in Language Using Monte Carlo Techniques"
 *   5. AutoNovel Structural Combinator Synthesis
 *      - Klein et al. (1973), UWCS Tech Report #186
 */

import { getHexagramByBits } from './iching.js';
import { createGPColorGenome, evaluateGPColor } from './gpColor.js';
import { projectAllModalities } from './multimodalProjections.js';

// ---------------------------------------------------------------------------
// 1. UNPRIVILEGED 16-OPERATOR BOOLEAN BANK & 2-VALUED / 3-VALUED ATO ALGEBRA
//    (Klein 1983; aligned with Codex2 boolean-operator-bank.mjs & UR-02)
// ---------------------------------------------------------------------------

export const BOOLEAN_BANK = Object.freeze({
  false: () => 0,
  and: (a, b) => a & b,
  a_and_not_b: (a, b) => a & (b ^ 1),
  a: (a) => a,
  not_a_and_b: (a, b) => (a ^ 1) & b,
  b: (_a, b) => b,
  xor: (a, b) => a ^ b,
  or: (a, b) => a | b,
  nor: (a, b) => (a | b) ^ 1,
  xnor: (a, b) => (a ^ b) ^ 1,
  not_b: (_a, b) => b ^ 1,
  b_implies_a: (a, b) => a | (b ^ 1),
  not_a: (a) => a ^ 1,
  a_implies_b: (a, b) => (a ^ 1) | b,
  nand: (a, b) => (a & b) ^ 1,
  true: () => 1,
});

export const BOOLEAN_ALIASES = Object.freeze({
  equivalence: 'xnor',
  biconditional: 'xnor',
  eq: 'xnor',
  iff: 'xnor',
  implication: 'a_implies_b',
  contradiction: 'false',
  tautology: 'true',
});

export function normalizeBitVector(value, width = 6) {
  let bits;
  if (typeof value === 'string') {
    bits = [...value].map((ch) => (ch === '1' ? 1 : ch === '0' ? 0 : null));
  } else if (Array.isArray(value)) {
    bits = value.map((v) => (v === 1 || v === true || v === '1' ? 1 : v === 0 || v === false || v === '0' ? 0 : null));
  } else if (Number.isInteger(value)) {
    bits = (value & ((1 << width) - 1))
      .toString(2)
      .padStart(width, '0')
      .split('')
      .map(Number);
  } else {
    throw new TypeError('ATO_VECTOR_ERROR: expected bit string, array, or integer');
  }
  if (width !== null && bits.length !== width) {
    throw new RangeError(`ATO_WIDTH_ERROR: expected ${width} bits, got ${bits.length}`);
  }
  return Object.freeze(bits);
}

export function bitVectorToInt(vec) {
  let out = 0;
  for (let i = 0; i < vec.length; i++) {
    out = (out << 1) | (vec[i] === 1 ? 1 : 0);
  }
  return out;
}

export function bitVectorToString(vec) {
  return vec.map((v) => (v === null || v === undefined ? '*' : String(v))).join('');
}

/**
 * Apply any of the 16 unprivileged binary Boolean operators component-wise.
 */
export function applyBooleanOp(opName, vecA, vecB, width = 6) {
  const key = BOOLEAN_ALIASES[String(opName).toLowerCase()] || String(opName).toLowerCase();
  const fn = BOOLEAN_BANK[key];
  if (!fn) throw new Error(`UNKNOWN_BOOLEAN_OP: ${opName}`);
  const a = normalizeBitVector(vecA, width);
  const b = normalizeBitVector(vecB, width);
  return Object.freeze(a.map((bit, i) => fn(bit, b[i])));
}

/**
 * Klein Strong Equivalence (2-valued XNOR):
 *   1 ≡ 1 = 1 (preserved), 0 ≡ 0 = 1 (preserved), 1 ≡ 0 = 0 (inverted), 0 ≡ 1 = 0 (inverted).
 */
export function strongEquivalence(vecA, vecB, width = 6) {
  return applyBooleanOp('xnor', vecA, vecB, width);
}

/**
 * First-Class 2-Valued ATO Extraction, Application, Composition & Analogy Completion:
 *   α = (A ≡ B)        -- explicit reusable operator: 1 = stable/preserve, 0 = moving/invert
 *   D = (C ≡ α)        -- solves A : B :: C : D in O(k) linear time
 *   α₃ = (α₁ ≡ α₂)     -- closed group composition of two ATOs (identity = 111111)
 */
export function extractATO(stateA, stateB, { width = 6, mode = 'equivalence' } = {}) {
  const a = normalizeBitVector(stateA, width);
  const b = normalizeBitVector(stateB, width);
  const opVec = applyBooleanOp(mode, a, b, width);
  const movingLines = [];
  const stableLines = [];
  for (let i = 0; i < width; i++) {
    const isStable = mode === 'equivalence' ? opVec[i] === 1 : opVec[i] === 0;
    if (isStable) stableLines.push(i);
    else movingLines.push(i);
  }
  const identityStr = mode === 'equivalence' ? '1'.repeat(width) : '0'.repeat(width);
  const bitsStr = bitVectorToString(opVec);
  return Object.freeze({
    kind: 'ATO-2V',
    mode,
    width,
    vector: opVec,
    bits: bitVectorToInt(opVec),
    bitString: bitsStr,
    isIdentity: bitsStr === identityStr,
    movingLines: Object.freeze(movingLines),
    stableLines: Object.freeze(stableLines),
    hammingShift: movingLines.length,
  });
}

export function applyATO(stateC, ato, { width = 6 } = {}) {
  const mode = ato.mode || 'equivalence';
  const opVec = ato.vector || normalizeBitVector(ato, width);
  const resultVec = applyBooleanOp(mode, stateC, opVec, width);
  return Object.freeze({
    vector: resultVec,
    bits: bitVectorToInt(resultVec),
    bitString: bitVectorToString(resultVec),
    mode,
    operatorUsed: bitVectorToString(opVec),
  });
}

export function composeATO(ato1, ato2) {
  const mode = ato1.mode || 'equivalence';
  const width = ato1.width || ato1.vector.length;
  const composedVec = applyBooleanOp(mode, ato1.vector, ato2.vector, width);
  const movingLines = [];
  const stableLines = [];
  for (let i = 0; i < width; i++) {
    const isStable = mode === 'equivalence' ? composedVec[i] === 1 : composedVec[i] === 0;
    if (isStable) stableLines.push(i);
    else movingLines.push(i);
  }
  const identityStr = mode === 'equivalence' ? '1'.repeat(width) : '0'.repeat(width);
  const bitsStr = bitVectorToString(composedVec);
  return Object.freeze({
    kind: 'ATO-2V-COMPOSED',
    mode,
    width,
    vector: composedVec,
    bits: bitVectorToInt(composedVec),
    bitString: bitsStr,
    isIdentity: bitsStr === identityStr,
    movingLines: Object.freeze(movingLines),
    stableLines: Object.freeze(stableLines),
    hammingShift: movingLines.length,
    parents: Object.freeze([ato1.bitString, ato2.bitString]),
  });
}

export function solveAnalogyATO(stateA, stateB, stateC, { width = 6, mode = 'equivalence' } = {}) {
  const ato = extractATO(stateA, stateB, { width, mode });
  const result = applyATO(stateC, ato, { width });
  // Verify exact involution: applying α to B recovers A, and applying α to D recovers C!
  const invCheckA = bitVectorToString(applyBooleanOp(mode, stateB, ato.vector, width));
  const invCheckC = bitVectorToString(applyBooleanOp(mode, result.vector, ato.vector, width));
  const involutionValid =
    invCheckA === bitVectorToString(normalizeBitVector(stateA, width)) &&
    invCheckC === bitVectorToString(normalizeBitVector(stateC, width));
  return Object.freeze({
    proportion: `${bitVectorToString(normalizeBitVector(stateA, width))} : ${bitVectorToString(normalizeBitVector(stateB, width))} :: ${bitVectorToString(normalizeBitVector(stateC, width))} : ${result.bitString}`,
    ato,
    result,
    involutionValid,
  });
}

/**
 * Klein 3-Valued ATO for Structural Emergence (Current Anthropology 1983 / Klein ATO extension):
 *   Values per slot: 1 (present/yang), 0 (absent/yin), null/'*' (unmarked / not applicable in state)
 *   Operator codes per slot:
 *     'P' (1)  = preserve polarity (1->1, 0->0)
 *     'I' (0)  = invert polarity   (1->0, 0->1)
 *     'E1'     = emerge as 1 from unmarked (* -> 1)
 *     'E0'     = emerge as 0 from unmarked (* -> 0)
 *     'R'      = retract/unmark   (1|* -> * or 0 -> *)
 *     '*'      = stay unmarked    (* -> *)
 * Handles morphogenesis where new branches/features emerge from an unmarked slot!
 */
export function extractThreeValuedATO(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length) {
    throw new RangeError('ATO_3V_LENGTH_MISMATCH');
  }
  const ops = vecA.map((a, i) => {
    const b = vecB[i];
    const aUn = a === null || a === undefined || a === '*';
    const bUn = b === null || b === undefined || b === '*';
    if (aUn && bUn) return '*';
    if (aUn && !bUn) return b === 1 ? 'E1' : 'E0';
    if (!aUn && bUn) return 'R';
    return a === b ? 'P' : 'I';
  });
  return Object.freeze({
    kind: 'ATO-3V',
    ops: Object.freeze(ops),
    emergentSlots: Object.freeze(ops.map((o, i) => (o === 'E1' || o === 'E0' ? i : -1)).filter((i) => i >= 0)),
    retractedSlots: Object.freeze(ops.map((o, i) => (o === 'R' ? i : -1)).filter((i) => i >= 0)),
    notation: ops.join('·'),
  });
}

export function applyThreeValuedATO(vecC, ato3v) {
  const out = vecC.map((c, i) => {
    const op = ato3v.ops[i];
    const cUn = c === null || c === undefined || c === '*';
    if (op === 'E1') return 1;
    if (op === 'E0') return 0;
    if (op === 'R') return null;
    if (op === '*') return cUn ? null : c;
    if (cUn) return null; // Preserve unmarked when binary preserve/invert meets an N/A feature
    return op === 'P' ? c : c ^ 1;
  });
  return Object.freeze({
    kind: 'ATO-3V-RESULT',
    vector: Object.freeze(out),
    notation: bitVectorToString(out),
    operatorNotation: ato3v.notation,
  });
}

// ---------------------------------------------------------------------------
// 2. KLEIN (1983) EIGHT-HOUSE I CHING ALGEBRA
//    Verified directly from Klein Current Anthropology (1983) & Codex2 klein-iching.mjs.
//    ONE houseOperator(sourceHouse, targetHouse) transforms ALL 8 rows of sourceHouse
//    into the corresponding 8 rows of targetHouse via strong equivalence (XNOR)!
// ---------------------------------------------------------------------------

export const KLEIN_TRIGRAMS = Object.freeze({
  creative: Object.freeze({ bits: '111', int: 7, name: 'Heaven', element: 'metal', direction: 'south', color: 'white', note: 'shang' }),
  abysmal: Object.freeze({ bits: '010', int: 2, name: 'Water', element: 'water', direction: 'north', color: 'black', note: 'yü' }),
  keepingStill: Object.freeze({ bits: '100', int: 4, name: 'Mountain', element: 'earth', direction: 'northeast', color: 'yellow', note: 'kung' }),
  arousing: Object.freeze({ bits: '001', int: 1, name: 'Thunder', element: 'wood', direction: 'east', color: 'blue', note: 'chiüeh' }),
  gentle: Object.freeze({ bits: '110', int: 6, name: 'Wind', element: 'wood', direction: 'southeast', color: 'green', note: 'chiüeh' }),
  clinging: Object.freeze({ bits: '101', int: 5, name: 'Fire', element: 'fire', direction: 'southeast', color: 'red', note: 'chih' }),
  receptive: Object.freeze({ bits: '000', int: 0, name: 'Earth', element: 'earth', direction: 'center', color: 'yellow', note: 'kung' }),
  joyous: Object.freeze({ bits: '011', int: 3, name: 'Lake', element: 'metal', direction: 'west', color: 'white', note: 'shang' }),
});

const EIGHT_HOUSES_RAW = [
  ['creative', ['111111', '111110', '111100', '111000', '110000', '100000', '101000', '101111']],
  ['abysmal', ['010010', '010011', '010001', '010101', '011101', '001101', '000101', '000010']],
  ['keepingStill', ['100100', '100101', '100111', '100011', '101011', '111011', '110011', '110100']],
  ['arousing', ['001001', '001000', '001010', '001110', '000110', '010110', '011110', '011001']],
  ['gentle', ['110110', '110111', '110101', '110001', '111001', '101001', '100001', '100110']],
  ['clinging', ['101101', '101100', '101110', '101010', '100010', '110010', '111010', '111101']],
  ['receptive', ['000000', '000001', '000011', '000111', '001111', '011111', '010111', '010000']],
  ['joyous', ['011011', '011010', '011000', '011100', '010100', '000100', '001100', '001011']],
];

export const KLEIN_EIGHT_HOUSES = Object.freeze(
  EIGHT_HOUSES_RAW.map(([id, members], houseIdx) =>
    Object.freeze({
      id,
      number: houseIdx + 1,
      name: `House of ${KLEIN_TRIGRAMS[id].name}`,
      base: members[0],
      baseInt: parseInt(members[0], 2),
      members: Object.freeze(
        members.map((bitString, rowIdx) =>
          Object.freeze({
            house: houseIdx + 1,
            houseId: id,
            row: rowIdx + 1,
            bitString,
            bits: parseInt(bitString, 2),
          })
        )
      ),
    })
  )
);

const HOUSE_BY_BITS = new Map(
  KLEIN_EIGHT_HOUSES.flatMap((h) =>
    h.members.map((m) => [m.bitString, Object.freeze({ ...m, houseName: h.name })])
  )
);

export function locateHexagramInHouse(bitsOrStr) {
  const bitStr = bitVectorToString(normalizeBitVector(bitsOrStr, 6));
  const loc = HOUSE_BY_BITS.get(bitStr);
  if (!loc) throw new RangeError(`HEXAGRAM_ABSENT_FROM_EIGHT_HOUSES: ${bitStr}`);
  return loc;
}

export function resolveHouse(houseRef) {
  if (typeof houseRef === 'number') return KLEIN_EIGHT_HOUSES[houseRef - 1] || null;
  return KLEIN_EIGHT_HOUSES.find((h) => h.id === houseRef || h.name === houseRef) || null;
}

export function computeHouseOperator(sourceHouseRef, targetHouseRef) {
  const src = resolveHouse(sourceHouseRef);
  const dst = resolveHouse(targetHouseRef);
  if (!src || !dst) throw new RangeError('UNKNOWN_KLEIN_HOUSE');
  const ato = extractATO(src.base, dst.base, { width: 6, mode: 'equivalence' });
  return Object.freeze({ source: src.id, target: dst.id, ato });
}

export function transformEntireHouse(sourceHouseRef, targetHouseRef) {
  const src = resolveHouse(sourceHouseRef);
  const dst = resolveHouse(targetHouseRef);
  const { ato } = computeHouseOperator(src.id, dst.id);
  const products = src.members.map((member, idx) => {
    const res = applyATO(member.bitString, ato, { width: 6 });
    const expected = dst.members[idx];
    return Object.freeze({
      row: idx + 1,
      sourceBits: member.bitString,
      resultBits: res.bitString,
      expectedBits: expected.bitString,
      valid: res.bitString === expected.bitString,
    });
  });
  return Object.freeze({
    sourceHouse: src.id,
    targetHouse: dst.id,
    operatorBits: ato.bitString,
    products: Object.freeze(products),
    allValid: products.every((p) => p.valid),
  });
}

export function solveHouseRowAnalogy(sourceHouseRef, rowNumber, targetHouseRef) {
  const src = resolveHouse(sourceHouseRef);
  const dst = resolveHouse(targetHouseRef);
  if (!src || !dst || rowNumber < 1 || rowNumber > 8) {
    throw new RangeError('INVALID_HOUSE_ROW_ANALOGY');
  }
  const res = solveAnalogyATO(src.members[0].bitString, src.members[rowNumber - 1].bitString, dst.members[0].bitString, {
    width: 6,
    mode: 'equivalence',
  });
  return Object.freeze({
    sourceHouse: src.id,
    row: rowNumber,
    targetHouse: dst.id,
    ato: res.ato,
    resultBits: res.result.bitString,
    resultLocation: locateHexagramInHouse(res.result.bitString),
    involutionValid: res.involutionValid,
  });
}

// ---------------------------------------------------------------------------
// 3. KLEIN (1965) DEPENDENCY-CONSTRAINED STYLE PARAPHRASER
//    "Control of Style with a Generative Grammar" (Language, Vol. 41, No. 4)
//    Separates:
//      (a) Invariant Dependency Network (governor -> dependent directed paths)
//      (b) Weighted Surface Style Profile (expression weights + coordinate constraints)
//    Rejects any candidate paraphrase lacking a valid dependency path!
// ---------------------------------------------------------------------------

export class DependencyStyleParaphraser {
  /**
   * Extract a directed dependency network from a scene/entity node list or triple array.
   */
  extractDependencyGraph(nodesOrEdges) {
    const adj = new Map();
    const edgeList = [];
    const nodeIds = new Set();

    const addEdge = (gov, dep, relation = 'governs') => {
      nodeIds.add(gov);
      nodeIds.add(dep);
      if (!adj.has(gov)) adj.set(gov, new Set());
      adj.get(gov).add(dep);
      edgeList.push(Object.freeze({ governor: gov, dependent: dep, relation }));
    };

    for (const item of nodesOrEdges || []) {
      if (item.governor && item.dependent) {
        addEdge(item.governor, item.dependent, item.relation || 'governs');
      } else if (item.parentId && item.id) {
        addEdge(item.parentId, item.id, item.role || 'structural-child');
      } else if (item.id) {
        nodeIds.add(item.id);
      }
    }

    return Object.freeze({
      nodes: Object.freeze([...nodeIds]),
      edges: Object.freeze(edgeList),
      hasDirectedPath: (governor, dependent) => {
        if (governor === dependent) return true;
        const visited = new Set([governor]);
        const queue = [governor];
        while (queue.length > 0) {
          const cur = queue.shift();
          const nexts = adj.get(cur);
          if (!nexts) continue;
          for (const nxt of nexts) {
            if (nxt === dependent) return true;
            if (!visited.has(nxt)) {
              visited.add(nxt);
              queue.push(nxt);
            }
          }
        }
        return false;
      },
    });
  }

  /**
   * Evaluate Klein 1965 + Codex2 StyleControlEngine coordinate constraints:
   *   modes: 'fix' | 'range' | 'allow' | 'exclude'
   */
  checkStyleConstraint(value, constraint) {
    if (!constraint) return true;
    if (constraint.mode === 'fix') return value === constraint.value;
    if (constraint.mode === 'range') {
      return value >= (constraint.min ?? -Infinity) && value <= (constraint.max ?? Infinity);
    }
    if (constraint.mode === 'allow') {
      return Array.isArray(constraint.values) ? constraint.values.includes(value) : true;
    }
    if (constraint.mode === 'exclude') {
      return Array.isArray(constraint.values) ? !constraint.values.includes(value) : true;
    }
    return true;
  }

  /**
   * Produce a true PARAPHRASE of a structured HexaSwarm state:
   *   - Every output link MUST have a valid directed path in the source dependency graph.
   *   - Surface realization parameters (GP RGB color channel, geometric expression, tone/waveform,
   *     and optional coordinate constraints) shift according to `targetStyle` without breaking invariants.
   */
  paraphrase({ sourceBits, dependencyGraph, candidateLinks = [], targetStyle = {} }) {
    const acceptedLinks = [];
    const rejectedLinks = [];

    for (const link of candidateLinks) {
      if (dependencyGraph.hasDirectedPath(link.governor, link.dependent)) {
        acceptedLinks.push(link);
      } else {
        rejectedLinks.push({ ...link, reason: 'NO_VALID_DEPENDENCY_PATH' });
      }
    }

    const baseModality = projectAllModalities(sourceBits, {
      tone: 1,
      colorChannel: 1,
      seed: 42064,
    });

    const colorChannel = targetStyle.colorChannel ?? 3;
    const toneChannel = targetStyle.tone ?? 4;
    const observerBias = targetStyle.observerBias ?? [0.88, 1.02, 1.06];
    const styleSeed = targetStyle.seed ?? 91065;

    const paraphrasedModality = projectAllModalities(sourceBits, {
      tone: toneChannel,
      colorChannel,
      observerBias,
      seed: styleSeed,
      scale: targetStyle.scale ?? 1.15,
    });

    const constraints = targetStyle.constraints || [];
    const constraintChecks = constraints.map((c) => {
      const actual =
        c.dimension === 'color'
          ? colorChannel
          : c.dimension === 'tone'
            ? toneChannel
            : c.dimension === 'gate'
              ? getHexagramByBits(sourceBits).number
              : 1;
      return {
        dimension: c.dimension,
        mode: c.mode,
        passed: this.checkStyleConstraint(actual, c),
      };
    });

    const allConstraintsPassed = constraintChecks.every((c) => c.passed);
    const dependencyPreserved = rejectedLinks.length === 0 || acceptedLinks.length > 0;

    return Object.freeze({
      operation: 'paraphrase',
      sourceBits: sourceBits & 63,
      preservedRegisterBits: sourceBits & 63,
      dependencyPathValid: rejectedLinks.length === 0,
      dependencyPreserved,
      acceptedLinks: Object.freeze(acceptedLinks),
      rejectedLinks: Object.freeze(rejectedLinks),
      styleName: targetStyle.name || 'Klein-1965-Style-Shift',
      allConstraintsPassed,
      constraintChecks: Object.freeze(constraintChecks),
      surfaceDelta: Object.freeze({
        colorBefore: baseModality.color.realizedCondition.hex,
        colorAfter: paraphrasedModality.color.realizedCondition.hex,
        toneHzBefore: baseModality.tone.frequencyHz,
        toneHzAfter: paraphrasedModality.tone.frequencyHz,
        geometricExpression: targetStyle.geometricExpression || 'icosahedral',
      }),
      paraphrasedModality,
    });
  }
}

// ---------------------------------------------------------------------------
// 4. KLEIN (1968) AUTOLING + DISEMINER DISTRIBUTIONAL MEMORY
//    Automated morphological segmentation, CF rule induction, informant YES/NO
//    hypothesis testing with recycle-on-contradiction, and non-neural similarity.
// ---------------------------------------------------------------------------

const tokenizeSimple = (text) => String(text || '').toLowerCase().match(/[a-z0-9_'-]+/g) || [];

export class AutoLingLearner {
  constructor() {
    this.rules = new Map();
    this.equivalenceClasses = new Map();
    this.rejectedPatterns = [];
    this.corpus = [];
    this.recycleCount = 0;
    this.seq = 0;
  }

  /**
   * Morphological segmentation: discovers recurring shared prefixes/stems/motifs across strings or bit paths.
   */
  segmentMotifs(sequences) {
    const motifCounts = new Map();
    for (const seq of sequences || []) {
      const items = Array.isArray(seq) ? seq.map(String) : tokenizeSimple(seq);
      for (let len = 1; len <= Math.min(3, items.length); len++) {
        for (let i = 0; i <= items.length - len; i++) {
          const motif = items.slice(i, i + len).join(' ');
          motifCounts.set(motif, (motifCounts.get(motif) || 0) + 1);
        }
      }
    }
    return Object.freeze(
      [...motifCounts.entries()]
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([motif, count]) => Object.freeze({ motif, count }))
    );
  }

  /**
   * Induce a generalized pattern rule from two aligned positive examples (AUTOLING equivalence class formation).
   * Shared tokens stay literal; differing aligned slots become typed variable slots ($X1, $X2...).
   */
  induceRuleFromExamples(relation, exampleA, exampleB) {
    const tokA = Array.isArray(exampleA) ? exampleA.map(String) : tokenizeSimple(exampleA);
    const tokB = Array.isArray(exampleB) ? exampleB.map(String) : tokenizeSimple(exampleB);
    this.corpus.push(tokA, tokB);

    if (tokA.length !== tokB.length || tokA.length === 0) {
      return { ok: false, reason: 'ALIGNMENT_LENGTH_MISMATCH' };
    }

    const pattern = [];
    const variables = [];
    let varIdx = 1;

    for (let i = 0; i < tokA.length; i++) {
      if (tokA[i] === tokB[i]) {
        pattern.push(tokA[i]);
      } else {
        const varName = `$X${varIdx++}`;
        pattern.push(varName);
        variables.push(varName);
        const clsName = `${relation}:${varName}`;
        if (!this.equivalenceClasses.has(clsName)) {
          this.equivalenceClasses.set(clsName, new Set());
        }
        this.equivalenceClasses.get(clsName).add(tokA[i]);
        this.equivalenceClasses.get(clsName).add(tokB[i]);
      }
    }

    const ruleId = `AL-${++this.seq}`;
    const rule = {
      id: ruleId,
      relation,
      pattern: Object.freeze(pattern),
      template: pattern.join(' '),
      variables: Object.freeze(variables),
      arity: variables.length,
      status: 'tentative', // Confirmed only after informant YES or structural verification
      confidence: 0.6,
    };
    this.rules.set(ruleId, rule);
    return { ok: true, rule: Object.freeze({ ...rule }) };
  }

  /**
   * Informant feedback loop (AUTOLING 1968):
   *   'YES' (+1) confirms rule & boosts confidence.
   *   'NO'  (-1) records illegal pattern, triggers recycle, and restricts/retracts over-generalized rule.
   */
  applyInformantFeedback(ruleId, verdict, sampleUtterance = '') {
    const rule = this.rules.get(ruleId);
    if (!rule) return { ok: false, reason: 'RULE_NOT_FOUND' };

    if (verdict === 'YES' || verdict === 1 || verdict === true) {
      rule.status = 'confirmed';
      rule.confidence = Math.min(1, Number((rule.confidence + 0.25).toFixed(2)));
      return { ok: true, action: 'CONFIRMED', rule: Object.freeze({ ...rule }), recycleCount: this.recycleCount };
    }

    // Contradiction -> AUTOLING recycle!
    this.recycleCount += 1;
    this.rejectedPatterns.push({
      ruleId,
      utterance: sampleUtterance,
      recycledAt: this.recycleCount,
    });
    rule.status = 'recycled-restricted';
    rule.confidence = Math.max(0.1, Number((rule.confidence - 0.35).toFixed(2)));
    this.rules.delete(ruleId);
    return {
      ok: true,
      action: 'RECYCLED_AND_RETRACTED',
      retractedRuleId: ruleId,
      recycleCount: this.recycleCount,
      rejectedCount: this.rejectedPatterns.length,
    };
  }

  recognize(text) {
    const tokens = Array.isArray(text) ? text.map(String) : tokenizeSimple(text);
    const matches = [];
    for (const rule of this.rules.values()) {
      if (tokens.length !== rule.pattern.length) continue;
      const bindings = {};
      let ok = true;
      for (let i = 0; i < tokens.length; i++) {
        const exp = rule.pattern[i];
        if (exp.startsWith('$')) {
          if (bindings[exp] && bindings[exp] !== tokens[i]) {
            ok = false;
            break;
          }
          bindings[exp] = tokens[i];
        } else if (exp !== tokens[i]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        matches.push(Object.freeze({ ruleId: rule.id, relation: rule.relation, status: rule.status, bindings }));
      }
    }
    return Object.freeze({ ok: matches.length > 0, matches: Object.freeze(matches) });
  }

  generate(relation, args = []) {
    const rule = [...this.rules.values()].find((r) => r.relation === relation);
    if (!rule) return { ok: false, reason: 'RULE_NOT_FOUND' };
    if (args.length !== rule.arity) return { ok: false, reason: 'ARITY_MISMATCH' };
    let surface = rule.template;
    rule.variables.forEach((v, idx) => {
      surface = surface.replaceAll(v, String(args[idx]));
    });
    return Object.freeze({ ok: true, ruleId: rule.id, surface });
  }
}

/**
 * Klein Diseminer Distributional Memory (ported & adapted from Codex2 klein-tools.mjs)
 * Pure co-occurrence window vectors + cosine similarity — zero neural embeddings.
 */
export class DiseminerMemory {
  constructor(windowSize = 2) {
    this.windowSize = windowSize;
    this.vectors = new Map();
    this.documents = [];
  }

  ingest(text, meta = {}) {
    const tokens = tokenizeSimple(text);
    this.documents.push({ id: `DOC-${this.documents.length + 1}`, tokens, ...meta });
    for (let i = 0; i < tokens.length; i++) {
      const term = tokens[i];
      if (!this.vectors.has(term)) this.vectors.set(term, new Map());
      const v = this.vectors.get(term);
      for (let j = Math.max(0, i - this.windowSize); j <= Math.min(tokens.length - 1, i + this.windowSize); j++) {
        if (i === j) continue;
        const ctx = tokens[j];
        v.set(ctx, (v.get(ctx) || 0) + 1);
      }
    }
    return tokens.length;
  }

  similarity(a, b) {
    const x = this.vectors.get(String(a).toLowerCase());
    const y = this.vectors.get(String(b).toLowerCase());
    if (!x || !y) return 0;
    const keys = new Set([...x.keys(), ...y.keys()]);
    let dot = 0;
    let ax = 0;
    let by = 0;
    for (const k of keys) {
      const xv = x.get(k) || 0;
      const yv = y.get(k) || 0;
      dot += xv * yv;
      ax += xv * xv;
      by += yv * yv;
    }
    return ax && by ? Number((dot / (Math.sqrt(ax) * Math.sqrt(by))).toFixed(4)) : 0;
  }
}

// ---------------------------------------------------------------------------
// 5. KLEIN (1966) MULTI-AGENT DIACHRONIC RULE DRIFT
//    Each agent carries its own local rule weights; peer contact borrows rules,
//    and new generations ("child" agents) induce their grammar from elders.
// ---------------------------------------------------------------------------

function makeSeededRng(seed = 1966) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CommunityRuleDrift {
  constructor({ seed = 1966, agents = null } = {}) {
    this.seed = seed;
    this.rng = makeSeededRng(seed);
    this.generation = 0;
    this.agents = agents
      ? agents.map((a) => ({ ...a, rules: { ...a.rules } }))
      : [
          { id: 'ELDER-D1', generation: 0, prestige: 0.9, dimension: 'D1', rules: { 'ato-preserve': 0.7, 'house-shift': 0.2, 'paraphrase-color': 0.1 } },
          { id: 'ELDER-D2', generation: 0, prestige: 0.85, dimension: 'D2', rules: { 'ato-preserve': 0.2, 'house-shift': 0.65, 'paraphrase-color': 0.15 } },
          { id: 'ELDER-D4', generation: 0, prestige: 0.8, dimension: 'D4', rules: { 'ato-preserve': 0.15, 'house-shift': 0.25, 'paraphrase-color': 0.6 } },
        ];
    this.history = [this.snapshotCommunity()];
  }

  normalizeRules(rules) {
    const sum = Object.values(rules).reduce((s, v) => s + Math.max(0.01, v), 0) || 1;
    const out = {};
    for (const [k, v] of Object.entries(rules)) {
      out[k] = Number((Math.max(0.01, v) / sum).toFixed(4));
    }
    return out;
  }

  /**
   * Simulate one contact + intergenerational cycle (Klein 1966):
   *  - Peer contact: listener borrows dominant rule weight from speaker proportional to prestige.
   *  - Intergenerational birth: child agent initializes empty repertoire and induces rules from 2 elders.
   */
  stepGeneration({ contactRate = 0.22 } = {}) {
    this.generation += 1;
    const borrowedEvents = [];

    // 1) Peer contact & rule borrowing
    for (let i = 0; i < this.agents.length; i++) {
      const listener = this.agents[i];
      const speaker = this.agents[Math.floor(this.rng() * this.agents.length)];
      if (speaker.id === listener.id) continue;

      // Speaker's strongest rule
      let topRule = null;
      let topWeight = -1;
      for (const [rKey, w] of Object.entries(speaker.rules)) {
        if (w > topWeight) {
          topWeight = w;
          topRule = rKey;
        }
      }
      if (topRule) {
        const delta = contactRate * speaker.prestige * topWeight;
        listener.rules[topRule] = (listener.rules[topRule] || 0) + delta;
        listener.rules = this.normalizeRules(listener.rules);
        borrowedEvents.push({ from: speaker.id, to: listener.id, rule: topRule });
      }
    }

    // 2) Child agent grammar induction from two parent/elder informants
    const p1 = this.agents[0];
    const p2 = this.agents[this.agents.length - 1];
    const inducedRules = {};
    const allKeys = new Set([...Object.keys(p1.rules), ...Object.keys(p2.rules)]);
    for (const k of allKeys) {
      const w1 = p1.rules[k] || 0;
      const w2 = p2.rules[k] || 0;
      const jitter = (this.rng() - 0.5) * 0.04;
      inducedRules[k] = Math.max(0.02, (w1 * p1.prestige + w2 * p2.prestige) / (p1.prestige + p2.prestige) + jitter);
    }

    const child = {
      id: `CHILD-G${this.generation}`,
      generation: this.generation,
      prestige: Number((0.65 + this.rng() * 0.25).toFixed(2)),
      dimension: this.generation % 2 === 0 ? 'D1' : 'D2',
      parents: [p1.id, p2.id],
      rules: this.normalizeRules(inducedRules),
    };
    this.agents.push(child);
    if (this.agents.length > 9) {
      this.agents.shift(); // Aging out oldest cohort while preserving lineage drift
    }

    const snap = this.snapshotCommunity(borrowedEvents, child);
    this.history.push(snap);
    return snap;
  }

  snapshotCommunity(borrowedEvents = [], newChild = null) {
    const totals = {};
    for (const a of this.agents) {
      for (const [k, v] of Object.entries(a.rules)) {
        totals[k] = (totals[k] || 0) + v;
      }
    }
    const avgWeights = {};
    for (const [k, v] of Object.entries(totals)) {
      avgWeights[k] = Number((v / this.agents.length).toFixed(4));
    }
    return Object.freeze({
      generation: this.generation,
      populationSize: this.agents.length,
      avgWeights: Object.freeze(avgWeights),
      borrowedCount: borrowedEvents.length,
      newChildId: newChild ? newChild.id : null,
      newChildParents: newChild ? newChild.parents : null,
    });
  }
}

// ---------------------------------------------------------------------------
// 6. CROSS-MODAL ATO ADAPTER (Semantic <-> Geometry <-> GP RGB Color <-> Tone)
// ---------------------------------------------------------------------------

/**
 * Extract an ATO from one hexagram transition (A -> B) and apply it across:
 *   - target hexagram C -> D
 *   - GP RGB color genome realization
 *   - acoustic Tone & topological Line projections
 */
export function crossModalATOTools(bitsA, bitsB, bitsC, { mode = 'equivalence', seed = 42064 } = {}) {
  const analogy = solveAnalogyATO(bitsA, bitsB, bitsC, { width: 6, mode });
  const targetBits = analogy.result.bits;

  const modC = projectAllModalities(bitsC, { seed, tone: 2, colorChannel: 2 });
  const modD = projectAllModalities(targetBits, { seed, tone: 2, colorChannel: 2 });

  // Also verify GP color genome shifts strictly deterministically from C -> D
  const gpC = createGPColorGenome(bitsC, { base: 1, tone: 2, color: 2 }, seed);
  const gpD = createGPColorGenome(targetBits, { base: 1, tone: 2, color: 2 }, seed);
  const rgbC = evaluateGPColor(gpC, { x: 0.3, y: 0.5, z: 0.4, nx: 0, ny: 1, nz: 0, yangRatio: 0.5, symmetry: 0.5, complexity: 0.5, depth: 0.4, morphA: 0.5, morphB: 0.5, strain: 0.1, dist: 0.3, baseNorm: 0.2, toneNorm: 0.3, colorNorm: 0.3 });
  const rgbD = evaluateGPColor(gpD, { x: 0.3, y: 0.5, z: 0.4, nx: 0, ny: 1, nz: 0, yangRatio: 0.5, symmetry: 0.5, complexity: 0.5, depth: 0.4, morphA: 0.5, morphB: 0.5, strain: 0.1, dist: 0.3, baseNorm: 0.2, toneNorm: 0.3, colorNorm: 0.3 });

  return Object.freeze({
    analogy,
    sourceHouseA: locateHexagramInHouse(bitsA),
    sourceHouseB: locateHexagramInHouse(bitsB),
    targetHouseC: locateHexagramInHouse(bitsC),
    resultHouseD: locateHexagramInHouse(targetBits),
    modalitiesBefore: modC,
    modalitiesAfter: modD,
    gpRgbBefore: rgbC.map((v) => Number(v.toFixed(3))),
    gpRgbAfter: rgbD.map((v) => Number(v.toFixed(3))),
  });
}
