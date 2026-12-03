/**
 * Synthia Donor Pure-JS Primitives & Non-Neural Learning Engine (Isomorphic: Browser + Node)
 *
 * Authentic Pure-JS mechanics ported from:
 *   - donors/synthia-lean-v64 (qlearn.js, fpgrowth.js, reading.js, kernel/klein4.js,
 *     kernel/ternary.js, kernel/loshu.js, kernel/cluster321.js, kernel/contact1965.js,
 *     beings/allostasis.mjs, beings/sleep.mjs, beings/dunbar.mjs, beings/tom.mjs)
 *   - donors/synthia-r65.2-primitive (bhantugh_ops.js, encoding.js, vendor/boolean-ato.js)
 *
 * Zero external dependencies, zero neural weights, zero eval/Function execution.
 * Research-only NVIDIA GameGAN from synthia-research-v64 is intentionally excluded.
 */

// ---------------------------------------------------------------------------
// 1. Deterministic PRNG (Mulberry32)
// ---------------------------------------------------------------------------
function makeMulberry(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 2. NAND-Universal Boolean ATO & Emergent Fold (synthia/kernel/klein4.js)
// ---------------------------------------------------------------------------
export const nand1 = (a, b) => (a & b ? 0 : 1);

export const xorFromNand1 = (a, b) => {
  const n = nand1(a, b);
  return nand1(nand1(a, n), nand1(b, n));
};

export const xnorFromNand1 = (a, b) => {
  const x = xorFromNand1(a, b);
  return nand1(x, x);
};

export function toBitArray(n, width = 6) {
  return Array.from({ length: width }, (_, i) => (n >> (width - 1 - i)) & 1);
}

export function fromBitArray(arr) {
  return arr.reduce((acc, b) => (acc << 1) | (b ? 1 : 0), 0);
}

export function xorFromNand(a, b) {
  return a.map((bit, i) => xorFromNand1(bit, b[i]));
}

export function xnorFromNand(a, b) {
  return a.map((bit, i) => xnorFromNand1(bit, b[i]));
}

/** Klein emergent fold: folds any number of bit-vectors through XNOR/XOR (emergent, not averaged). */
export function atoFold(vectors, op = 'xnor') {
  if (!Array.isArray(vectors) || vectors.length === 0) return [0, 0, 0, 0, 0, 0];
  const fn = op === 'xor' ? xorFromNand : xnorFromNand;
  return vectors.reduce((acc, v) => fn(acc, v));
}

// ---------------------------------------------------------------------------
// 3. Lo Shu Topology & 3-2-1 Hexagram Particle Clustering (loshu.js + cluster321.js)
// ---------------------------------------------------------------------------
export const LO_SHU_SQUARE = Object.freeze([
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
]);

export const HARMONY_PAIRS = Object.freeze([
  [1, 4],
  [2, 5],
  [3, 6],
]);

export const FORMER_HEAVEN_DUALITIES = Object.freeze([
  { axis: 'vertical', pair: ['Qian', 'Kun'], k4: '00' },
  { axis: 'horizontal', pair: ['Li', 'Kan'], k4: '10' },
  { axis: 'diagonal-a', pair: ['Zhen', 'Xun'], k4: '11' },
  { axis: 'diagonal-b', pair: ['Dui', 'Gen'], k4: '01' },
]);

/** Map a 3-bit trigram integer (0..7) to its duality class & Klein-4 label. */
export function loShuDualityOf(trigramBits) {
  const b = trigramBits & 7;
  const str = b.toString(2).padStart(3, '0');
  const comp = (b ^ 7).toString(2).padStart(3, '0');
  const rep = str[0] === '0' ? str : comp;
  const k4 = rep.slice(1);
  const pole = str[0] === '1' ? '+' : '-';
  const row = Math.floor(b / 3) % 3;
  const col = b % 3;
  return {
    bits: b,
    binary: str,
    dualityClass: rep,
    k4,
    pole,
    loShuNumber: LO_SHU_SQUARE[row][col],
  };
}

/**
 * Cluster 6 line-bits of a hexagram (bits 0..5 = lines 1..6) into:
 *   3 Klein-4 harmony pairs (1-4, 2-5, 3-6) -> 2 Trigrams (lower/upper) -> 1 Hexagram
 *   with emergent ATO-folded pair vectors.
 */
export function clusterHexagram321(hexBits) {
  const bits6 = toBitArray(hexBits & 63, 6);
  // Line 1 is bottom (index 5 in MSB-first array, or bit 0 in LSB-first). Use bit 0 = line 1.
  const lineBit = (lineNum) => ((hexBits >> (lineNum - 1)) & 1);
  const pairs = HARMONY_PAIRS.map(([a, b]) => {
    const ba = lineBit(a);
    const bb = lineBit(b);
    return {
      lines: [a, b],
      k4: `${ba}${bb}`,
      charge: ba === bb ? (ba === 1 ? 1 : -1) : 0,
    };
  });
  const lowerBits = hexBits & 0b111;
  const upperBits = (hexBits >> 3) & 0b111;
  const foldedPairBits = atoFold([
    toBitArray(lowerBits, 3),
    toBitArray(upperBits, 3),
  ]);
  return {
    bits: hexBits & 63,
    binary: bits6.join(''),
    pairs,
    trigrams: {
      lower: loShuDualityOf(lowerBits),
      upper: loShuDualityOf(upperBits),
    },
    emergentTrigramBits: fromBitArray(foldedPairBits),
  };
}

// ---------------------------------------------------------------------------
// 4. Ternary Charge Swarm Physics (synthia/kernel/ternary.js)
// ---------------------------------------------------------------------------
export const PARTNER_LINE = Object.freeze({ 1: 4, 2: 5, 3: 6, 4: 1, 5: 2, 6: 3 });

/**
 * Partner-line ternary charge:
 *   both yang -> +1, both yin -> -1, mixed -> 0 (contact/limit).
 */
export function chargeOfHexagramLine(hexBits, line = 1) {
  const safeLine = ((Math.max(1, Math.min(6, Math.floor(line))) - 1) % 6) + 1;
  const own = (hexBits >> (safeLine - 1)) & 1;
  const partner = (hexBits >> (PARTNER_LINE[safeLine] - 1)) & 1;
  return own === partner ? (own ? 1 : -1) : 0;
}

/** Klein Table 2 sign multiplication: (+)(+)=+, (-)(-)=+, (+)(-)=-, anything*0 = 0. */
export const meetCharge = (a, b) => a * b;

/**
 * Deterministic Ternary Charge neighbor selection for a 6-bit unit:
 * Evaluates all 6 single-bit neighbors by Klein Table 2 charge meeting with partner state.
 *   m > 0 -> harmony attraction
 *   m < 0 -> dissonance repulsion
 *   m === 0 -> neutral contact/limit boundary
 */
export function stepTernarySwarm(currentBits, partnerBits, step = 0, dampingStrength = 0.7, prevBits = -1) {
  const line = (step % 6) + 1;
  const myCharge = chargeOfHexagramLine(currentBits, line);
  const partnerCharge = chargeOfHexagramLine(partnerBits, line);
  const interaction = meetCharge(myCharge, partnerCharge);

  let bestBits = currentBits;
  let bestScore = -Infinity;
  let eventKind = interaction > 0 ? 'harmony' : interaction < 0 ? 'dissonance' : 'contact';

  for (let b = 0; b < 6; b++) {
    const cand = (currentBits ^ (1 << b)) & 63;
    const candCharge = chargeOfHexagramLine(cand, ((b + step) % 6) + 1);
    const meet = meetCharge(candCharge, partnerCharge);
    // Harmony prefers positive meet; contact explores neutral limits; dissonance repels
    let score = interaction === 0 ? (meet === 0 ? 1.2 : 0.4) : meet * 1.1;
    if (cand === prevBits) score -= dampingStrength * 1.4;
    // Slight deterministic tie-breaker from emergent 3-2-1 fold
    score += ((cand ^ partnerBits) & 7) * 0.03;
    if (score > bestScore) {
      bestScore = score;
      bestBits = cand;
    }
  }

  return {
    nextBits: bestBits,
    charge: myCharge,
    partnerCharge,
    interaction,
    eventKind,
  };
}

// ---------------------------------------------------------------------------
// 5. BHANTUGH 8-Layer Encoding & ASCII Behavioral Opcodes (bhantugh_ops.js)
// ---------------------------------------------------------------------------
export const BHANTUGH_OPCODES = Object.freeze({
  0x07: 'alert',
  0x09: 'align',
  0x1b: 'exit',
  0x41: 'attract',
  0x42: 'branch',
  0x46: 'flock',
  0x4d: 'morph',
  0x4f: 'orbit',
  0x52: 'repel',
  0x53: 'spiral',
});

const NATO_PHONETIC = Object.freeze({
  A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
  G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
  M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
  S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
  Y: 'Yankee', Z: 'Zulu',
  0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five',
  6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine',
});

export function decodeBhantughOpcode(code) {
  const c = Number(code) & 0x7f;
  return BHANTUGH_OPCODES[c] ?? BHANTUGH_OPCODES[c & ~0x20] ?? null;
}

/** Encode a character or 6-bit state into the 8 BHANTUGH layers. */
export function encodeBhantughChar(charOrCode) {
  const code = typeof charOrCode === 'number'
    ? charOrCode & 0x7f
    : (String(charOrCode || 'A').charCodeAt(0) & 0x7f);
  const ch = String.fromCharCode(code);
  const upper = ch.toUpperCase();
  const hexBits = code & 63;
  return {
    binary: code.toString(2).padStart(8, '0'),
    hex: '0x' + code.toString(16).toUpperCase().padStart(2, '0'),
    ascii: code,
    opcode: decodeBhantughOpcode(code) || 'hold',
    nato: NATO_PHONETIC[upper] || `Code-${code}`,
    transliteration: upper,
    unicodeHexagram: String.fromCodePoint(0x4dc0 + hexBits),
    geometrySides: (hexBits % 6) + 3,
    htmlEntity: `&#${0x4dc0 + hexBits};`,
  };
}

// ---------------------------------------------------------------------------
// 6. Klein 1965 Dynamic Contact Grammar (synthia/kernel/contact1965.js)
// ---------------------------------------------------------------------------
export const CONTACT_1965_FUNCTIONS = Object.freeze({
  speakProb: (Sx, Sy) => {
    const d = Math.round(Math.abs(Sx - Sy) * 100) / 100;
    const v = d === 0 ? 1 : 0.1 / d;
    return v >= 1 ? 0.99 : v <= 0 ? 0.01 : Number(v.toFixed(2));
  },
  used: (w, f) => Number((w - (w - f) / 5).toFixed(4)),
  unused: (w) => Number((w - 0.02).toFixed(4)),
  GEN_THRESHOLD: 0.1,
  ERASE_THRESHOLD: 0.01,
  status: (Sx, Sy) => Number((Sx - (Sx - Sy) / 5).toFixed(4)),
});

/** Run deterministic Klein 1965 contact cycles across a small community of rule-carrying units. */
export function stepContact1965Community(initialRules = ['R1', 'R2', 'R3'], cycles = 12, seed = 1965) {
  const rng = makeMulberry(seed);
  const agents = [
    { name: 'A', S: 0.85, recog: new Map(initialRules.map((r, i) => [r, i === 0 ? 0.8 : 0.35])) },
    { name: 'B', S: 0.55, recog: new Map(initialRules.map((r, i) => [r, i === 1 ? 0.75 : 0.25])) },
    { name: 'C', S: 0.30, recog: new Map(initialRules.map((r, i) => [r, i === 2 ? 0.7 : 0.15])) },
  ];

  let exchanges = 0;
  let erased = 0;

  for (let c = 0; c < cycles; c++) {
    const sp = agents[c % agents.length];
    const ls = agents[(c + 1 + (rng() > 0.5 ? 1 : 0)) % agents.length];
    if (rng() > CONTACT_1965_FUNCTIONS.speakProb(sp.S, ls.S)) continue;
    exchanges++;

    // Speaker chooses highest-weight generative rule
    const gen = [...sp.recog.entries()].filter(([, w]) => w >= CONTACT_1965_FUNCTIONS.GEN_THRESHOLD);
    const chosen = gen.length > 0 ? gen[c % gen.length][0] : initialRules[0];

    for (const [ruleId, w] of [...ls.recog.entries()]) {
      const nextW = ruleId === chosen
        ? CONTACT_1965_FUNCTIONS.used(w, 0.75)
        : CONTACT_1965_FUNCTIONS.unused(w);
      if (nextW < CONTACT_1965_FUNCTIONS.ERASE_THRESHOLD) {
        ls.recog.delete(ruleId);
        erased++;
      } else {
        ls.recog.set(ruleId, Math.min(0.99, nextW));
      }
    }
    if (!ls.recog.has(chosen)) {
      ls.recog.set(chosen, 0.15);
    }
    sp.S = CONTACT_1965_FUNCTIONS.status(sp.S, ls.S);
  }

  return {
    exchanges,
    erased,
    activeGenerativeCount: agents.reduce(
      (sum, a) => sum + [...a.recog.values()].filter((w) => w >= CONTACT_1965_FUNCTIONS.GEN_THRESHOLD).length,
      0
    ),
    statusDrift: Number((agents[0].S - agents[2].S).toFixed(3)),
  };
}

// ---------------------------------------------------------------------------
// 7. Pure-JS Being Physiology (allostasis.mjs, sleep.mjs, dunbar.mjs, tom.mjs)
// ---------------------------------------------------------------------------
export const ALLOSTASIS = Object.freeze({
  DEFAULT_LOAD: 0.15,
  ACCRUE_RATE: 0.002,
  HEAL_RATE: 0.0008,
  ILLNESS_THRESHOLD: 0.78,
});

export function stepAllostasis(load, stressSignal, dtMinutes = 1) {
  let L = Math.max(0, Math.min(1, Number(load) || 0));
  const stress = Math.max(0, Math.min(1, Number(stressSignal) || 0));
  const dt = Math.max(0, Number(dtMinutes) || 0);
  if (stress > 0.25) L += ALLOSTASIS.ACCRUE_RATE * stress * dt;
  else L -= ALLOSTASIS.HEAL_RATE * (1 - stress) * dt;
  L = Math.max(0, Math.min(1, L));
  const risk = L < ALLOSTASIS.ILLNESS_THRESHOLD
    ? 0
    : Math.min(1, (L - ALLOSTASIS.ILLNESS_THRESHOLD) / (1 - ALLOSTASIS.ILLNESS_THRESHOLD));
  const band = L < 0.3 ? 'resilient' : L < 0.55 ? 'loaded' : L < ALLOSTASIS.ILLNESS_THRESHOLD ? 'strained' : 'high-risk';
  return { load: Number(L.toFixed(4)), risk: Number(risk.toFixed(4)), band };
}

export function processCircadianC(minuteOfDay, chrono = 0) {
  const DAY = 24 * 60;
  const c = Math.max(-1, Math.min(1, Number(chrono) || 0));
  const phase = 17 * 60 - c * 90;
  const t = ((minuteOfDay % DAY) + DAY) % DAY;
  return Number((0.5 + 0.5 * Math.cos((2 * Math.PI * (t - phase)) / DAY)).toFixed(4));
}

export function stepBorbelySleep(pressureS, asleep, dtMinutes = 1) {
  const s0 = Math.max(0, Math.min(1, Number(pressureS) || 0));
  const dt = Math.max(0, Number(dtMinutes) || 0);
  const tau = asleep ? 4 * 60 : 18 * 60;
  const next = asleep
    ? s0 * Math.exp(-dt / tau)
    : 1 - (1 - s0) * Math.exp(-dt / tau);
  return Number(Math.max(0, Math.min(1, next)).toFixed(4));
}

export function dunbarLayerForAffinity(affinity) {
  const a = Math.max(0, Math.min(1, Number(affinity) || 0));
  if (a >= 0.85) return 'intimate';
  if (a >= 0.65) return 'close';
  if (a >= 0.4) return 'meaningful';
  if (a >= 0.15) return 'active';
  return 'peripheral';
}

export function noteTheoryOfMindPerception(beliefs, mid, name, node, tick = 0) {
  const prior = beliefs[mid] || null;
  let surprise = null;
  if (prior && prior.where != null && prior.where !== node) {
    surprise = { mid, name, wasWhere: prior.where, nowWhere: node, tick };
  }
  beliefs[mid] = { mid, name, where: node, lastSeenTick: tick };
  return surprise;
}

// ---------------------------------------------------------------------------
// 8. Non-Neural Tabular Q-Learning (synthia/qlearn.js)
// ---------------------------------------------------------------------------
export class QTable {
  constructor({ alpha = 0.35, gamma = 0.9, initialQ = 0, seed = 3 } = {}) {
    this.alpha = alpha;
    this.gamma = gamma;
    this.initialQ = initialQ;
    this.q = Object.create(null);
    this.visits = Object.create(null);
    this.rand = makeMulberry(seed);
  }

  _key(s, a) {
    return `${s}::${a}`;
  }

  get(s, a) {
    const k = this._key(s, a);
    return k in this.q ? this.q[k] : this.initialQ;
  }

  set(s, a, value) {
    const k = this._key(s, a);
    this.q[k] = Number(value.toFixed(6));
    this.visits[k] = (this.visits[k] || 0) + 1;
  }

  best(s, actions) {
    let bestVal = -Infinity;
    let bestActions = [];
    for (const a of actions) {
      const v = this.get(s, a);
      if (v > bestVal) {
        bestVal = v;
        bestActions = [a];
      } else if (v === bestVal) {
        bestActions.push(a);
      }
    }
    return bestActions.length === 1
      ? bestActions[0]
      : bestActions[Math.floor(this.rand() * bestActions.length)];
  }

  update(s, a, reward, nextS, nextActions) {
    const fut = nextS != null && nextActions?.length
      ? Math.max(...nextActions.map((na) => this.get(nextS, na)))
      : 0;
    const cur = this.get(s, a);
    this.set(s, a, cur + this.alpha * (reward + this.gamma * fut - cur));
  }

  epsilonGreedy(s, actions, eps = 0.15) {
    if (this.rand() < eps) {
      return actions[Math.floor(this.rand() * actions.length)];
    }
    return this.best(s, actions);
  }

  rank(s, actions) {
    return actions
      .map((a, i) => [a, this.get(s, a), i])
      .sort((x, y) => y[1] - x[1] || x[2] - y[2])
      .map((x) => x[0]);
  }

  toJSON() {
    return {
      alpha: this.alpha,
      gamma: this.gamma,
      initialQ: this.initialQ,
      q: { ...this.q },
      visits: { ...this.visits },
    };
  }

  static fromJSON(o = {}) {
    const t = new QTable({
      alpha: o.alpha ?? 0.35,
      gamma: o.gamma ?? 0.9,
      initialQ: o.initialQ ?? 0,
    });
    if (o.q && typeof o.q === 'object') {
      for (const [k, v] of Object.entries(o.q)) {
        if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof v === 'number') {
          t.q[k] = v;
        }
      }
    }
    if (o.visits && typeof o.visits === 'object') {
      for (const [k, v] of Object.entries(o.visits)) {
        if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof v === 'number') {
          t.visits[k] = v;
        }
      }
    }
    return t;
  }
}

