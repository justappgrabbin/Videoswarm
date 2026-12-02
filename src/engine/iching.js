/**
 * Pure JavaScript I Ching Symbolic Measurement System
 * 8 Trigrams & 64 King Wen Hexagrams encoded as 6-bit binary states (bit 0 = bottom line 1, bit 5 = top line 6).
 * Zero neural networks, zero external dependencies.
 */

export const TRIGRAMS = [
  { bits: 0b000, key: 'kun', name: 'Earth', zh: '坤', symbol: '☷', element: 'Receptive', vector: [0, 1], freq: 1.0, phase: 0.0 },
  { bits: 0b001, key: 'zhen', name: 'Thunder', zh: '震', symbol: '☳', element: 'Arousing', vector: [0.35, -1], freq: 2.4, phase: 0.52 },
  { bits: 0b010, key: 'kan', name: 'Water', zh: '坎', symbol: '☵', element: 'Abysmal', vector: [-0.85, 0.45], freq: 1.6, phase: 1.05 },
  { bits: 0b011, key: 'dui', name: 'Lake', zh: '兑', symbol: '☱', element: 'Joyous', vector: [0.85, -0.35], freq: 1.9, phase: 1.57 },
  { bits: 0b100, key: 'gen', name: 'Mountain', zh: '艮', symbol: '☶', element: 'Stillness', vector: [0, 0.8], freq: 0.75, phase: 2.09 },
  { bits: 0b101, key: 'li', name: 'Fire', zh: '离', symbol: '☲', element: 'Clinging', vector: [0.45, -0.85], freq: 2.8, phase: 2.62 },
  { bits: 0b110, key: 'xun', name: 'Wind', zh: '巽', symbol: '☴', element: 'Gentle', vector: [-0.9, -0.35], freq: 2.1, phase: 3.14 },
  { bits: 0b111, key: 'qian', name: 'Heaven', zh: '乾', symbol: '☰', element: 'Creative', vector: [0, -1], freq: 3.2, phase: 3.66 },
];

