/**
 * HexaSwarm Factory, Store & Unit Mechanic Lab Core (Isomorphic: Node Backend + Browser)
 *
 * Lets builders browse, fork, compose, deploy, and A/B test diverse swarm architectures:
 *   - Pure JavaScript swarms (straight 6-bit Boolean vectors, 5D video makers, Klein/MESSY)
 *   - Gemini-driven swarms (server-side gemini-4-hydrogen rule architect & lab analyst)
 *   - Hybrid swarms (pure JS deterministic physics + Gemini mechanic critique & evolution)
 *
 * Every Lab trial runs actual HexaSwarm engines (GenotypicSwarmRuntime, Klein ATO,
 * NativeBarDotHold, Tzolk'in damping, Ternary/Nuclear activation, AUTOLING, MESSY)
 * over identical deterministic seeds to measure real quantitative outcomes.
 */

import { getHexagramByBits } from './iching.js';
import {
  applyATO,
  AutoLingLearner,
  CommunityRuleDrift,
  extractATO,
  locateHexagramInHouse,
} from './kleinPrimitives.js';
import {
  NativeBarDotHold,
  selectByTraceBack,
  selectByWeightedRandom,
} from './transition.js';
import { DualKnowingUnit } from './knowing.js';
import { evaluateContextualActivation } from './activationSelection.js';
import { MessySimulationEngine } from './messyEngine.js';
import { GenotypicSwarmRuntime, sanitizePayload } from './dualSwarmCore.js';
import { projectAllModalities } from './multimodalProjections.js';
import {
  QTable,
  SemanticStateSpace,
  clusterHexagram321,
  colourRelation,
  encodeBhantughChar,
  runNonNeuralIngestAndLearn,
  stepAllostasis,
  stepBistableMatter,
  stepBorbelySleep,
  stepContact1965Community,
  stepMorphGather,
  stepTernarySwarm,
  toBitArray,
} from './donorPrimitives.js';

export const RUNTIME_MODES = Object.freeze([
  { id: 'pure-js', label: 'Pure JavaScript', summary: 'Zero neural weights, deterministic offline execution' },
  { id: 'hybrid', label: 'Hybrid (JS + Gemini)', summary: 'Deterministic JS swarm physics + Gemini mechanic proposals' },
  { id: 'gemini', label: 'Gemini Architect', summary: 'Server-side Gemini 4 synthesizes rules & ATO operators' },
  { id: 'local-weights', label: 'Local Weights', summary: 'Open-weight models (TinyLlama, Qwen, Wan, Ditya/DiT, Chitra)' },
  { id: 'byo-ai', label: 'Bring Your Own AI', summary: 'Server-proxied Ollama, LM Studio, or OpenAI-compatible AI' },
]);

export const OUTPUT_MODALITIES = Object.freeze([
  { id: 'boolean-vectors', label: 'Boolean Vectors', targetView: 'semantic-calc' },
  { id: 'video-synth', label: 'Video Maker', targetView: 'composite' },
  { id: 'photo-synth', label: 'Photo Maker', targetView: 'composite' },
  { id: 'dual-swarm', label: 'Dual Swarm 3D', targetView: 'dual-swarm' },
  { id: '3d-morph', label: '3D Morphogenesis', targetView: 'morph-3d' },
  { id: 'acoustic-tone', label: 'Acoustic Tone', targetView: 'semantic-calc' },
]);