// ---------------------------------------------------------------------------
// 9. Non-Neural FP-Growth & Association Rule Mining (synthia/fpgrowth.js)
// ---------------------------------------------------------------------------
export function fpGrowth(transactions, minSupport = 2, maxItemsets = 160) {
  const count = new Map();
  for (const t of transactions) {
    for (const item of new Set(t)) {
      count.set(item, (count.get(item) ?? 0) + 1);
    }
  }
  const order = (i) => -(count.get(i) ?? 0);
  const keep = (t) =>
    [...new Set(t)]
      .filter((i) => (count.get(i) ?? 0) >= minSupport)
      .sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1));

  const root = { item: null, n: 0, kids: new Map(), parent: null };
  const heads = new Map();

  const insert = (node, items, n) => {
    for (const it of items) {
      let k = node.kids.get(it);
      if (!k) {
        k = { item: it, n: 0, kids: new Map(), parent: node };
        node.kids.set(it, k);
        if (!heads.has(it)) heads.set(it, []);
        heads.get(it).push(k);
      }
      k.n += n;
      node = k;
    }
  };

  for (const t of transactions) insert(root, keep(t), 1);

  const out = [];
  const mine = (headMap, suffix) => {
    if (out.length >= maxItemsets) return;
    for (const [item, nodes] of headMap) {
      if (out.length >= maxItemsets) return;
      const sup = nodes.reduce((a, n) => a + n.n, 0);
      if (sup < minSupport) continue;
      const set = [item, ...suffix];
      out.push({ items: set, support: sup });
      if (set.length >= 4) continue; // cap pattern width for browser responsiveness

      const cond = [];
      for (const n of nodes) {
        const path = [];
        for (let p = n.parent; p && p.item !== null; p = p.parent) path.unshift(p.item);
        if (path.length) cond.push([path, n.n]);
      }
      const c = new Map();
      for (const [p, n] of cond) for (const i of p) c.set(i, (c.get(i) ?? 0) + n);

      const r2 = { item: null, kids: new Map(), parent: null };
      const h2 = new Map();
      for (const [p, n] of cond) {
        let node = r2;
        for (const it of p.filter((i) => (c.get(i) ?? 0) >= minSupport)) {
          let k = node.kids.get(it);
          if (!k) {
            k = { item: it, n: 0, kids: new Map(), parent: node };
            node.kids.set(it, k);
            if (!h2.has(it)) h2.set(it, []);
            h2.get(it).push(k);
          }
          k.n += n;
          node = k;
        }
      }
      if (h2.size) mine(h2, set);
    }
  };

  mine(heads, []);
  return out;
}

