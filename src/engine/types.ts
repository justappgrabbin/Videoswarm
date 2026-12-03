export type DimensionId = 'D1' | 'D2' | 'D3' | 'D4' | 'D5';

export type PerceptionLens = 'ALL' | DimensionId;

export type VideoMode =
  | 'dual-swarm'
  | 'factory-lab'
  | 'morph-3d'
  | 'semantic-calc'
  | 'composite'
  | 'pure-video'
  | 'blueprint'
  | 'dual-split';

export type MorphTargetId = 'branching-organism' | 'articulated-figure' | 'sculpted-vessel';
export type MorphVisualStyle = 'pbr' | 'stylized' | 'glass' | 'topology';
export type MorphLOD = 'low' | 'medium' | 'high';
export type MorphColorMode = 'gp' | 'reference' | 'dimension';

export interface CanonicalAddress {
  planetary: number;
  planetCode: string;
  dimension: DimensionId;
  dimensionCode: string;
  gate: number;
  line: number;
  color: number;
  tone: number;
  base: number;
  degree: number;
  minute: number;
  second: number;
  arc: number;
  zodiac: number;
  zodiacCode: string;
  house: number;
}

export interface GPColorNode {
  kind: 'const' | 'var' | 'unary' | 'binary';
  value?: number;
  name?: string;
  op?: string;
  a?: GPColorNode;
  b?: GPColorNode;
}

export interface GPColorGenome {
  id: string;
  generation: number;
  trees: {
    r: GPColorNode;
    g: GPColorNode;
    b: GPColorNode;
  };
}

export type GeometricExpressionId =
  | 'natural-phyllotaxis'
  | 'dodecahedral'
  | 'icosahedral'
  | 'hypercubic-4d';

export interface CycleSpec {
  id: string;
  label: string;
  modulus: number;
  offset: number;
}

export interface CycleConfig {
  cycles: CycleSpec[];
  congruenceWindow: number;
}

export interface NuclearChainInfo {
  originalBits: number;
  originalNumber: number;
  nuclear1Bits: number;
  nuclear1Number: number;
  nuclear1Unicode: string;
  nuclear1Name: string;
  nuclear2Bits: number;
  nuclear2Number: number;
  nuclear2Unicode: string;
  nuclear2Name: string;
  attractorClass: 'stable' | 'alternating';
  isInNuclear16: boolean;
  convergenceSteps: number;
}

export interface TernaryActivationState {
  candidateBits: number;
  candidateNumber: number;
  dimensionId: DimensionId;
  nuclear: NuclearChainInfo;
  cycleEval: {
    states: Array<{ id: string; label: string; modulus: number; residue: number; normalized: number }>;
    roundPeriod: number;
    roundPosition: number;
    fingerprint: string;
    congruenceWindow: number;
  };
  cyclical: {
    trit: -1 | 0 | 1;
    alignedCount: number;
    totalCycles: number;
    ratio: number;
  };
  trits: {
    nuclear: -1 | 0 | 1;
    cyclical: -1 | 0 | 1;
    context: -1 | 0 | 1;
    gateAnd: -1 | 0 | 1;
    gateOr: -1 | 0 | 1;
    stiResolved: -1 | 0 | 1;
    final: -1 | 0 | 1;
  };
  score: number;
}

export interface MemoryMatchItem {
  episodeId: string;
  label: string;
  capturedAt: string;
  score: number;
  recognized: boolean;
  breakdown: {
    hexagram: number;
    nuclear: number;
    cyclical: number;
    dimensional: number;
    geometric: number;
  };
  reasons: string[];
  nodeCount: number;
  causalSteps: number;
  interventionsCount: number;
}

export interface MemoryEpisodeSummary {
  id: string;
  label: string;
  capturedAt: string;
  condition: {
    targetId: MorphTargetId;
    geometricExpression: GeometricExpressionId;
    rootNumber: number;
    nuclear1Number: number;
    nuclear2Number: number;
    attractorClass: 'stable' | 'alternating';
    cycleFingerprint: string;
    roundPeriod: number;
    nodeCount: number;
  };
  stateMemory: {
    nodeCount: number;
    activeBonds: number;
    genotypeSummary: {
      cadences: number[];
      uniqueHexagrams: number;
      mutations: number;
    };
    phenotypeSummary: {
      tick: number;
      avgStrain: number;
      feedbackEvents: number;
      repairsCompleted: number;
    };
  };
  causalMemory: {
    originSeed: number;
    targetId: MorphTargetId;
    developedTicks: number;
    interventions: Array<Record<string, unknown>>;
    causalChain: Array<{
      causalId: string;
      phenotypeTick: number;
      genotypeTick: number;
      cadenceDelta: number;
      operation: string;
      nodeId: string | null;
      dimensionId: string;
      outcome: string;
    }>;
  };
}

