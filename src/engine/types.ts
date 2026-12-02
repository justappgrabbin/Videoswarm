export type DimensionId = 'D1' | 'D2' | 'D3' | 'D4' | 'D5';

export type PerceptionLens = 'ALL' | DimensionId;

export type VideoMode = 'composite' | 'pure-video' | 'blueprint' | 'dual-split';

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