export function mineAssociationRules(itemsets, minConfidence = 0.6) {
  const sup = new Map(itemsets.map((s) => [[...s.items].sort().join('|'), s.support]));
  const out = [];
  for (const s of itemsets) {
    if (s.items.length < 2) continue;
    for (const y of s.items) {
      const x = s.items.filter((i) => i !== y);
      const sx = sup.get([...x].sort().join('|'));
      if (!sx) continue;
      const conf = s.support / sx;
      if (conf >= minConfidence) {
        out.push({
          if: x,
          then: y,
          confidence: Number(conf.toFixed(3)),
          support: s.support,
        });
      }
    }
  }
  return out.sort((a, b) => b.confidence - a.confidence || b.support - a.support);
}

// ---------------------------------------------------------------------------
// 10. Non-Neural Distributional Reading & Ingestion Learner (synthia/reading.js)
// ---------------------------------------------------------------------------
export const READING_DEFAULTS = Object.freeze({ OFFER: 3, MIN_FRAME: 2 });

export function tokenizeLine(line) {
  return String(line || '').toLowerCase().match(/[a-z_]+|\d+|[^\s\w]/g) ?? [];
}

export function extractFrameWords(lines, known = new Set()) {
  const df = new Map();
  for (const l of lines) {
    for (const t of new Set(tokenizeLine(l))) {
      df.set(t, (df.get(t) ?? 0) + 1);
    }
  }
  const frame = new Set(known);
  for (const [t, n] of df) {
    if (n >= READING_DEFAULTS.MIN_FRAME) frame.add(t);
  }
  return frame;
}