export const OPEN_WEIGHT_MODELS = Object.freeze([
  {
    id: 'tinyllama-1.1b',
    name: 'TinyLlama 1.1B Chat (Browser ONNX)',
    family: 'TinyLlama',
    category: 'text-rules',
    browserReady: true,
    roleLabel: 'Browser-Ready Weights (No Backend)',
    hfRepo: 'onnx-community/TinyLlama-1.1B-Chat-v1.0-ONNX',
    ggufHintRepo: 'Xenova/TinyLlama-1.1B-Chat-v1.0',
    params: '1.1B',
    approxSize: '~637 MB (ONNX q4 / GGUF)',
    formats: ['ONNX (WebGPU/WASM)', 'GGUF', 'Safetensors'],
    ollamaCmd: 'ollama pull tinyllama',
    hfCliCmd: 'huggingface-cli download onnx-community/TinyLlama-1.1B-Chat-v1.0-ONNX',
    directLinks: [
      { label: 'ONNX Browser Weights', url: 'https://huggingface.co/onnx-community/TinyLlama-1.1B-Chat-v1.0-ONNX/tree/main/onnx' },
      { label: 'Xenova Browser Repo', url: 'https://huggingface.co/Xenova/TinyLlama-1.1B-Chat-v1.0/tree/main/onnx' },
      { label: 'GGUF Weights', url: 'https://huggingface.co/TheBloke/TinyLlama-1.1B-Chat-v1.0-GGUF/tree/main' },
    ],
    summary: 'Quantized ONNX & GGUF TinyLlama weights downloadable directly from Hugging Face — compatible with browser WebGPU/WASM runtimes (no backend needed).',
  },
  {
    id: 'qwen2.5-0.5b',
    name: 'Qwen 2.5 0.5B Instruct (Browser ONNX)',
    family: 'Qwen',
    category: 'text-rules',
    browserReady: true,
    roleLabel: 'Fastest Browser-Ready Weights (No Backend)',
    hfRepo: 'onnx-community/Qwen2.5-0.5B-Instruct',
    ggufHintRepo: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF',
    params: '0.5B',
    approxSize: '~390 MB (ONNX q4)',
    formats: ['ONNX (WebGPU/WASM)', 'GGUF', 'Safetensors'],
    ollamaCmd: 'ollama pull qwen2.5:0.5b',
    hfCliCmd: 'huggingface-cli download onnx-community/Qwen2.5-0.5B-Instruct',
    directLinks: [
      { label: 'ONNX Browser Weights', url: 'https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/tree/main/onnx' },
      { label: 'GGUF Weights', url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/tree/main' },
    ],
    summary: 'Ultra-light Qwen 2.5 0.5B browser-compatible ONNX weights for fast offline downloads and client-side WebGPU/WASM execution without a backend.',
  },
  {
    id: 'qwen2.5-1.5b',
    name: 'Qwen 2.5 1.5B Instruct (Browser ONNX)',
    family: 'Qwen',
    category: 'text-rules',
    browserReady: true,
    roleLabel: 'Browser-Ready Code & Rule Weights (No Backend)',
    hfRepo: 'onnx-community/Qwen2.5-1.5B-Instruct',
    ggufHintRepo: 'Qwen/Qwen2.5-1.5B-Instruct-GGUF',
    params: '1.5B',
    approxSize: '~980 MB (ONNX q4 / GGUF)',
    formats: ['ONNX (WebGPU/WASM)', 'GGUF', 'Safetensors'],
    ollamaCmd: 'ollama pull qwen2.5:1.5b',
    hfCliCmd: 'huggingface-cli download onnx-community/Qwen2.5-1.5B-Instruct',
    directLinks: [
      { label: 'ONNX Browser Weights', url: 'https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct/tree/main/onnx' },
      { label: 'GGUF Weights', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/main' },
    ],
    summary: 'Browser-ready ONNX & GGUF Qwen 2.5 1.5B weights with strong structured JSON & JS reasoning, downloadable straight from Hugging Face.',
  },
  {
    id: 'wan2.1-t2v-1.3b',
    name: 'Wan 2.1 T2V 1.3B',
    family: 'Wan',
    category: 'video',
    browserReady: false,
    roleLabel: 'Local Video Maker Weights',
    hfRepo: 'Wan-AI/Wan2.1-T2V-1.3B',
    ggufHintRepo: 'Wan-AI/Wan2.1-T2V-1.3B',
    params: '1.3B',
    approxSize: '~2.8 GB (FP8 / BF16)',
    formats: ['Safetensors', 'Diffusers'],
    ollamaCmd: 'comfyui / diffusers (WanPipeline)',
    hfCliCmd: 'huggingface-cli download Wan-AI/Wan2.1-T2V-1.3B',
    directLinks: [
      { label: 'Download Weights (HF)', url: 'https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B/tree/main' },
    ],
    summary: 'Open-weights local Text/Image-to-Video Diffusion Transformer runnable on consumer GPUs (8 GB+ VRAM).',
  },
  {
    id: 'chitra-tiny-212m',
    name: 'Chitra Tiny (212M)',
    family: 'Chitra',
    category: 'photo',
    browserReady: false,
    roleLabel: 'Local Photo Maker Weights',
    hfRepo: 'udgamlabs/Chitra-Tiny',
    ggufHintRepo: 'udgamlabs/Chitra-Tiny',
    params: '212M',
    approxSize: '~850 MB (Safetensors)',
    formats: ['Safetensors', 'Diffusers'],
    ollamaCmd: 'diffusers / local python runner',
    hfCliCmd: 'huggingface-cli download udgamlabs/Chitra-Tiny',
    directLinks: [
      { label: 'Download Weights (HF)', url: 'https://huggingface.co/udgamlabs/Chitra-Tiny/tree/main' },
    ],
    summary: 'Lightweight 212M open-weights CC0 Diffusion Transformer trained from scratch for local photo generation.',
  },
  {
    id: 'ditya-dit-custom',
    name: 'Ditya / TinyDiT Photo & Motion',
    family: 'Ditya / DiT',
    category: 'photo-video',
    browserReady: false,
    roleLabel: 'Custom DiT / Ditya Checkpoint Slot',
    hfRepo: 'facebook/DiT-XL-2-256',
    ggufHintRepo: 'facebook/DiT-XL-2-256',
    params: 'Custom / 675M',
    approxSize: 'Varies by checkpoint',
    formats: ['Safetensors', 'ONNX', 'GGUF'],
    ollamaCmd: 'Mount local .safetensors / custom HF repo',
    hfCliCmd: 'huggingface-cli download facebook/DiT-XL-2-256',
    directLinks: [
      { label: 'DiT-XL Weights (HF)', url: 'https://huggingface.co/facebook/DiT-XL-2-256/tree/main' },
    ],
    summary: 'Bind your own Ditya or Diffusion Transformer (DiT / TinyDiT) Hugging Face repo or local checkpoint file for photo & video conditioning.',
  },
]);

export const SELECTION_MECHANICS = Object.freeze([
  { id: 'traceback-promise', label: 'Trace-Back Promise (+b/-b)' },
  { id: 'klein-eight-house', label: 'Klein Eight-House ATO' },
  { id: 'weighted-tzolkin', label: 'Tzolk’in Damped w/(1+r)' },
  { id: 'bar-dot-hold', label: 'Maya Bar-and-Dot Hold' },
  { id: 'ternary-nuclear', label: 'Ternary STI + Nuclear 16' },
  { id: 'donor-ternary-charge', label: 'Synthia Ternary Charge (+/0/-)' },
  { id: 'donor-qlearn-policy', label: 'Synthia Q-Learning (Non-Neural)' },
  { id: 'donor-morphmatter-ising', label: 'Synthia MorphMatter (1-Bit + Ising)' },
  { id: 'donor-bhantugh-opcode', label: 'Synthia BHANTUGH ASCII Opcodes' },
]);

export const MEMORY_MECHANICS = Object.freeze([
  { id: 'dual-occupied-completed', label: 'Dual Occupied / Completed' },
  { id: 'messy-metacompiler', label: 'MESSY Meta-Compiler (TR #272)' },
  { id: 'autoling-informant', label: 'AUTOLING Induction + Recycle' },
  { id: 'diachronic-drift', label: 'Klein 1966 Diachronic Drift' },
  { id: 'donor-fpgrowth-reading', label: 'Synthia FP-Growth + AUTOLING Reading' },
  { id: 'donor-being-physiology', label: 'Synthia Being Physiology + Contact 1965' },
  { id: 'donor-nucleotide-space', label: 'Synthia Nucleotide StateSpace + Resonance' },
]);

const VALID_RUNTIME = new Set(RUNTIME_MODES.map((m) => m.id));
const VALID_MODALITY = new Set(OUTPUT_MODALITIES.map((m) => m.id));
const VALID_SELECTION = new Set(SELECTION_MECHANICS.map((m) => m.id));
const VALID_MEMORY = new Set(MEMORY_MECHANICS.map((m) => m.id));

export const STARTER_STORE_BLUEPRINTS = Object.freeze([
  {
    id: 'bp-boolean-lattice',
    name: 'Boolean Vector Lattice',
    tagline: 'Straight 6-bit Boolean vectors with Klein Eight-House strong equivalence.',
    runtimeMode: 'pure-js',
    modality: 'boolean-vectors',
    selectionMechanic: 'klein-eight-house',
    memoryMechanic: 'dual-occupied-completed',
    seedBits: 0b101110,
    atoMask: '110101',
    unitCount: 24,
    symmetryFold: 4,
    coupling: 0.72,
    mutationRate: 0.22,
    dampingStrength: 0.78,
    branchAngleRad: 0.62,
    stepLength: 0.58,
    geminiRole: 'none',
    builtIn: true,
  },
  {
    id: 'bp-video-maker-5d',
    name: '5D Spacetime Video Maker',
    tagline: 'Coupled harmonic oscillator field with live GP RGB synthesis, PNG photo capture, and WebM recording.',
    runtimeMode: 'pure-js',
    modality: 'video-synth',
    selectionMechanic: 'weighted-tzolkin',
    memoryMechanic: 'dual-occupied-completed',
    seedBits: 0b110011,
    atoMask: '101110',
    unitCount: 18,
    symmetryFold: 3,
    coupling: 0.66,
    mutationRate: 0.34,
    dampingStrength: 0.64,
    branchAngleRad: 0.76,
    stepLength: 0.64,
    geminiRole: 'none',
    builtIn: true,
  },
  {
    id: 'bp-local-wan-chitra-studio',
    name: 'Wan + Chitra Local Media Swarm',
    tagline: 'Binds HexaSwarm hexagram seeds & GP palettes to local Wan 2.1 video & Chitra photo open weights.',
    runtimeMode: 'local-weights',
    modality: 'photo-synth',
    selectionMechanic: 'bar-dot-hold',
    memoryMechanic: 'dual-occupied-completed',
    seedBits: 0b101011,
    atoMask: '110110',
    unitCount: 20,
    symmetryFold: 4,
    coupling: 0.68,
    mutationRate: 0.24,
    dampingStrength: 0.74,
    branchAngleRad: 0.66,
    stepLength: 0.6,
    geminiRole: 'none',
    localModelId: 'wan2.1-t2v-1.3b',
    builtIn: true,
  },
  {
    id: 'bp-messy-colony',
    name: 'Klein-MESSY Autonomous Colony',
    tagline: 'Isolated agent sub-universes compiling semantic triples into executable rules at runtime.',
    runtimeMode: 'pure-js',
    modality: 'dual-swarm',
    selectionMechanic: 'traceback-promise',
    memoryMechanic: 'messy-metacompiler',
    seedBits: 0b010111,
    atoMask: '111011',
    unitCount: 16,
    symmetryFold: 3,
    coupling: 0.8,
    mutationRate: 0.18,
    dampingStrength: 0.85,
    branchAngleRad: 0.68,
    stepLength: 0.6,
    geminiRole: 'none',
    builtIn: true,
  },
  {
    id: 'bp-gemini-rule-architect',
    name: 'Gemini Rule Architect Swarm',
    tagline: 'Uses Gemini 4 to translate plain-English behavioral goals into structured Klein ATO & swarm rules.',
    runtimeMode: 'gemini',
    modality: 'dual-swarm',
    selectionMechanic: 'bar-dot-hold',
    memoryMechanic: 'messy-metacompiler',
    seedBits: 0b111001,
    atoMask: '101011',
    unitCount: 20,
    symmetryFold: 4,
    coupling: 0.7,
    mutationRate: 0.28,
    dampingStrength: 0.72,
    branchAngleRad: 0.74,
    stepLength: 0.62,
    geminiRole: 'rule-architect',
    builtIn: true,
  },
  {
    id: 'bp-byo-qwen-swarm',
    name: 'BYO Qwen / TinyLlama Swarm',
    tagline: 'Connects to your own local Ollama, LM Studio, or OpenAI-compatible Qwen/TinyLlama server.',
    runtimeMode: 'byo-ai',
    modality: 'boolean-vectors',
    selectionMechanic: 'ternary-nuclear',
    memoryMechanic: 'autoling-informant',
    seedBits: 0b011101,
    atoMask: '101101',
    unitCount: 16,
    symmetryFold: 3,
    coupling: 0.64,
    mutationRate: 0.26,
    dampingStrength: 0.71,
    branchAngleRad: 0.64,
    stepLength: 0.58,
    geminiRole: 'none',
    localModelId: 'qwen2.5-1.5b',
    builtIn: true,
  },
  {
    id: 'bp-hybrid-biomorph',
    name: 'Hybrid Bio-Morph Studio',
    tagline: 'Pure JS 3D SDF morphogenesis and Ternary Nuclear selection paired with Gemini Lab critique.',
    runtimeMode: 'hybrid',
    modality: '3d-morph',
    selectionMechanic: 'ternary-nuclear',
    memoryMechanic: 'diachronic-drift',
    seedBits: 0b100110,
    atoMask: '110011',
    unitCount: 14,
    symmetryFold: 3,
    coupling: 0.62,
    mutationRate: 0.25,
    dampingStrength: 0.7,
    branchAngleRad: 0.7,
    stepLength: 0.65,
    geminiRole: 'critic-evaluator',
    builtIn: true,
  },
  {
    id: 'bp-autoling-acoustic',
    name: 'AUTOLING Grammar & Tone Swarm',
    tagline: 'Non-neural motif induction with informant recycle driving 6-line rhythmic Tone acoustics.',
    runtimeMode: 'pure-js',
    modality: 'acoustic-tone',
    selectionMechanic: 'bar-dot-hold',
    memoryMechanic: 'autoling-informant',
    seedBits: 0b001101,
    atoMask: '011101',
    unitCount: 12,
    symmetryFold: 2,
    coupling: 0.58,
    mutationRate: 0.3,
    dampingStrength: 0.76,
    branchAngleRad: 0.55,
    stepLength: 0.52,
    geminiRole: 'none',
    builtIn: true,
  },
  {
    id: 'bp-donor-synthia-nonneural-learner',
    name: 'Synthia Non-Neural Learner (Q-Learn + FP-Growth)',
    tagline: 'Extracted from synthia-lean-v64: tabular Q-Learning + FP-Growth association rules + AUTOLING distributional reading.',
    runtimeMode: 'pure-js',
    modality: 'boolean-vectors',
    selectionMechanic: 'donor-qlearn-policy',
    memoryMechanic: 'donor-fpgrowth-reading',
    seedBits: 0b101100,
    atoMask: '110110',
    unitCount: 20,
    symmetryFold: 3,
    coupling: 0.7,
    mutationRate: 0.2,
    dampingStrength: 0.78,
    branchAngleRad: 0.64,
    stepLength: 0.58,
    geminiRole: 'none',
    builtIn: true,
    sourceMeta: {
      origin: 'donor-archive',
      owner: 'justappgrabbin',
      repo: 'Generative-reality',
      path: 'donors/synthia-lean-v64/synthia/{qlearn,fpgrowth,reading}.js',
      url: 'https://github.com/justappgrabbin/Generative-reality/tree/main/donors/synthia-lean-v64',
      detectedSignals: ['Non-Neural Q-Learning', 'FP-Growth Rules', 'AUTOLING Reading'],
    },
  },
  {
    id: 'bp-donor-synthia-ternary-321',
    name: 'Synthia Ternary Charge & 3-2-1 Lo Shu',
    tagline: 'Extracted from synthia-lean-v64 kernel: +/0/- partner-line charge (Klein Table 2) + 3-2-1 Klein-4 clustering on Lo Shu.',
    runtimeMode: 'pure-js',
    modality: 'dual-swarm',
    selectionMechanic: 'donor-ternary-charge',
    memoryMechanic: 'donor-nucleotide-space',
    seedBits: 0b111010,
    atoMask: '101101',
    unitCount: 24,
    symmetryFold: 4,
    coupling: 0.74,
    mutationRate: 0.22,
    dampingStrength: 0.8,
    branchAngleRad: 0.7,
    stepLength: 0.6,
    geminiRole: 'none',
    builtIn: true,
    sourceMeta: {
      origin: 'donor-archive',
      owner: 'justappgrabbin',
      repo: 'Generative-reality',
      path: 'donors/synthia-lean-v64/synthia/kernel/{ternary,cluster321,loshu,klein4}.js',
      url: 'https://github.com/justappgrabbin/Generative-reality/tree/main/donors/synthia-lean-v64',
      detectedSignals: ['Ternary +/0/- Charge', '3-2-1 Klein-4 Cluster', 'Lo Shu Topology'],
    },
  },
  {
    id: 'bp-donor-synthia-morphmatter',
    name: 'Synthia MorphMatter (1-Bit Sight + Ising)',
    tagline: 'Extracted from synthia-lean-v64 morphmatter.js: Gauci 1-bit line-of-sight aggregation + bistable Ising programmable matter.',
    runtimeMode: 'pure-js',
    modality: '3d-morph',
    selectionMechanic: 'donor-morphmatter-ising',
    memoryMechanic: 'donor-being-physiology',
    seedBits: 0b011011,
    atoMask: '110011',
    unitCount: 18,
    symmetryFold: 3,
    coupling: 0.68,
    mutationRate: 0.24,
    dampingStrength: 0.74,
    branchAngleRad: 0.68,
    stepLength: 0.62,
    geminiRole: 'none',
    builtIn: true,
    sourceMeta: {
      origin: 'donor-archive',
      owner: 'justappgrabbin',
      repo: 'Generative-reality',
      path: 'donors/synthia-lean-v64/synthia/{morphmatter,beings/*}.js',
      url: 'https://github.com/justappgrabbin/Generative-reality/tree/main/donors/synthia-lean-v64',
      detectedSignals: ['1-Bit Sight Gather', 'Bistable Ising Matter', 'Allostasis & Borbely Sleep'],
    },
  },
  {
    id: 'bp-donor-primitive-bhantugh',
    name: 'Synthia Primitive BHANTUGH Opcodes',
    tagline: 'Extracted from synthia-r65.2-primitive: 8-layer BHANTUGH encoding, ASCII behavioral opcodes (attract/orbit/spiral/flock) & Resonance.',
    runtimeMode: 'pure-js',
    modality: 'video-synth',
    selectionMechanic: 'donor-bhantugh-opcode',
    memoryMechanic: 'donor-nucleotide-space',
    seedBits: 0b100101,
    atoMask: '011110',
    unitCount: 22,
    symmetryFold: 6,
    coupling: 0.76,
    mutationRate: 0.26,
    dampingStrength: 0.72,
    branchAngleRad: 0.74,
    stepLength: 0.56,
    geminiRole: 'none',
    builtIn: true,
    sourceMeta: {
      origin: 'donor-archive',
      owner: 'justappgrabbin',
      repo: 'Generative-reality',
      path: 'donors/synthia-r65.2-primitive/{bhantugh_ops,encoding,statespace}.js',
      url: 'https://github.com/justappgrabbin/Generative-reality/tree/main/donors/synthia-r65.2-primitive',
      detectedSignals: ['BHANTUGH 8-Layer', 'ASCII Opcodes', 'Nucleotide StateSpace'],
    },
  },
  {
    id: 'bp-donor-synthia-beings-contact',
    name: 'Synthia Being Physiology + Contact 1965',
    tagline: 'Extracted from synthia-lean-v64: Allostasis wear, Borbely two-process sleep, Dunbar social layers, Theory-of-Mind & Klein 1965 contact grammar.',
    runtimeMode: 'pure-js',
    modality: 'dual-swarm',
    selectionMechanic: 'donor-ternary-charge',
    memoryMechanic: 'donor-being-physiology',
    seedBits: 0b010110,
    atoMask: '101011',
    unitCount: 16,
    symmetryFold: 4,
    coupling: 0.65,
    mutationRate: 0.19,
    dampingStrength: 0.82,
    branchAngleRad: 0.62,
    stepLength: 0.58,
    geminiRole: 'none',
    builtIn: true,
    sourceMeta: {
      origin: 'donor-archive',
      owner: 'justappgrabbin',
      repo: 'Generative-reality',
      path: 'donors/synthia-lean-v64/synthia/{beings/*,kernel/contact1965.js}',
      url: 'https://github.com/justappgrabbin/Generative-reality/tree/main/donors/synthia-lean-v64',
      detectedSignals: ['Allostasis + Sleep', 'Dunbar + ToM', 'Klein 1965 Contact'],
    },
  },
]);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeBitMask(maskStr) {
  const s = String(maskStr || '110101').replace(/[^01]/g, '');
  if (s.length === 6) return s;
  return s.padStart(6, '1').slice(-6);
}

export function validateBlueprint(rawInput) {
  const raw = sanitizePayload(rawInput || {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('INVALID_BLUEPRINT_OBJECT');
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 64).replace(/[^A-Za-z0-9_-]/g, '-')
      : `bp-custom-${Date.now().toString(36)}`;
  const name =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 72)
      : 'Untitled Swarm Unit';
  const tagline =
    typeof raw.tagline === 'string' ? raw.tagline.trim().slice(0, 180) : 'Custom modular swarm blueprint.';

  const runtimeMode = VALID_RUNTIME.has(raw.runtimeMode) ? raw.runtimeMode : 'pure-js';
  const modality = VALID_MODALITY.has(raw.modality) ? raw.modality : 'dual-swarm';
  const selectionMechanic = VALID_SELECTION.has(raw.selectionMechanic) ? raw.selectionMechanic : 'weighted-tzolkin';
  const memoryMechanic = VALID_MEMORY.has(raw.memoryMechanic) ? raw.memoryMechanic : 'dual-occupied-completed';

  let sourceMeta = null;
  if (raw.sourceMeta && typeof raw.sourceMeta === 'object' && !Array.isArray(raw.sourceMeta)) {
    const sm = raw.sourceMeta;
    const rawUrl = typeof sm.url === 'string' ? sm.url.trim().slice(0, 260) : '';
    const safeUrl = /^https:\/\/(github\.com|raw\.githubusercontent\.com)\//.test(rawUrl) ? rawUrl : '';
    sourceMeta = {
      origin: typeof sm.origin === 'string' ? sm.origin.slice(0, 32) : 'custom',
      owner: typeof sm.owner === 'string' ? sm.owner.slice(0, 64) : '',
      repo: typeof sm.repo === 'string' ? sm.repo.slice(0, 100) : '',
      path: typeof sm.path === 'string' ? sm.path.slice(0, 200) : '',
      url: safeUrl,
      lineCount: clamp(Math.floor(Number(sm.lineCount) || 0), 0, 50000),
      symbols: Array.isArray(sm.symbols)
        ? sm.symbols.filter((s) => typeof s === 'string').slice(0, 16).map((s) => s.slice(0, 48))
        : [],
      detectedSignals: Array.isArray(sm.detectedSignals)
        ? sm.detectedSignals.filter((s) => typeof s === 'string').slice(0, 10).map((s) => s.slice(0, 40))
        : [],
      excerpt: typeof sm.excerpt === 'string' ? sm.excerpt.slice(0, 1200) : '',
    };
  }

  return {
    id,
    name,
    tagline,
    runtimeMode,
    modality,
    selectionMechanic,
    memoryMechanic,
    seedBits: clamp(Math.floor(Number(raw.seedBits ?? 46) || 0), 0, 63),
    atoMask: normalizeBitMask(raw.atoMask),
    unitCount: clamp(Math.floor(Number(raw.unitCount ?? 16) || 16), 4, 48),
    symmetryFold: clamp(Math.floor(Number(raw.symmetryFold ?? 3) || 3), 1, 6),
    coupling: Number(clamp(Number(raw.coupling ?? 0.65), 0.05, 1).toFixed(2)),
    mutationRate: Number(clamp(Number(raw.mutationRate ?? 0.25), 0.02, 1).toFixed(2)),
    dampingStrength: Number(clamp(Number(raw.dampingStrength ?? 0.7), 0, 1).toFixed(2)),
    branchAngleRad: Number(clamp(Number(raw.branchAngleRad ?? 0.68), 0.25, 1.35).toFixed(2)),
    stepLength: Number(clamp(Number(raw.stepLength ?? 0.6), 0.25, 1.1).toFixed(2)),
    geminiRole:
      runtimeMode === 'pure-js' || runtimeMode === 'local-weights' || runtimeMode === 'byo-ai'
        ? 'none'
        : raw.geminiRole === 'rule-architect' || raw.geminiRole === 'critic-evaluator'
          ? raw.geminiRole
          : 'rule-architect',
    localModelId:
      typeof raw.localModelId === 'string' && raw.localModelId.trim().length > 0
        ? raw.localModelId.trim().slice(0, 80).replace(/[^A-Za-z0-9_.:/-]/g, '')
        : '',
    builtIn: Boolean(raw.builtIn),
    ...(sourceMeta ? { sourceMeta } : {}),
  };
}

/**
 * Pure-static, zero-eval analyzer that converts any Pure JS file or snippet
 * (e.g. imported from a user's GitHub repository) into a runnable HexaSwarm
 * blueprint ready for the Factory, Store, and A/B Mechanic Lab.
 */
export function analyzePureJsSourceToBlueprint(sourceCode, meta = {}) {
  const code = String(sourceCode || '').slice(0, 120000);
  const lines = code.split(/\r?\n/);
  const lower = code.toLowerCase();

  // Extract top-level functions, classes, and exported constants without executing code
  const symbolSet = new Set();
  const symPatterns = [
    /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    /(?:export\s+)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    /export\s+(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
  ];
  for (const pat of symPatterns) {
    let m;
    while ((m = pat.exec(code)) !== null && symbolSet.size < 16) {
      symbolSet.add(m[1]);
    }
  }
  const symbols = [...symbolSet];

  // Detect authentic computational cues
  const signals = [];
  const hasBitwise = /0b[01]{4,}|&\s*63|>>|<<|\^|\bhexagram\b|\btrigram\b|\bboolean\b|\bbitmask\b/.test(lower);
  const hasKlein = /\bklein\b|\bato\b|\bxnor\b|\beight.?house\b|\banalogy\b/.test(lower);
  const hasMessy = /\bmessy\b|\btriple\b|\bsub.?universe\b|\bmeta.?compil/.test(lower);
  const hasAutoling = /\bautoling\b|\binformant\b|\bmotif\b|\bgrammar\b/.test(lower);
  const hasDrift = /\bdrift\b|\bdiachronic\b|\bgeneration\b|\bborrow/.test(lower);
  const hasVideo = /\bcanvas\b|\bgetcontext\b|\bimagedata\b|\bmediarecorder\b|\brequestanimationframe\b|\bvideo\b/.test(lower);
  const has3D = /\bthree\b|\bwebgl\b|\bsdf\b|\bmarching\b|\bvoxel\b|\bmorph\b|\bmesh\b/.test(lower);
  const hasAudio = /\baudiocontext\b|\boscillator\b|\bfrequency\b|\bwebaudio\b|\brhythm\b|\btone\b/.test(lower);
  const hasPromise = /\bpromise\b|\bpolarity\b|\btraceback\b|\btrace.?back\b|\bcausal\b/.test(lower);
  const hasTzolkin = /\btzolkin\b|\bmaya\b|\bbar.?dot\b|\bvigesimal\b|\bdamping\b/.test(lower);
  const hasTernary = /\bternary\b|\bnuclear\b|\btrit\b|\bcongruence\b/.test(lower);

  if (hasBitwise) signals.push('Bitwise / Boolean Vectors');
  if (hasKlein) signals.push('Klein ATO Algebra');
  if (hasMessy) signals.push('MESSY Semantic Triples');
  if (hasAutoling) signals.push('AUTOLING Induction');
  if (hasDrift) signals.push('Diachronic Drift');
  if (hasVideo) signals.push('Canvas / Video Field');
  if (has3D) signals.push('3D Spatial / SDF');
  if (hasAudio) signals.push('Acoustic / Tone Synth');
  if (hasPromise) signals.push('Promise / Causal Trace');
  if (hasTzolkin) signals.push('Maya / Tzolk’in Damping');
  if (hasTernary) signals.push('Ternary / Nuclear 16');
  if (signals.length === 0) signals.push('Pure JS Module');

  // Infer modality & mechanics from real code features
  let modality = 'dual-swarm';
  if (hasVideo && !has3D) modality = 'video-synth';
  else if (has3D) modality = '3d-morph';
  else if (hasAudio && !hasVideo && !has3D) modality = 'acoustic-tone';
  else if (hasBitwise || hasKlein) modality = 'boolean-vectors';

  let selectionMechanic = 'klein-eight-house';
  if (hasPromise) selectionMechanic = 'traceback-promise';
  else if (hasTernary) selectionMechanic = 'ternary-nuclear';
  else if (hasTzolkin && /\bbar.?dot\b/.test(lower)) selectionMechanic = 'bar-dot-hold';
  else if (hasTzolkin || hasVideo) selectionMechanic = 'weighted-tzolkin';
  else if (hasKlein || hasBitwise) selectionMechanic = 'klein-eight-house';

  let memoryMechanic = 'dual-occupied-completed';
  if (hasMessy) memoryMechanic = 'messy-metacompiler';
  else if (hasAutoling) memoryMechanic = 'autoling-informant';
  else if (hasDrift) memoryMechanic = 'diachronic-drift';

  // Extract 6-bit binary literals directly from source if present, else deterministic fingerprint
  const binMatches = [...code.matchAll(/0b([01]{6})\b/g)].map((m) => m[1]);
  let hash = 2166136261;
  for (let i = 0; i < Math.min(code.length, 8000); i++) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  const seedBits = binMatches[0] ? parseInt(binMatches[0], 2) & 63 : hash & 63;
  const atoMask =
    binMatches[1] ||
    (((hash >>> 6) & 63) | 0b100001).toString(2).padStart(6, '0');

  // Extract optional numeric constants if named in source
  const extractNum = (regex, lo, hi, fallback) => {
    const m = code.match(regex);
    if (!m) return fallback;
    const n = Number(m[1]);
    return Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
  };

  const coupling = extractNum(/coupling\s*[:=]\s*(0?\.\d+|1(?:\.0)?)/i, 0.05, 1, Number((0.45 + ((hash >>> 12) % 45) / 100).toFixed(2)));
  const mutationRate = extractNum(/mutation(?:Rate)?\s*[:=]\s*(0?\.\d+|1(?:\.0)?)/i, 0.02, 1, Number((0.12 + ((hash >>> 16) % 38) / 100).toFixed(2)));
  const dampingStrength = extractNum(/damping(?:Strength)?\s*[:=]\s*(0?\.\d+|1(?:\.0)?)/i, 0, 1, Number((0.55 + ((hash >>> 20) % 35) / 100).toFixed(2)));
  const symmetryFold = Math.round(extractNum(/symmetry(?:Fold)?\s*[:=]\s*(\d+)/i, 1, 6, ((hash >>> 24) % 4) + 2));
  const unitCount = Math.round(extractNum(/(?:unitCount|agentCount|population|swarmSize)\s*[:=]\s*(\d+)/i, 4, 48, clamp(Math.round(lines.length / 12) + 8, 8, 36)));

  const fileName = String(meta.path || meta.name || 'pure-js-piece.js').split('/').pop() || 'pure-js-piece.js';
  const cleanTitle = fileName
    .replace(/\.(m?js|cjs|ts|tsx|json)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 60);

  const repoLabel = meta.owner && meta.repo ? `${meta.owner}/${meta.repo}` : 'Local Pure JS';
  const tagline = `Imported from ${repoLabel} (${lines.length} lines · ${symbols.length} symbols · ${signals.slice(0, 2).join(', ')})`;

  const blueprint = validateBlueprint({
    id: `bp-gh-${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${(hash & 0xffff).toString(36)}`,
    name: meta.name || `${cleanTitle} (Pure JS)`,
    tagline,
    runtimeMode: 'pure-js',
    modality,
    selectionMechanic,
    memoryMechanic,
    seedBits,
    atoMask,
    unitCount,
    symmetryFold,
    coupling,
    mutationRate,
    dampingStrength,
    branchAngleRad: Number((0.45 + ((hash >>> 8) % 60) / 100).toFixed(2)),
    stepLength: Number((0.45 + ((hash >>> 10) % 40) / 100).toFixed(2)),
    geminiRole: 'none',
    builtIn: false,
    sourceMeta: {
      origin: meta.owner && meta.repo ? 'github-pure-js' : 'pasted-pure-js',
      owner: meta.owner || '',
      repo: meta.repo || '',
      path: meta.path || fileName,
      url: meta.url || '',
      lineCount: lines.length,
      symbols,
      detectedSignals: signals,
      excerpt: code.slice(0, 1000),
    },
  });

  return {
    blueprint,
    analysis: {
      lineCount: lines.length,
      charCount: code.length,
      symbols,
      detectedSignals: signals,
      extractedBinaryLiterals: binMatches.slice(0, 6),
    },
  };
}

function makeSeededRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Execute one real deterministic benchmark trial for a Swarm Blueprint across
 * `seeds` independent seeds x `ticks` steps + live 5D GenotypicSwarmRuntime growth/refinement.
 */
export function runSingleBlueprintTrial(rawBlueprint, { ticks = 120, seeds = 3 } = {}) {
  const bp = validateBlueprint(rawBlueprint);
  const safeTicks = clamp(Math.floor(ticks) || 120, 20, 400);
  const safeSeeds = clamp(Math.floor(seeds) || 3, 1, 6);
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const propATO = extractATO('111111', bp.atoMask, { width: 6, mode: 'equivalence' });

  let totalMoves = 0;
  let totalBackAndForth = 0;
  let totalUniqueAcrossSeeds = 0;
  let coherentBindings = 0;
  const sampleTrajectory = [];

  for (let s = 0; s < safeSeeds; s++) {
    const rng = makeSeededRng(10007 + s * 997 + bp.seedBits * 17);
    let cur = bp.seedBits;
    let prev = -1;
    const visited = new Set([cur]);
    const hold = new NativeBarDotHold();
    const knowingUnit = new DualKnowingUnit({
      occupantId: `${bp.id}-S${s}`,
      initialBits: cur,
      initialAddress: `D1:G${getHexagramByBits(cur).number}:L1:C1:T1:B1`,
      dimensionId: 'D1',
      tick: 0,
    });

    for (let step = 0; step < safeTicks; step++) {
      let next = cur;

      if (bp.selectionMechanic === 'weighted-tzolkin' || bp.selectionMechanic === 'bar-dot-hold') {
        const chosen = selectByWeightedRandom(cur, prev, rng, {
          dampingMode: bp.selectionMechanic === 'bar-dot-hold' ? 'bar-dot-hold' : 'tzolkin',
          cycleReturnCount: Math.max(1, Math.round(bp.dampingStrength * 3)),
          barDotHold: hold,
        });
        next = chosen.nextBits;
        hold.recordCompletedMove({ isReturn: next === prev, isMeaningfulReturn: false });
      } else if (bp.selectionMechanic === 'klein-eight-house') {
        // Apply Klein strong-equivalence ATO, perturbed deterministically by mutationRate
        const atoNext = applyATO(cur, propATO, { width: 6 }).bits;
        const bitFlip = rng() < bp.mutationRate ? 1 << Math.floor(rng() * 6) : 0;
        next = (atoNext ^ bitFlip) & 63;
        if (next === prev && rng() < bp.dampingStrength) {
          next = (next ^ (1 << (step % 6))) & 63;
        }
      } else if (bp.selectionMechanic === 'ternary-nuclear') {
        // Evaluate all 6 single-bit neighbors via Ternary STI + Nuclear 16 activation and pick best!
        let bestScore = -Infinity;
        let bestBits = cur;
        for (let b = 0; b < 6; b++) {
          const cand = (cur ^ (1 << b)) & 63;
          const act = evaluateContextualActivation({
            candidateBits: cand,
            dimensionId: 'D1',
            tick: step,
            contextMatchCount: cand === prev ? 0 : 2,
          });
          const dampPenalty = cand === prev ? bp.dampingStrength * 0.65 : 0;
          const jitter = rng() * bp.mutationRate * 0.4;
          const score = act.score - dampPenalty + jitter;
          if (score > bestScore) {
            bestScore = score;
            bestBits = cand;
          }
        }
        next = bestBits;
      } else if (bp.selectionMechanic === 'donor-ternary-charge') {
        const partnerBits = (cur ^ parseInt(bp.atoMask, 2)) & 63;
        const tern = stepTernarySwarm(cur, partnerBits, step, bp.dampingStrength, prev);
        next = tern.nextBits;
        if (tern.eventKind === 'harmony' || tern.eventKind === 'contact') coherentBindings += 1;
      } else if (bp.selectionMechanic === 'donor-qlearn-policy') {
        // Real non-neural tabular Q-learning online during the trial
        if (!knowingUnit._donorQ) {
          knowingUnit._donorQ = new QTable({ alpha: 0.4, gamma: 0.88, seed: 300 + s * 31 });
        }
        const actions = ['0', '1', '2', '3', '4', '5'];
        const sKey = String(cur & 7);
        const act = knowingUnit._donorQ.epsilonGreedy(sKey, actions, Math.max(0.08, bp.mutationRate * 0.8));
        next = (cur ^ (1 << Number(act))) & 63;
        const reward = next === prev ? -0.6 * bp.dampingStrength : visited.has(next) ? 0.1 : 0.85;
        knowingUnit._donorQ.update(sKey, act, reward, String(next & 7), actions);
        if (reward > 0.5) coherentBindings += 1;
      } else if (bp.selectionMechanic === 'donor-morphmatter-ising') {
        const spins = toBitArray(cur, 6).map((b) => (b ? 1 : -1));
        const fieldH = toBitArray(parseInt(bp.atoMask, 2), 6).map((b) => (b ? 0.55 : -0.55));
        const ising = stepBistableMatter(spins, fieldH, {
          J: bp.coupling,
          T: Math.max(0.15, bp.mutationRate * 2.2),
          seed: 700 + s * 101 + step,
        });
        next = ising.bits6;
        if (next === prev && rng() < bp.dampingStrength) {
          next = (next ^ (1 << (step % 6))) & 63;
        }
        if (ising.flips > 0) coherentBindings += 1;
      } else if (bp.selectionMechanic === 'donor-bhantugh-opcode') {
        const enc = encodeBhantughChar(64 + ((cur + step) & 31));
        const cl = clusterHexagram321(cur);
        const shift = enc.opcode === 'spiral' || enc.opcode === 'orbit' ? (step % 6) : (cl.emergentTrigramBits % 6);
        next = (cur ^ (1 << shift)) & 63;
        if (next === prev && rng() < bp.dampingStrength) {
          next = (next ^ (1 << ((shift + 3) % 6))) & 63;
        }
        if (enc.opcode !== 'hold') coherentBindings += 1;
      } else {
        // traceback-promise: causal chain encounter + Promise +b/-b binding
        const envBits = (cur ^ (1 << (step % 6)) ^ (rng() < bp.mutationRate ? 1 << ((step + 2) % 6) : 0)) & 63;
        const res = selectByTraceBack(
          knowingUnit,
          {
            id: `PEER-${step}`,
            bits: envBits,
            priorBits: cur,
            dimensionId: 'D2',
            provenance: [{ seq: step + 1, bits: cur }],
            acceptBody: '*',
          },
          { tick: step + 1 }
        );
        if (res.realized && typeof res.nextBits === 'number') {
          next = res.nextBits;
          coherentBindings += 1;
          knowingUnit.commitCompletedTransition({
            toBits: next,
            toAddress: `D1:G${getHexagramByBits(next).number}:L${(step % 6) + 1}:C1:T1:B1`,
            operator: res.chosenTransform?.operator || 'traceback',
            tick: step + 1,
          });
        } else {
          next = applyATO(cur, propATO, { width: 6 }).bits;
        }
      }

      totalMoves += 1;
      if (next === prev) totalBackAndForth += 1;
      visited.add(next);
      prev = cur;
      cur = next;

      if (s === 0 && sampleTrajectory.length < 36) {
        sampleTrajectory.push(cur);
      }
    }
    totalUniqueAcrossSeeds += visited.size;
  }

  // Run actual GenotypicSwarmRuntime growth + refinement configured by this blueprint!
  const rt = new GenotypicSwarmRuntime({ seed: 42064 + bp.seedBits });
  const germRule = rt.rules.get(rt.activeRuleIds[0]);
  if (germRule) {
    germRule.seedBits = bp.seedBits;
    germRule.atoMask = bp.atoMask;
    germRule.symmetryFold = bp.symmetryFold;
    germRule.branchAngleRad = bp.branchAngleRad;
    germRule.stepLength = bp.stepLength;
  }
  rt.stepGenotypeTick({ steps: Math.min(10, Math.max(4, Math.round(bp.unitCount / 3))) });
  const refineOutcome = rt.refineFormCooperatively({ steps: 5 });
  const snap = refineOutcome.snapshot;

  // Exercise configured Memory / Learning subsystem
  let memoryMetric = 0;
  if (bp.memoryMechanic === 'messy-metacompiler') {
    const messy = new MessySimulationEngine();
    messy.registerAgent({
      id: 'U1',
      bits: bp.seedBits,
      initialTriples: [{ subject: 'U1', predicate: 'EXPERIENCES', object: 'strain' }],
    });
    messy.metaCompileRuleFromTriples({
      id: 'LAB-RULE',
      whenTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
      atoMask: bp.atoMask,
      assertTriples: [{ predicate: 'STATUS', object: 'adapted' }],
      endTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
    });
    const st = messy.stepTick();
    memoryMetric = st.firedCount;
  } else if (bp.memoryMechanic === 'autoling-informant') {
    const al = new AutoLingLearner();
    const ind = al.induceRuleFromExamples('swarm_rule', 'axis aligns north bond', 'shell aligns north bond');
    memoryMetric = ind.ok ? 1 : 0;
  } else if (bp.memoryMechanic === 'diachronic-drift') {
    const dr = new CommunityRuleDrift({ seed: 1966 + bp.seedBits });
    const g3 = dr.stepGeneration();
    memoryMetric = g3.borrowedCount;
  } else if (bp.memoryMechanic === 'donor-fpgrowth-reading') {
    const corpus = sampleTrajectory
      .map((b) => {
        const hx = getHexagramByBits(b);
        return `gate ${hx.number} ${hx.lowerTrigram.name} ${hx.upperTrigram.name} ${hx.singleTitle}`;
      })
      .join('\n');
    const learned = runNonNeuralIngestAndLearn(corpus, { sourceLabel: bp.id, episodes: 36 });
    memoryMetric = learned.fpGrowth.topRules.length + learned.readReport.patternsCount;
  } else if (bp.memoryMechanic === 'donor-being-physiology') {
    const contact = stepContact1965Community(['R1', 'R2', 'R3'], 10, 1965 + bp.seedBits);
    const allo = stepAllostasis(0.2, bp.mutationRate, 15);
    const sleepS = stepBorbelySleep(0.35, false, 60);
    const gathered = stepMorphGather(
      sampleTrajectory.slice(0, 8).map((b, idx) => ({
        x: Math.cos(idx) * 0.25,
        y: Math.sin(idx) * 0.25,
        theta: (b / 64) * Math.PI * 2,
      }))
    );
    memoryMetric = contact.exchanges + gathered.sightings + (allo.band === 'resilient' && sleepS < 0.7 ? 1 : 0);
  } else if (bp.memoryMechanic === 'donor-nucleotide-space') {
    const ns = new SemanticStateSpace();
    for (let i = 0; i < Math.min(12, sampleTrajectory.length); i++) {
      const hx = getHexagramByBits(sampleTrajectory[i]);
      ns.addWord(hx.lowerTrigram.name, { gate: hx.number, dim: 'D1' });
      ns.addWord(hx.upperTrigram.name, { gate: hx.number, dim: 'D2' });
      const rel = colourRelation((hx.lowerTrigram.bits % 6) + 1, (hx.upperTrigram.bits % 6) + 1);
      ns.bond(hx.lowerTrigram.name, hx.upperTrigram.name, rel === 'resonance');
    }
    memoryMetric = ns.getStats().edgeCount;
  } else {
    memoryMetric = snap.metrics.totalPromiseCrossings;
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Number(Math.max(0.1, t1 - t0).toFixed(2));
  const avgUniqueStates = Number((totalUniqueAcrossSeeds / safeSeeds).toFixed(2));
  const stateCoveragePct = Number(((avgUniqueStates / 64) * 100).toFixed(1));
  const backAndForthPct = Number(((totalBackAndForth / Math.max(1, totalMoves)) * 100).toFixed(2));
  const opsPerMs = Number((totalMoves / durationMs).toFixed(1));
  const mod = projectAllModalities(bp.seedBits, { tone: (bp.seedBits % 6) + 1, colorChannel: bp.symmetryFold });

  return {
    blueprintId: bp.id,
    blueprintName: bp.name,
    runtimeMode: bp.runtimeMode,
    modality: bp.modality,
    selectionMechanic: bp.selectionMechanic,
    memoryMechanic: bp.memoryMechanic,
    houseLocation: locateHexagramInHouse(bp.seedBits),
    metrics: {
      ticksPerSeed: safeTicks,
      seeds: safeSeeds,
      totalMoves,
      avgUniqueStates,
      stateCoveragePct,
      backAndForthPct,
      coverageError: snap.metrics.meanCoverageError,
      meanStrain: snap.metrics.meanStrain,
      cellCount: snap.metrics.cellCount,
      promiseCrossings: snap.metrics.totalPromiseCrossings,
      coherentBindings,
      memoryMetric,
      durationMs,
      opsPerMs,
    },
    preview: {
      trajectoryBits: sampleTrajectory,
      realizedColorHex: mod.color.realizedCondition.hex,
      toneHz: mod.tone.frequencyHz,
      cells: snap.cells.map((c) => ({
        id: c.id,
        pos: c.phenotype.position,
        radius: c.phenotype.radius,
        color: c.phenotype.hexColor,
        bits: c.bits,
      })),
    },
  };
}

/**
 * Run a deterministic head-to-head A/B comparison between two Swarm Blueprints.
 */
export function runABExperiment(blueprintA, blueprintB, { ticks = 120, seeds = 3 } = {}) {
  const trialA = runSingleBlueprintTrial(blueprintA, { ticks, seeds });
  const trialB = runSingleBlueprintTrial(blueprintB, { ticks, seeds });

  const mA = trialA.metrics;
  const mB = trialB.metrics;

  const deltas = {
    stateCoveragePct: Number((mB.stateCoveragePct - mA.stateCoveragePct).toFixed(2)),
    backAndForthPct: Number((mB.backAndForthPct - mA.backAndForthPct).toFixed(2)), // negative = B oscillates less (better)
    coverageError: Number((mB.coverageError - mA.coverageError).toFixed(4)), // negative = B converges tighter (better)
    meanStrain: Number((mB.meanStrain - mA.meanStrain).toFixed(4)), // negative = B has lower strain (better)
    promiseCrossings: mB.promiseCrossings - mA.promiseCrossings,
    opsPerMs: Number((mB.opsPerMs - mA.opsPerMs).toFixed(1)),
  };

  // Transparent metric win tallies (no opaque/fabricated AI score!)
  const comparisons = [
    {
      metric: 'State Space Coverage (%)',
      a: mA.stateCoveragePct,
      b: mB.stateCoveragePct,
      delta: deltas.stateCoveragePct,
      higherIsBetter: true,
      winner: mB.stateCoveragePct > mA.stateCoveragePct ? 'B' : mA.stateCoveragePct > mB.stateCoveragePct ? 'A' : 'Tie',
    },
    {
      metric: 'Back-and-Forth Oscillation (%)',
      a: mA.backAndForthPct,
      b: mB.backAndForthPct,
      delta: deltas.backAndForthPct,
      higherIsBetter: false,
      winner: mB.backAndForthPct < mA.backAndForthPct ? 'B' : mA.backAndForthPct < mB.backAndForthPct ? 'A' : 'Tie',
    },
    {
      metric: 'Form Coverage Error',
      a: mA.coverageError,
      b: mB.coverageError,
      delta: deltas.coverageError,
      higherIsBetter: false,
      winner: mB.coverageError < mA.coverageError ? 'B' : mA.coverageError < mB.coverageError ? 'A' : 'Tie',
    },
    {
      metric: 'Mean Structural Strain',
      a: mA.meanStrain,
      b: mB.meanStrain,
      delta: deltas.meanStrain,
      higherIsBetter: false,
      winner: mB.meanStrain < mA.meanStrain ? 'B' : mA.meanStrain < mB.meanStrain ? 'A' : 'Tie',
    },
    {
      metric: 'Promise Crossings',
      a: mA.promiseCrossings,
      b: mB.promiseCrossings,
      delta: deltas.promiseCrossings,
      higherIsBetter: true,
      winner: mB.promiseCrossings > mA.promiseCrossings ? 'B' : mA.promiseCrossings > mB.promiseCrossings ? 'A' : 'Tie',
    },
    {
      metric: 'Execution Speed (ops/ms)',
      a: mA.opsPerMs,
      b: mB.opsPerMs,
      delta: deltas.opsPerMs,
      higherIsBetter: true,
      winner: mB.opsPerMs > mA.opsPerMs ? 'B' : mA.opsPerMs > mB.opsPerMs ? 'A' : 'Tie',
    },
  ];

  const winsA = comparisons.filter((c) => c.winner === 'A').length;
  const winsB = comparisons.filter((c) => c.winner === 'B').length;

  return {
    executedAt: new Date().toISOString(),
    trialA,
    trialB,
    deltas,
    comparisons,
    summary: {
      winsA,
      winsB,
      ties: comparisons.length - winsA - winsB,
      leadingBlueprint: winsB > winsA ? trialB.blueprintName : winsA > winsB ? trialA.blueprintName : 'Balanced Tie',
    },
  };
}