// King Wen sequence (1..64) mapped to [number, name, pinyin, lowerTrigramBits (lines 1-3), upperTrigramBits (lines 4-6), singleTitle (Movement), dualTitleA, dualTitleB (Evolution), designGeometry (Design)]
// Bit convention: bit 0 = line 1 (bottom), bit 1 = line 2, bit 2 = line 3, bit 3 = line 4, bit 4 = line 5, bit 5 = line 6 (top).
const RAW_KING_WEN = [
  [1, 'The Creative', 'Qian', 0b111, 0b111, 'Ascent', 'Origin', 'Zenith', '6-Axis Pillar'],
  [2, 'The Receptive', 'Kun', 0b000, 0b000, 'Grounding', 'Void', 'Vessel', 'Open Plane'],
  [3, 'Initial Difficulty', 'Zhun', 0b001, 0b010, 'Sprout', 'Seed', 'Rift', 'Seed Lattice'],
  [4, 'Youthful Folly', 'Meng', 0b010, 0b100, 'Current', 'Mist', 'Clarity', 'Canyon Fold'],
  [5, 'Waiting', 'Xu', 0b111, 0b010, 'Poise', 'Cloud', 'Rain', 'Horizon Gate'],
  [6, 'Conflict', 'Song', 0b010, 0b111, 'Shear', 'Friction', 'Accord', 'Split Axis'],
  [7, 'The Army', 'Shi', 0b010, 0b000, 'March', 'Scatter', 'Column', 'Grid Array'],
  [8, 'Holding Together', 'Bi', 0b000, 0b010, 'Converge', 'Stream', 'Basin', 'Focal Ring'],
  [9, 'Small Taming', 'Xiao Chu', 0b111, 0b110, 'Breeze', 'Gust', 'Cadence', 'Fine Weave'],
  [10, 'Treading', 'Lu', 0b011, 0b111, 'Stride', 'Edge', 'Balance', 'Step Ratio'],
  [11, 'Peace', 'Tai', 0b111, 0b000, 'Flow', 'Heaven', 'Earth', '3:3 Mirror'],
  [12, 'Standstill', 'Pi', 0b000, 0b111, 'Shear-Up', 'Parting', 'Return', 'Dual Horizon'],
  [13, 'Fellowship', 'Tong Ren', 0b101, 0b111, 'Beacon', 'Spark', 'Chorus', 'Radial Dome'],
  [14, 'Great Possession', 'Da You', 0b111, 0b101, 'Radiance', 'Ember', 'Noon', 'Solar Frame'],
  [15, 'Modesty', 'Qian', 0b100, 0b000, 'Level', 'Peak', 'Plain', 'Even Datum'],
  [16, 'Enthusiasm', 'Yu', 0b000, 0b001, 'Surge', 'Pulse', 'Resonance', 'Wave Crest'],
  [17, 'Following', 'Sui', 0b001, 0b011, 'Track', 'Lead', 'Echo', 'Spiral Arc'],
  [18, 'Work on Decay', 'Gu', 0b110, 0b100, 'Renew', 'Rust', 'Grain', 'Helix Repair'],
  [19, 'Approach', 'Lin', 0b011, 0b000, 'Rise', 'Tide', 'Shore', 'Slope Ratio'],
  [20, 'Contemplation', 'Guan', 0b000, 0b110, 'Survey', 'Tower', 'Field', 'Lens Grid'],
  [21, 'Biting Through', 'Shi He', 0b001, 0b101, 'Strike', 'Knot', 'Break', 'Bolt Axis'],
  [22, 'Grace', 'Bi', 0b101, 0b100, 'Glow', 'Shadow', 'Form', 'Phi Contour'],
  [23, 'Splitting Apart', 'Bo', 0b000, 0b100, 'Shed', 'Shell', 'Core', 'Apex Taper'],
  [24, 'Return', 'Fu', 0b001, 0b000, 'Turn', 'Winter', 'Pulse', 'Zero Node'],
  [25, 'Innocence', 'Wu Wang', 0b001, 0b111, 'Impulse', 'Flash', 'Sky', 'Clear Vector'],
  [26, 'Great Taming', 'Da Chu', 0b111, 0b100, 'Store', 'Force', 'Vault', 'Vault Truss'],
  [27, 'Nourishment', 'Yi', 0b001, 0b100, 'Breathe', 'Inhale', 'Form', 'Frame Arch'],
  [28, 'Great Excess', 'Da Guo', 0b110, 0b011, 'Bend', 'Span', 'Flex', 'Bridge Beam'],
  [29, 'The Abysmal', 'Kan', 0b010, 0b010, 'Plunge', 'Eddy', 'Channel', 'Dual Wave'],
  [30, 'The Clinging', 'Li', 0b101, 0b101, 'Flare', 'Flame', 'Net', 'Luminous Mesh'],
  [31, 'Influence', 'Xian', 0b100, 0b011, 'Draw', 'Call', 'Answer', 'Harmonic Cup'],
  [32, 'Duration', 'Heng', 0b110, 0b001, 'Sustain', 'Orbit', 'Cycle', 'Phase Loop'],
  [33, 'Retreat', 'Dun', 0b100, 0b111, 'Lift-Off', 'Ridge', 'Distance', 'Stepped Crest'],
  [34, 'Great Power', 'Da Zhuang', 0b111, 0b001, 'Thrust', 'Charge', 'Drive', '4:2 Pillar'],
  [35, 'Progress', 'Jin', 0b000, 0b101, 'Dawn', 'Horizon', 'Beam', 'Rising Arc'],
  [36, 'Darkening Light', 'Ming Yi', 0b101, 0b000, 'Veil', 'Ember', 'Soil', 'Shield Plane'],
  [37, 'The Family', 'Jia Ren', 0b101, 0b110, 'Hearth', 'Center', 'Ring', 'Nested Grid'],
  [38, 'Opposition', 'Kui', 0b011, 0b101, 'Diverge', 'Mirror', 'Contrast', 'Counter Axis'],
  [39, 'Obstruction', 'Jian', 0b100, 0b010, 'Pivot', 'Stone', 'Bypass', 'Deflect Wedge'],
  [40, 'Deliverance', 'Xie', 0b010, 0b001, 'Release', 'Tension', 'Open', 'Unfold Vector'],
  [41, 'Decrease', 'Sun', 0b011, 0b100, 'Distill', 'Surplus', 'Essence', 'Trim Ratio'],
  [42, 'Increase', 'Yi', 0b001, 0b110, 'Expand', 'Current', 'Canopy', 'Branch Tree'],
  [43, 'Breakthrough', 'Guai', 0b111, 0b011, 'Crest', 'Pressure', 'Release', '5:1 Apex'],
  [44, 'Coming to Meet', 'Gou', 0b110, 0b111, 'Touch', 'Trace', 'Encounter', 'Tangent Line'],
  [45, 'Gathering', 'Cui', 0b000, 0b011, 'Cluster', 'Flock', 'Basin', 'Focal Hub'],
  [46, 'Pushing Upward', 'Sheng', 0b110, 0b000, 'Climb', 'Root', 'Canopy', 'Vertical Stem'],
  [47, 'Exhaustion', 'Kun', 0b010, 0b011, 'Filter', 'Dry', 'Spring', 'Sieve Lattice'],
  [48, 'The Well', 'Jing', 0b110, 0b010, 'Draw-Up', 'Depth', 'Source', 'Conduit Core'],
  [49, 'Revolution', 'Ge', 0b101, 0b011, 'Shift', 'Molt', 'Form', 'Phase Flip'],
  [50, 'The Cauldron', 'Ding', 0b110, 0b101, 'Forge', 'Raw', 'Refined', 'Tripod Frame'],
  [51, 'The Arousing', 'Zhen', 0b001, 0b001, 'Jolt', 'Shock', 'Wake', 'Double Pulse'],
  [52, 'Keeping Still', 'Gen', 0b100, 0b100, 'Anchor', 'Summit', 'Quiet', 'Twin Pillar'],
  [53, 'Development', 'Jian', 0b100, 0b110, 'Glide', 'Slope', 'Flight', 'Terrace Step'],
  [54, 'Marrying Maiden', 'Gui Mei', 0b011, 0b001, 'Cross', 'Arc', 'Join', 'Diagonal Tie'],
  [55, 'Abundance', 'Feng', 0b101, 0b001, 'Zenith', 'Flash', 'Fullness', 'Prism Crown'],
  [56, 'The Wanderer', 'Lu', 0b100, 0b101, 'Traverse', 'Trail', 'Lantern', 'Nomad Vector'],
  [57, 'The Gentle', 'Xun', 0b110, 0b110, 'Permeate', 'Drift', 'Weave', 'Wave Rib'],
  [58, 'The Joyous', 'Dui', 0b011, 0b011, 'Ripple', 'Mirror', 'Echo', 'Twin Basin'],
  [59, 'Dispersion', 'Huan', 0b010, 0b110, 'Diffuse', 'Frost', 'Mist', 'Radial Mist'],
  [60, 'Limitation', 'Jie', 0b011, 0b010, 'Measure', 'Scale', 'Joint', 'Tick Ruler'],
  [61, 'Inner Truth', 'Zhong Fu', 0b011, 0b110, 'Resonate', 'Hollow', 'Chord', 'Symmetry Core'],
  [62, 'Small Excess', 'Xiao Guo', 0b100, 0b001, 'Skim', 'Wing', 'Ridge', 'Span Wing'],
  [63, 'After Completion', 'Ji Ji', 0b101, 0b010, 'Lock', 'Order', 'Cycle', 'Alternating 6'],
  [64, 'Before Completion', 'Wei Ji', 0b010, 0b101, 'Cross-Over', 'Threshold', 'Dawn', 'Open Loom'],
];