export function abstractLinePattern(line, frame) {
  const out = [];
  for (const t of tokenizeLine(line)) {
    const p = frame.has(t) ? t : '$';
    if (p === '$' && out[out.length - 1] === '$') continue;
    out.push(p);
  }
  return out.join(' ');
}

/**
 * Multi-unit non-neural distributional reader + gossip memory.
 * Every unit ingests its share of lines from uploaded files/text, abstracts FRAME words vs SLOTS ($),
 * shares top patterns across bonded neighbors via gossip(), and answers "can the swarm say this?".
 */
export class SwarmReadingLearner {
  constructor(unitCount = 8) {
    const count = Math.max(2, Math.min(32, Math.floor(unitCount) || 8));
    this.units = Array.from({ length: count }, (_, id) => ({
      id,
      grammar: { patterns: new Map(), frame: new Set(), read: 0 },
      bonds: [
        { a: id, b: (id + 1) % count, strength: 0.7 },
        { a: id, b: (id + count - 1) % count, strength: 0.7 },
      ],
    }));
    this.documentsIngested = 0;
  }

  ingestText(text, sourceLabel = 'document') {
    const lines = String(text || '')
      .split(/\r?\n|(?<=[.!?;])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, 600);

    if (lines.length === 0) {
      return { sourceLabel, lines: 0, understood: 0, heldBefore: 0, gaps: [], patternsCount: 0, topPatterns: [] };
    }

    const known = new Set();
    const held = new Set();
    for (const u of this.units) {
      for (const t of u.grammar.frame) known.add(t);
      for (const p of u.grammar.patterns.keys()) held.add(p);
    }

    const frame = extractFrameWords(lines, known);
    const pats = lines.map((l) => abstractLinePattern(l, frame));
    const count = new Map();
    for (const p of pats) count.set(p, (count.get(p) ?? 0) + 1);

    const gaps = [];
    lines.forEach((line, i) => {
      const u = this.units[i % this.units.length];
      const p = pats[i];
      u.grammar.patterns.set(p, (u.grammar.patterns.get(p) ?? 0) + 1);
      for (const t of p.split(' ')) {
        if (t && t !== '$') u.grammar.frame.add(t);
      }
      u.grammar.read++;
      if (!held.has(p) && (count.get(p) ?? 0) < 2) {
        gaps.push({ line: line.slice(0, 120), pattern: p, unitId: u.id });
      }
    });

    this.documentsIngested++;
    this.gossipGrammar();

    const topPatterns = [...count.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([pattern, occurrences]) => ({ pattern, occurrences }));

    return {
      sourceLabel,
      lines: lines.length,
      understood: Number((1 - gaps.length / lines.length).toFixed(3)),
      heldBefore: pats.filter((p) => held.has(p)).length,
      gaps: gaps.slice(0, 20),
      totalGapCount: gaps.length,
      patternsCount: count.size,
      frameSize: frame.size,
      topPatterns,
    };
  }

