/**
 * Compositional Genetic Programming (GP) RGB Expression Trees
 *
 * Adapted computationally from "A Swarm Art Based on Evolvable Boids with Genetic Programming"
 * (three independent executable expression trees for Red, Green, and Blue channels).
 *
 * Color emerges from executable primitive expressions evaluated over:
 *   - Spatial & surface geometry (x, y, z, nx, ny, nz, distOrigin)
 *   - I Ching genotype primitives (yangRatio, symmetry, complexity, baseNorm, toneNorm, colorNorm)
 *   - Developmental state (depth, morphogenA, morphogenB, strain, age)
 *   - Optional reference-guided target channels (refR, refG, refB)
 */

const UNARY_OPS = ['sin', 'cos', 'abs', 'sq', 'inv', 'tanh'];
const BINARY_OPS = ['add', 'sub', 'mul', 'avg', 'max', 'min', 'mod', 'wave'];
const TERMINALS = [
  'x', 'y', 'z',
  'nx', 'ny', 'nz',
  'yangRatio', 'symmetry', 'complexity',
  'depth', 'morphA', 'morphB', 'strain',
  'dist', 'baseNorm', 'toneNorm', 'colorNorm',
];

function createLocalRng(seed) {
  let a = (seed >>> 0) || 1337;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a random/seeded GP expression AST node of depth <= maxDepth
 */
function buildTree(rng, maxDepth, preferredTerminals = TERMINALS, biasConst = 0.5) {
  if (maxDepth <= 0 || (maxDepth === 1 && rng() < 0.35)) {
    if (rng() < 0.24) {
      const val = Number((biasConst * 0.5 + (rng() * 1.4 - 0.3)).toFixed(3));
      return { kind: 'const', value: val };
    }
    const pool = rng() < 0.7 ? preferredTerminals : TERMINALS;
    const name = pool[Math.floor(rng() * pool.length)];
    return { kind: 'var', name };
  }

  if (rng() < 0.36) {
    const op = UNARY_OPS[Math.floor(rng() * UNARY_OPS.length)];
    return {
      kind: 'unary',
      op,
      a: buildTree(rng, maxDepth - 1, preferredTerminals, biasConst),
    };
  }

  const op = BINARY_OPS[Math.floor(rng() * BINARY_OPS.length)];
  return {
    kind: 'binary',
    op,
    a: buildTree(rng, maxDepth - 1, preferredTerminals, biasConst),
    b: buildTree(rng, maxDepth - 1, preferredTerminals, biasConst),
  };
}

/**
 * Evaluate a single GP expression AST node in pure JS (fast, NaN-safe, zero allocations).
 */
export function evaluateGPNodes(node, ctx) {
  if (!node) return 0.5;
  if (node.kind === 'const') return node.value;
  if (node.kind === 'var') {
    const v = ctx[node.name];
    return v !== undefined ? v : 0.5;
  }
  if (node.kind === 'unary') {
    const a = evaluateGPNodes(node.a, ctx);
    switch (node.op) {
      case 'sin': return Math.sin(a * Math.PI);
      case 'cos': return Math.cos(a * Math.PI);
      case 'abs': return Math.abs(a);
      case 'sq': return a * a;
      case 'inv': return 1 - a;
      case 'tanh': return Math.tanh(a);
      default: return a;
    }
  }
  if (node.kind === 'binary') {
    const a = evaluateGPNodes(node.a, ctx);
    const b = evaluateGPNodes(node.b, ctx);
    switch (node.op) {
      case 'add': return a + b;
      case 'sub': return a - b;
      case 'mul': return a * b;
      case 'avg': return (a + b) * 0.5;
      case 'max': return a > b ? a : b;
      case 'min': return a < b ? a : b;
      case 'mod': return ((a % (Math.abs(b) + 0.35)) + 1) % 1;
      case 'wave': return 0.5 + 0.5 * Math.sin((a * 2.2 + b * 1.7) * Math.PI);
      default: return (a + b) * 0.5;
    }
  }
  return 0.5;
}

/**
 * Normalize raw tree output smoothly into [0.06, 0.96] physical albedo range
 * so surfaces retain realistic tonal contrast and never clip to flat black/white.
 */
function toChannel(raw) {
  if (!Number.isFinite(raw)) return 0.5;
  // Smooth folding via sigmoid-wave keeps organic gradients responsive to spatial variation
  const s = 0.5 + 0.5 * Math.tanh(raw * 0.85);
  return Math.max(0.06, Math.min(0.95, s));
}

/**
 * Create a 3-tree GP RGB Color Genome seeded strictly from I Ching hexagram bits,
 * canonical address substructure (Color/Tone/Base), and archetype optical character.
 */
export function createGPColorGenome(hexBits, canonicalAddr, seed = 101, targetPaletteHint = null) {
  const mixedSeed =
    ((seed * 73856093) ^
      ((hexBits + 1) * 19349663) ^
      ((canonicalAddr?.color || 1) * 83492791) ^
      ((canonicalAddr?.tone || 1) * 2654435761)) >>> 0;

  const rng = createLocalRng(mixedSeed);

  // Domain-meaningful terminal subsets biased by channel physics (warmth/growth/depth/normals)
  const rBias = targetPaletteHint ? targetPaletteHint[0] : 0.35 + ((hexBits & 7) / 7) * 0.55;
  const gBias = targetPaletteHint ? targetPaletteHint[1] : 0.32 + (((hexBits >> 2) & 7) / 7) * 0.55;
  const bBias = targetPaletteHint ? targetPaletteHint[2] : 0.28 + (((hexBits >> 3) & 7) / 7) * 0.55;

  const treeR = {
    kind: 'binary',
    op: 'avg',
    a: { kind: 'const', value: Number(((rBias - 0.5) * 1.9).toFixed(3)) },
    b: buildTree(rng, 2, ['y', 'morphA', 'yangRatio', 'ny', 'depth', 'strain', 'colorNorm'], rBias),
  };

  const treeG = {
    kind: 'binary',
    op: 'avg',
    a: { kind: 'const', value: Number(((gBias - 0.5) * 1.9).toFixed(3)) },
    b: buildTree(rng, 2, ['morphB', 'depth', 'symmetry', 'ny', 'x', 'toneNorm', 'dist'], gBias),
  };

  const treeB = {
    kind: 'binary',
    op: 'avg',
    a: { kind: 'const', value: Number(((bBias - 0.5) * 1.9).toFixed(3)) },
    b: buildTree(rng, 2, ['nz', 'complexity', 'baseNorm', 'z', 'dist', 'morphA', 'strain'], bBias),
  };

  return {
    id: `gp-${mixedSeed.toString(16).slice(0, 6)}`,
    generation: 1,
    trees: { r: treeR, g: treeG, b: treeB },
  };
}

/**
 * Evaluate all 3 GP RGB trees for a surface point + developmental context.
 * Returns normalized [r, g, b] in [0..1].
 */
export function evaluateGPColor(genome, ctx, referenceTarget = null) {
  if (!genome || !genome.trees) return [0.55, 0.58, 0.62];
  let r = toChannel(evaluateGPNodes(genome.trees.r, ctx));
  let g = toChannel(evaluateGPNodes(genome.trees.g, ctx));
  let b = toChannel(evaluateGPNodes(genome.trees.b, ctx));

  // Optional reference-guided optical coupling (blended with GP modulation, not blind copy)
  if (referenceTarget && referenceTarget.enabled && referenceTarget.rgb) {
    const strength = referenceTarget.strength ?? 0.65;
    const mod = 0.72 + (r - 0.5) * 0.35 + (ctx.ny ?? 0) * 0.14;
    r = Math.max(0.05, Math.min(0.96, r * (1 - strength) + referenceTarget.rgb[0] * mod * strength));
    g = Math.max(0.05, Math.min(0.96, g * (1 - strength) + referenceTarget.rgb[1] * mod * strength));
    b = Math.max(0.05, Math.min(0.96, b * (1 - strength) + referenceTarget.rgb[2] * mod * strength));
  }

  return [r, g, b];
}

export function cloneGPNodes(node) {
  if (!node) return null;
  if (node.kind === 'const') return { kind: 'const', value: node.value };
  if (node.kind === 'var') return { kind: 'var', name: node.name };
  if (node.kind === 'unary') return { kind: 'unary', op: node.op, a: cloneGPNodes(node.a) };
  return {
    kind: 'binary',
    op: node.op,
    a: cloneGPNodes(node.a),
    b: cloneGPNodes(node.b),
  };
}

export function cloneGPColorGenome(genome) {
  return {
    id: genome.id,
    generation: genome.generation,
    trees: {
      r: cloneGPNodes(genome.trees.r),
      g: cloneGPNodes(genome.trees.g),
      b: cloneGPNodes(genome.trees.b),
    },
  };
}

function mutateSingleTree(node, rng, depth = 0) {
  const copy = cloneGPNodes(node);
  if (rng() < 0.28 || depth >= 3) {
    if (copy.kind === 'const') {
      copy.value = Number(Math.max(-1.8, Math.min(1.8, copy.value + (rng() - 0.5) * 0.75)).toFixed(3));
      return copy;
    }
    if (copy.kind === 'var') {
      copy.name = TERMINALS[Math.floor(rng() * TERMINALS.length)];
      return copy;
    }
    if (copy.kind === 'unary') {
      copy.op = UNARY_OPS[Math.floor(rng() * UNARY_OPS.length)];
      return copy;
    }
    if (copy.kind === 'binary') {
      if (rng() < 0.5) {
        copy.op = BINARY_OPS[Math.floor(rng() * BINARY_OPS.length)];
      } else {
        copy.b = buildTree(rng, 1, TERMINALS, rng());
      }
      return copy;
    }
  }
  if (copy.kind === 'unary') {
    copy.a = mutateSingleTree(copy.a, rng, depth + 1);
  } else if (copy.kind === 'binary') {
    if (rng() < 0.5) copy.a = mutateSingleTree(copy.a, rng, depth + 1);
    else copy.b = mutateSingleTree(copy.b, rng, depth + 1);
  }
  return copy;
}

/**
 * Mutate a 3-tree GP RGB genome deterministically using an I Ching hexagram seed.
 */
export function mutateGPColorGenome(genome, seed) {
  const rng = createLocalRng(seed);
  const next = cloneGPColorGenome(genome);
  next.generation += 1;
  next.trees.r = mutateSingleTree(next.trees.r, rng);
  next.trees.g = mutateSingleTree(next.trees.g, rng);
  next.trees.b = mutateSingleTree(next.trees.b, rng);
  return next;
}

/**
 * Crossover two GP RGB genomes when two developing substructures exchange information.
 */
export function crossoverGPColorGenomes(genomeA, genomeB, seed) {
  const rng = createLocalRng(seed);
  const child = cloneGPColorGenome(genomeA);
  child.generation = Math.max(genomeA.generation, genomeB.generation) + 1;
  if (rng() < 0.5 && child.trees.r.kind === 'binary' && genomeB.trees.r.kind === 'binary') {
    child.trees.r.b = cloneGPNodes(genomeB.trees.r.b);
  }
  if (rng() < 0.5 && child.trees.g.kind === 'binary' && genomeB.trees.g.kind === 'binary') {
    child.trees.g.b = cloneGPNodes(genomeB.trees.g.b);
  }
  if (rng() < 0.5 && child.trees.b.kind === 'binary' && genomeB.trees.b.kind === 'binary') {
    child.trees.b.b = cloneGPNodes(genomeB.trees.b.b);
  }
  return child;
}

/**
 * Optional Reference-Guided GP Evolution:
 * Runs local tournament hill-climbing on the 3 GP RGB trees to align average surface color
 * toward a target reference RGB sampled from a user-provided image or palette,
 * while preserving structural spatial variation from the tree terminals.
 */
export function evolveGPColorTowardReference(genome, targetRgb, sampleCtx, seed = 9001, iterations = 18) {
  let best = cloneGPColorGenome(genome);
  const score = (g) => {
    const out = evaluateGPColor(g, sampleCtx, null);
    const dr = out[0] - targetRgb[0];
    const dg = out[1] - targetRgb[1];
    const db = out[2] - targetRgb[2];
    return dr * dr + dg * dg + db * db;
  };
  let bestErr = score(best);
  for (let i = 0; i < iterations; i++) {
    const candidate = mutateGPColorGenome(best, seed + i * 7919);
    const err = score(candidate);
    if (err < bestErr) {
      best = candidate;
      bestErr = err;
    }
  }
  return { genome: best, error: bestErr };
}

/**
 * Pretty-print a GP expression tree into compact readable symbolic notation for the Inspector.
 */
export function formatGPTree(node, maxLen = 58) {
  if (!node) return '0.5';
  let str = '';
  if (node.kind === 'const') str = String(node.value);
  else if (node.kind === 'var') str = node.name;
  else if (node.kind === 'unary') str = `${node.op}(${formatGPTree(node.a, 40)})`;
  else if (node.kind === 'binary') str = `${node.op}(${formatGPTree(node.a, 28)}, ${formatGPTree(node.b, 28)})`;
  return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
}