/**
 * Build lookup tables by 6-bit value (0..63) and by King Wen number (1..64)
 */
export const HEXAGRAMS_BY_NUMBER = new Array(65);
export const HEXAGRAMS_BY_BITS = new Array(64);

for (const row of RAW_KING_WEN) {
  const [number, name, pinyin, lowerBits, upperBits, singleTitle, dualA, dualB, designGeometry] = row;
  const bits = (upperBits << 3) | lowerBits;
  const unicode = String.fromCodePoint(0x4dc0 + (number - 1));
  const lines = [
    (bits >> 0) & 1,
    (bits >> 1) & 1,
    (bits >> 2) & 1,
    (bits >> 3) & 1,
    (bits >> 4) & 1,
    (bits >> 5) & 1,
  ];
  const binaryStr = lines.map((b) => String(b)).join('');
  const yangCount = lines.reduce((acc, v) => acc + v, 0);
  // Symmetry score: how many opposite line pairs (0&5, 1&4, 2&3) match
  const symmetry =
    ((lines[0] === lines[5] ? 1 : 0) +
      (lines[1] === lines[4] ? 1 : 0) +
      (lines[2] === lines[3] ? 1 : 0)) /
    3;
  // Transitions count (alternations between adjacent lines -> kinetic complexity)
  let transitions = 0;
  for (let i = 0; i < 5; i++) {
    if (lines[i] !== lines[i + 1]) transitions++;
  }

  const hex = {
    number,
    name,
    pinyin,
    bits,
    binaryStr,
    lines,
    unicode,
    lowerTrigram: TRIGRAMS[lowerBits],
    upperTrigram: TRIGRAMS[upperBits],
    yangRatio: yangCount / 6,
    symmetry,
    complexity: transitions / 5,
    singleTitle,
    dualTitles: [dualA, dualB],
    designGeometry,
  };

  HEXAGRAMS_BY_NUMBER[number] = hex;
  HEXAGRAMS_BY_BITS[bits] = hex;
}