  gossipGrammar() {
    const inbox = new Map();
    for (const u of this.units) {
      const offer = [...u.grammar.patterns.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, READING_DEFAULTS.OFFER);
      for (const bond of u.bonds) {
        const neighborId = bond.a === u.id ? bond.b : bond.a;
        if (!inbox.has(neighborId)) inbox.set(neighborId, []);
        for (const [p, f] of offer) {
          inbox.get(neighborId).push([p, f * bond.strength * 0.5]);
        }
      }
    }
    for (const [id, offers] of inbox) {
      const g = this.units[id].grammar;
      for (const [p, f] of offers) {
        g.patterns.set(p, Number(((g.patterns.get(p) ?? 0) + f).toFixed(3)));
        for (const t of p.split(' ')) {
          if (t && t !== '$') g.frame.add(t);
        }
      }
    }
  }

  whoCanSay(line) {
    const known = new Set();
    for (const u of this.units) {
      for (const t of u.grammar.frame) known.add(t);
    }
    const pattern = abstractLinePattern(line, known);
    const matchingUnits = this.units
      .filter((u) => u.grammar.patterns.has(pattern))
      .map((u) => u.id);
    return {
      query: String(line || ''),
      abstractPattern: pattern,
      matchingUnits,
      canSay: matchingUnits.length > 0,
    };
  }