export interface MorphNode {
  id: string;
  parentId: string | null;
  childIds: string[];
  depth: number;
  branchSlot: number;
  dimensionId: DimensionId;
  canonicalAddress: CanonicalAddress;
  addressString: string;
  role: string;
  alive: boolean;
  damaged: boolean;
  repairProgress: number;
  genotype: {
    bits: number;
    lines: number[];
    changingMask: number;
    hexagram: HexagramInfo;
    nuclear?: NuclearChainInfo;
    activation?: TernaryActivationState;
    selectionCounts?: { include: number; unresolved: number; exclude: number };
    traits: {
      basalFactor: number;
      elongationFactor: number;
      divergenceAngle: number;
      symmetryBias: number;
      jointMobility: number;
      blendSmoothness: number;
      terminalLuster: number;
      differentiationDrive: number;
    };
    colorGenome: GPColorGenome;
    cadence: number;
    lastGenoTick: number;
    generation: number;
    kleinState: {
      relation: string;
      intensity: number;
      direction: [number, number, number];
      contextSignature: string;
    };
    internalState: {
      D1_impulse: number;
      D2_morphogenA: number;
      D2_morphogenB: number;
      D3_density: number;
      D4_symmetry: number;
      D5_coherence: number;
    };
    lineageHistory: Array<{
      tick: number;
      address: string;
      role: string;
      event: string;
    }>;
  };
  phenotype: {
    localOffset: [number, number, number];
    localDir: [number, number, number];
    baseLength: number;
    baseRadius: number;
    growthProgress: number;
    currentLength: number;
    currentRadius: number;
    jointAxis: [number, number, number];
    jointRestAngle: number;
    jointAngle: number;
    jointPhase: number;
    jointAmp: number;
    worldStart: [number, number, number];
    worldEnd: [number, number, number];
    worldCenter: [number, number, number];
    worldDir: [number, number, number];
    sdfPrimitive: 'capsule' | 'ellipsoid' | 'cylinder' | 'torus' | 'box';
    csgOp: 'smoothUnion' | 'smoothSubtract';
    blendK: number;
    material: {
      roughness: number;
      metalness: number;
      clearcoat: number;
      transmission: number;
    };
    strain: number;
    crowding: number;
    curvature: number;
    lastFeedbackTick: number;
  };
}

export interface ProvenanceEntry {
  seq: number;
  tick: number;
  eventType: string;
  nodeId: string | null;
  canonicalAddress: string | null;
  parentId: string | null;
  cause: string;
  summary: string;
}

export interface MorphMeshStats {
  vertexCount: number;
  triangleCount: number;
  volumeEstimate: number;
  extractMs: number;
  lod: MorphLOD;
  uniqueColorBuckets: number;
}

export interface AcceptanceTestItem {
  id: string;
  name: string;
  passed: boolean;
  durationMs: number;
  metrics: Record<string, unknown>;
  detail: string;
}

export interface AcceptanceSuiteReport {
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  durationMs: number;
  executedAt: string;
  results: AcceptanceTestItem[];
}

export type PointerTool = 'probe' | 'impulse' | 'mutate' | 'gravity';

export interface TrigramInfo {
  bits: number;
  key: string;
  name: string;
  zh: string;
  symbol: string;
  element: string;
  vector: [number, number];
  freq: number;
  phase: number;
}

export interface HexagramInfo {
  number: number;
  name: string;
  pinyin: string;
  bits: number;
  binaryStr: string;
  lines: number[];
  unicode: string;
  lowerTrigram: TrigramInfo;
  upperTrigram: TrigramInfo;
  yangRatio: number;
  symmetry: number;
  complexity: number;
  singleTitle: string;
  dualTitles: [string, string];
  designGeometry: string;
}

export interface DimensionMeta {
  id: DimensionId;
  index: number;
  name: string;
  arrow: string;
  directionLabel: string;
  markerRule: string;
  description: string;
  colorHex: string;
  rgb: [number, number, number];
  hue: number;
  perceptionMatrix: number[];
}

export interface PhenotypeIdentifier {
  kind: 'single-title' | 'dual-titles' | 'numbers' | 'design-form' | 'emergence';
  primary: string;
  secondary: string | null;
  badge: string;
}

export interface SwarmUnit {
  id: string;
  numericId: number;
  dimensionId: DimensionId;
  address: string;
  age: number;
  lifespan: number;
  genotype: {
    bits: number;
    lines: number[];
    changingMask: number;
    hexagram: HexagramInfo;
    relatingHexagram: HexagramInfo;
    actionVector: number[];
    expressionRate: number;
    generation: number;
    mutationCooldown: number;
  };
  phenotype: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
    energy: number;
    luminance: number;
    hue: number;
    saturation: number;
    radius: number;
    waveFrequency: number;
    coherence: number;
    trail: [number, number][];
    identifier: PhenotypeIdentifier;
    innerDimensions: Record<DimensionId, number>;
  };
}

export interface SwarmHistoryPoint {
  t: number;
  D1: number;
  D2: number;
  D3: number;
  D4: number;
  D5: number;
}

export interface EngineSnapshot {
  tick: number;
  time: number;
  unitCount: number;
  emergentUnitCount: number;
  globalEmergence: number;
  activeMutations: number;
  dominantHexagram: HexagramInfo;
  dimensionEnergy: Record<DimensionId, number>;
  history: SwarmHistoryPoint[];
  selectedUnit: SwarmUnit | null;
  sampleUnits: SwarmUnit[];
}