export function getHexagramByBits(bits) {
  return HEXAGRAMS_BY_BITS[bits & 63];
}

export function getHexagramByNumber(num) {
  const clamped = ((num - 1) % 64 + 64) % 64 + 1;
  return HEXAGRAMS_BY_NUMBER[clamped];
}

/**
 * Measure symbolic Hamming resonance between two 6-bit hexagrams.
 * Complementary hexagrams (Hamming distance 6) and identical hexagrams (distance 0)
 * both carry high resonance in I Ching polarity mechanics.
 */
export function hexagramResonance(bitsA, bitsB) {
  let xor = (bitsA ^ bitsB) & 63;
  let diff = 0;
  while (xor) {
    diff += xor & 1;
    xor >>= 1;
  }
  // High resonance when nearly identical OR exact yin-yang complements
  const direct = 1 - diff / 6;
  const complement = diff / 6;
  return Math.max(direct, complement * 0.92);
}

/**
 * Nuclear hexagram (Hu Gua) formed from inner lines 2,3,4 (lower) and 3,4,5 (upper).
 * Used across all dimensions for internal activation dynamics without losing original identity.
 */
export function getNuclearBits(bits) {
  const l2 = (bits >> 1) & 1;
  const l3 = (bits >> 2) & 1;
  const l4 = (bits >> 3) & 1;
  const l5 = (bits >> 4) & 1;
  return (l5 << 5) | (l4 << 4) | (l3 << 3) | (l4 << 2) | (l3 << 1) | l2;
}

/**
 * Bitwise Yin/Yang complement (Cuo Gua): invert(invert(x)) === x
 */
export function invertHexagramBits(bits) {
  return (~bits) & 63;
}

/**
 * 6-line vertical reversal (Zong Gua): reverse(reverse(x)) === x
 */
export function reverseHexagramBits(bits) {
  let out = 0;
  for (let i = 0; i < 6; i++) {
    if ((bits >> i) & 1) {
      out |= 1 << (5 - i);
    }
  }
  return out & 63;
}

/**
 * Compute the complete 16-element Nuclear Core set (image of getNuclearBits over all 64 primitives)
 * and analyze any hexagram's internal convergence to the 4 attractors:
 *   - H#1 (Qian, 111111): Stable fixed point
 *   - H#2 (Kun, 000000): Stable fixed point
 *   - H#63 (Ji Ji, 010101): Alternating 2-cycle with H#64
 *   - H#64 (Wei Ji, 101010): Alternating 2-cycle with H#63
 */
export const NUCLEAR_16_BITS = Array.from(
  new Set(Array.from({ length: 64 }, (_, b) => getNuclearBits(b)))
).sort((a, b) => a - b);

export function analyzeNuclearChain(bits) {
  const b0 = bits & 63;
  const b1 = getNuclearBits(b0);
  const b2 = getNuclearBits(b1);
  const h0 = getHexagramByBits(b0);
  const h1 = getHexagramByBits(b1);
  const h2 = getHexagramByBits(b2);

  const isStable = b2 === 0b111111 || b2 === 0b000000;
  const attractorClass = isStable ? 'stable' : 'alternating';
  const convergenceSteps = b0 === b1 ? 0 : b1 === b2 ? 1 : 2;

  return {
    originalBits: b0,
    originalNumber: h0.number,
    nuclear1Bits: b1,
    nuclear1Number: h1.number,
    nuclear1Unicode: h1.unicode,
    nuclear1Name: h1.name,
    nuclear2Bits: b2,
    nuclear2Number: h2.number,
    nuclear2Unicode: h2.unicode,
    nuclear2Name: h2.name,
    attractorClass, // 'stable' (H#1, H#2) | 'alternating' (H#63 <-> H#64)
    isInNuclear16: NUCLEAR_16_BITS.includes(b0),
    convergenceSteps,
  };
}