  getSummary() {
    const allPatterns = new Map();
    const allFrame = new Set();
    let totalLinesRead = 0;
    for (const u of this.units) {
      totalLinesRead += u.grammar.read;
      for (const t of u.grammar.frame) allFrame.add(t);
      for (const [p, w] of u.grammar.patterns) {
        allPatterns.set(p, (allPatterns.get(p) ?? 0) + w);
      }
    }
    return {
      documentsIngested: this.documentsIngested,
      unitCount: this.units.length,
      totalLinesRead,
      uniquePatterns: allPatterns.size,
      frameWordsCount: allFrame.size,
      topPatterns: [...allPatterns.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([pattern, weight]) => ({ pattern, weight: Number(weight.toFixed(2)) })),
    };
  }
}

/**
 * Full Non-Neural Ingest & Learn Pipeline (AUTOLING Reading + FP-Growth + Tabular Q-Learning).
 * Zero neural weights. Takes any user file/text/JS source, learns distributional patterns,
 * mines frequent association rules, and trains a 6-bit Q-Table policy over the learned structure.
 */
export function runNonNeuralIngestAndLearn(text, {
  sourceLabel = 'ingested-text',
  reader = null,
  qTable = null,
  episodes = 80,
} = {}) {
  const activeReader = reader || new SwarmReadingLearner(8);
  const activeQ = qTable || new QTable({ alpha: 0.4, gamma: 0.9, seed: 42 });

  // 1. AUTOLING Distributional Reading across bonded units
  const readReport = activeReader.ingestText(text, sourceLabel);

  // 2. FP-Growth Frequent Pattern & Association Rule Mining over content words per line
  const rawLines = String(text || '')
    .split(/\r?\n|(?<=[.!?;])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 400);

  const stop = new Set(['the', 'and', 'for', 'that', 'this', 'with', 'from', 'are', 'was', 'not', 'but', 'have', 'into', 'const', 'let', 'var', 'return']);
  const transactions = rawLines
    .map((line) =>
      [...new Set(tokenizeLine(line).filter((t) => /^[a-z_]{3,}$/.test(t) && !stop.has(t)))].slice(0, 10)
    )
    .filter((t) => t.length >= 2);

  const minSupport = Math.max(2, Math.min(4, Math.floor(transactions.length * 0.08) || 2));
  const itemsets = transactions.length >= 2 ? fpGrowth(transactions, minSupport, 120) : [];
  const minedRules = mineAssociationRules(itemsets, 0.6).slice(0, 16);

  // 3. Train Tabular Q-Table on hexagram bit-flip actions guided by the ingested corpus fingerprint
  let hash = 2166136261;
  for (let i = 0; i < Math.min(text.length, 6000); i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const targetBits = hash & 63;
  const actions = ['flip0', 'flip1', 'flip2', 'flip3', 'flip4', 'flip5'];
  const safeEpisodes = Math.max(20, Math.min(240, Math.floor(episodes) || 80));

  for (let ep = 0; ep < safeEpisodes; ep++) {
    let stateBits = (targetBits ^ ((ep * 7 + 5) & 63)) & 63;
    for (let step = 0; step < 8; step++) {
      const sKey = String(stateBits & 7); // compact lower-trigram state bucket
      const act = activeQ.epsilonGreedy(sKey, actions, 0.25);
      const bitIdx = Number(act.slice(4));
      const nextBits = (stateBits ^ (1 << bitIdx)) & 63;
      const distBefore = toBitArray(stateBits ^ targetBits, 6).reduce((a, b) => a + b, 0);
      const distAfter = toBitArray(nextBits ^ targetBits, 6).reduce((a, b) => a + b, 0);
      const reward = distAfter === 0 ? 1.0 : distAfter < distBefore ? 0.35 : -0.15;
      activeQ.update(sKey, act, reward, distAfter === 0 ? null : String(nextBits & 7), actions);
      stateBits = nextBits;
      if (distAfter === 0) break;
    }
  }

  const rankedActions = activeQ.rank(String(targetBits & 7), actions);
  const learnedAtoMask = toBitArray(
    (targetBits ^ (1 << Number(rankedActions[0].slice(4)))) & 63,
    6
  ).join('');

  return {
    sourceLabel,
    readReport,
    readerSummary: activeReader.getSummary(),
    fpGrowth: {
      transactionsCount: transactions.length,
      minSupport,
      frequentItemsetsCount: itemsets.length,
      topRules: minedRules,
    },
    qLearning: {
      episodesTrained: safeEpisodes,
      targetBits,
      learnedAtoMask,
      topActions: rankedActions.map((a) => ({
        action: a,
        qValue: Number(activeQ.get(String(targetBits & 7), a).toFixed(3)),
      })),
      qEntriesCount: Object.keys(activeQ.q).length,
    },
    reader: activeReader,
    qTable: activeQ,
  };
}

// ---------------------------------------------------------------------------
// 11. MorphMatter Physical Body Primitives (synthia/morphmatter.js)
// ---------------------------------------------------------------------------

/**
 * 1) Gauci et al. (2014) One-Bit Line-of-Sight Aggregation:
 *    Each unit checks straight ahead; if it sees another unit within cone, it spins in place;
 *    otherwise it circles 90° CCW around its heading. Overlaps are pushed apart.
 */
export function stepMorphGather(units, { R = 0.25, r = 0.04, step = 0.015 } = {}) {
  const N = units.length;
  const next = units.map((u) => ({ ...u }));
  let sightings = 0;

  for (let i = 0; i < N; i++) {
    const a = next[i];
    const hx = Math.cos(a.theta || 0);
    const hy = Math.sin(a.theta || 0);
    let seesOther = false;

    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const b = next[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-9;

      // Overlap separation push
      if (d < 2 * r) {
        const push = (2 * r - d) * 0.35;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
      }

      // 1-bit line-of-sight cone check straight ahead
      if (d <= R) {
        const dot = (dx / d) * hx + (dy / d) * hy;
        if (dot > 0.92) seesOther = true;
      }
    }

    if (seesOther) {
      sightings++;
      a.theta = (a.theta || 0) + 0.45; // spin in place
    } else {
      a.theta = (a.theta || 0) + 0.14; // circle 90° CCW
      a.x += Math.cos(a.theta) * step;
      a.y += Math.sin(a.theta) * step;
    }
  }

  // Compute spatial compactness (mean distance to centroid)
  let cx = 0;
  let cy = 0;
  for (const u of next) {
    cx += u.x;
    cy += u.y;
  }
  cx /= Math.max(1, N);
  cy /= Math.max(1, N);
  const meanRadius =
    next.reduce((sum, u) => sum + Math.hypot(u.x - cx, u.y - cy), 0) / Math.max(1, N);

  return { units: next, sightings, meanRadius: Number(meanRadius.toFixed(4)) };
}

/**
 * 2) Bistable Ising Programmable Matter (E = J Σ s_i s_j - Σ h_i s_i):
 *    Antiferromagnetic / ferromagnetic local state spins reprogrammed by an external field h.
 */
export function stepBistableMatter(spins, fieldH, { J = 1.0, T = 0.65, seed = 7 } = {}) {
  const rng = makeMulberry(seed);
  const s = spins.map((v) => (v >= 0 ? 1 : -1));
  const N = s.length;
  let flips = 0;

  for (let i = 0; i < N; i++) {
    const left = s[(i - 1 + N) % N];
    const right = s[(i + 1) % N];
    const h = Array.isArray(fieldH) ? Number(fieldH[i] ?? 0) : Number(fieldH ?? 0);
    // Energy change ΔE for flipping s[i] -> -s[i]
    const dE = -2 * J * s[i] * (left + right) + 2 * h * s[i];
    if (dE <= 0 || rng() < Math.exp(-dE / Math.max(0.05, T))) {
      s[i] = -s[i];
      flips++;
    }
  }

  let energy = 0;
  for (let i = 0; i < N; i++) {
    const h = Array.isArray(fieldH) ? Number(fieldH[i] ?? 0) : Number(fieldH ?? 0);
    energy += J * s[i] * s[(i + 1) % N] - h * s[i];
  }
  const bits6 = s.slice(0, 6).reduce((acc, v, idx) => acc | ((v > 0 ? 1 : 0) << idx), 0) & 63;

  return {
    spins: s,
    flips,
    energy: Number(energy.toFixed(3)),
    bits6,
  };
}

// ---------------------------------------------------------------------------
// 12. Bhan Tugh Resonance & Transference Rules (synthia/resonance_rules.js)
// ---------------------------------------------------------------------------
export function colourRelation(a, b) {
  const ca = ((Math.max(1, Math.floor(a)) - 1) % 6) + 1;
  const cb = ((Math.max(1, Math.floor(b)) - 1) % 6) + 1;
  if (ca === cb) return 'resonance';
  return Math.abs(ca - cb) === 3 ? 'transference' : 'neutral';
}

export const transferredColour = (c) => ((((Math.max(1, Math.floor(c)) - 1) % 6) + 3) % 6) + 1;
export const toneFamily = (t) => (((Math.max(1, Math.floor(t)) - 1) % 6) + 1 <= 3 ? 'human' : 'rave');
export const lineHarmony = (a, b) => Math.abs(a - b) === 3;
export const lineFacing = (l) => (l <= 3 ? 'self' : 'other');

// ---------------------------------------------------------------------------
// 13. Nucleotide Word-Bonding Semantic StateSpace (synthia/statespace.js)
// ---------------------------------------------------------------------------
export const BOND_REGIME = Object.freeze({
  WEAK: { strength: 0.15, decay: 0.12, plasticity: 0.5, regime: 'mesh' },
  STRONG: { strength: 0.9, decay: 0.0, plasticity: 0.05, regime: 'channel' },
});

export class SemanticStateSpace {
  constructor() {
    this.words = new Map();
    this.edges = new Map();
  }

  addWord(word, { gate = 1, dim = 'D1' } = {}) {
    const k = String(word || '').toLowerCase().trim();
    if (!k) return null;
    const entry = this.words.get(k) || { word: k, sites: [], activation: 0 };
    if (!entry.sites.some((s) => s.gate === gate && s.dim === dim)) {
      entry.sites.push({ gate, dim });
    }
    this.words.set(k, entry);
    return entry;
  }

  bond(wordA, wordB, isChannel = false) {
    const a = String(wordA || '').toLowerCase().trim();
    const b = String(wordB || '').toLowerCase().trim();
    if (!a || !b || a === b) return null;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    const regime = isChannel ? BOND_REGIME.STRONG : BOND_REGIME.WEAK;
    const existing = this.edges.get(key);
    if (existing) {
      existing.strength = Number(Math.min(1, existing.strength + (isChannel ? 0.25 : 0.08)).toFixed(3));
      if (isChannel) existing.regime = 'channel';
      return existing;
    }
    const edge = { a, b, ...regime };
    this.edges.set(key, edge);
    return edge;
  }

  propagateActivation(seedWord, amount = 1.0) {
    const k = String(seedWord || '').toLowerCase().trim();
    const w = this.words.get(k);
    if (!w) return 0;
    w.activation = Number((w.activation + amount).toFixed(3));
    let touched = 1;
    for (const edge of this.edges.values()) {
      if (edge.a === k || edge.b === k) {
        const target = this.words.get(edge.a === k ? edge.b : edge.a);
        if (target) {
          target.activation = Number((target.activation + amount * edge.strength).toFixed(3));
          touched++;
        }
      }
    }
    return touched;
  }

  getStats() {
    let channelBonds = 0;
    let meshBonds = 0;
    for (const e of this.edges.values()) {
      if (e.regime === 'channel') channelBonds++;
      else meshBonds++;
    }
    return {
      wordCount: this.words.size,
      edgeCount: this.edges.size,
      channelBonds,
      meshBonds,
    };
  }
}

// ---------------------------------------------------------------------------
// 14. Cross-Tab Reversible Swarm Mesh (synthia/mesh.js)
// ---------------------------------------------------------------------------
export function createSwarmMesh({ channelName = 'hexaswarm-donor-mesh', onReceive = (_msg) => {} } = {}) {
  const peerId = `peer-${Math.random().toString(36).slice(2, 9)}`;
  let enabled = false;
  const journal = [];
  const undone = new Set();
  let bc = null;

  const ensureChannel = () => {
    if (bc || typeof BroadcastChannel === 'undefined') return;
    try {
      bc = new BroadcastChannel(channelName);
      bc.onmessage = (ev) => {
        const msg = ev?.data;
        if (!enabled || !msg || msg.from === peerId || undone.has(msg.id)) return;
        if (journal.some((j) => j.id === msg.id)) return;
        journal.push({ ...msg, dir: 'in', at: Date.now() });
        onReceive(msg);
      };
    } catch {
      bc = null;
    }
  };

  return {
    peerId,
    setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) ensureChannel();
      return enabled;
    },
    share(kind, data) {
      if (!enabled) return null;
      ensureChannel();
      const msg = {
        id: `${peerId}-${Date.now().toString(36)}-${journal.length}`,
        from: peerId,
        kind: String(kind || 'pattern'),
        data,
      };
      journal.push({ ...msg, dir: 'out', at: Date.now() });
      try {
        bc?.postMessage(msg);
      } catch {
        // BroadcastChannel unavailable
      }
      return msg;
    },
    undoLast() {
      const last = journal.pop();
      if (!last) return null;
      undone.add(last.id);
      return last;
    },
    getState() {
      return {
        peerId,
        enabled,
        journalCount: journal.length,
        undoneCount: undone.size,
      };
    },
    close() {
      try {
        bc?.close();
      } catch {
        // ignore
      }
      bc = null;
    },
  };
}

