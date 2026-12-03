import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Circle,
  Download,
  FlaskConical,
  Grid3X3,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  Shuffle,
  SkipForward,
  Sparkles,
  Square,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { HEXAGRAMS_BY_NUMBER } from './engine/iching.js';
import { DIMENSIONS, DIMENSION_LIST, SwarmEngine } from './engine/swarmEngine.js';
import { SpacetimeVideoRenderer } from './engine/videoRenderer.js';
import { MORPH_TARGETS, MorphogenesisEngine } from './engine/morphogenesis.js';
import { createDefaultCycleConfig, GEOMETRIC_EXPRESSIONS } from './engine/activationSelection.js';
import { runAcceptanceTestSuite } from './engine/acceptanceTests.js';
import type {
  AcceptanceSuiteReport,
  CycleConfig,
  DimensionId,
  EngineSnapshot,
  GeometricExpressionId,
  MemoryMatchItem,
  MorphColorMode,
  MorphLOD,
  MorphMeshStats,
  MorphNode,
  MorphTargetId,
  MorphVisualStyle,
  PerceptionLens,
  PointerTool,
  ProvenanceEntry,
  SwarmUnit,
  VideoMode,
} from './engine/types';
import { DimensionWaveform } from './components/DimensionWaveform';
import { UnitInspector } from './components/UnitInspector';
import { MorphViewport3D } from './components/MorphViewport3D';
import { MorphInspector } from './components/MorphInspector';
import { MemoryDrawer } from './components/MemoryDrawer';
import { SemanticCalculatorView } from './components/SemanticCalculatorView';
import { DualSwarmWorkspace } from './components/DualSwarmWorkspace';
import { SwarmFactoryLabView } from './components/SwarmFactoryLabView';
import { AppGuideButton, HelpTip } from './components/HelpTip';

const FEATURED_HEXAGRAMS = [1, 2, 11, 12, 24, 29, 30, 42, 49, 51, 61, 63, 64];

const VIDEO_MODES: { id: VideoMode; label: string }[] = [
  { id: 'dual-swarm', label: 'Dual Swarm' },
  { id: 'factory-lab', label: 'Factory & Lab' },
  { id: 'morph-3d', label: '3D Morph' },
  { id: 'semantic-calc', label: 'Calculator' },
  { id: 'composite', label: 'Composite' },
  { id: 'pure-video', label: 'Pure Video' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'dual-split', label: '2D Split' },
];

const POINTER_TOOLS: { id: PointerTool; label: string }[] = [
  { id: 'impulse', label: 'Wave' },
  { id: 'probe', label: 'Probe' },
  { id: 'mutate', label: 'Mutate' },
  { id: 'gravity', label: 'Attract' },
];

const MORPH_TARGET_LIST: MorphTargetId[] = [
  'branching-organism',
  'articulated-figure',
  'sculpted-vessel',
];

const VISUAL_STYLES: { id: MorphVisualStyle; label: string }[] = [
  { id: 'pbr', label: 'Studio PBR' },
  { id: 'stylized', label: 'Stylized' },
  { id: 'glass', label: 'Glass' },
  { id: 'topology', label: 'Topology' },
];

const REFERENCE_SWATCHES: { label: string; rgb: [number, number, number]; hex: string }[] = [
  { label: 'Terracotta', rgb: [0.76, 0.44, 0.3], hex: '#c2704d' },
  { label: 'Botanical Jade', rgb: [0.24, 0.62, 0.42], hex: '#3d9e6b' },
  { label: 'Cobalt Glaze', rgb: [0.22, 0.42, 0.78], hex: '#386bc7' },
  { label: 'Porcelain Ivory', rgb: [0.85, 0.81, 0.74], hex: '#d9cfbd' },
];

const GEOMETRIC_EXPRESSION_LIST: { id: GeometricExpressionId; shortLabel: string }[] = [
  { id: 'natural-phyllotaxis', shortLabel: 'Phyllotaxis' },
  { id: 'dodecahedral', shortLabel: 'Dodeca 20V' },
  { id: 'icosahedral', shortLabel: 'Icosa 12V' },
  { id: 'hypercubic-4d', shortLabel: '4D Tesseract' },
];

function buildSampleRoster(units: SwarmUnit[]): SwarmUnit[] {
  const byDim: Record<DimensionId, SwarmUnit[]> = {
    D1: [],
    D2: [],
    D3: [],
    D4: [],
    D5: [],
  };
  for (const u of units) {
    byDim[u.dimensionId].push(u);
  }
  const roster: SwarmUnit[] = [];
  for (const dimId of ['D1', 'D2', 'D3', 'D4', 'D5'] as DimensionId[]) {
    const slice = byDim[dimId].slice(0, dimId === 'D5' ? 3 : 2);
    roster.push(...slice);
  }
  return roster;
}

export default function App() {
  // Existing 2D Swarm Engine & Video Renderer (preserved intact)
  const engineRef = useRef<SwarmEngine | null>(null);
  const rendererRef = useRef<SpacetimeVideoRenderer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  // Upgraded 3D Recursive Morphogenesis Engine & WebGL Canvas ref
  const morphEngineRef = useRef<any>(null);
  const morphCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const refFileInputRef = useRef<HTMLInputElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  if (!engineRef.current) {
    engineRef.current = new SwarmEngine({
      seed: 42064,
      unitsPerDimension: 14,
      coupling: 0.62,
      mutationRate: 0.28,
      fieldPersistence: 0.89,
    });
  }
  if (!rendererRef.current) {
    rendererRef.current = new SpacetimeVideoRenderer(192, 108);
  }
  if (!morphEngineRef.current) {
    const me = new MorphogenesisEngine({
      targetId: 'branching-organism',
      seed: 42064,
      persistMemory: true,
    });
    me.develop(54);
    morphEngineRef.current = me;
  }

  const [isPlaying, setIsPlaying] = useState(true);
  const [videoMode, setVideoMode] = useState<VideoMode>('dual-swarm');
  const [lens, setLens] = useState<PerceptionLens>('ALL');
  const [pointerTool, setPointerTool] = useState<PointerTool>('impulse');
  const [showMarkers, setShowMarkers] = useState(true);
  const [showLinks, setShowLinks] = useState(true);
  const [showGrid, setShowGrid] = useState(false);

  // 3D Morphogenesis UI State
  const [morphTarget, setMorphTarget] = useState<MorphTargetId>('branching-organism');
  const [visualStyle, setVisualStyle] = useState<MorphVisualStyle>('pbr');
  const [morphLod, setMorphLod] = useState<MorphLOD>('medium');
  const [morphColorMode, setMorphColorMode] = useState<MorphColorMode>('gp');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [morphDimWeights, setMorphDimWeights] = useState({ D1: 1, D2: 1, D3: 1, D4: 1 });
  const [cycleConfig, setCycleConfig] = useState<CycleConfig>(() => createDefaultCycleConfig());
  const [geometricExpression, setGeometricExpression] = useState<GeometricExpressionId>('natural-phyllotaxis');
  const [geometricInfluence, setGeometricInfluence] = useState<number>(0.45);
  const [morphRevision, setMorphRevision] = useState(1);
  const [selectedMorphNodeId, setSelectedMorphNodeId] = useState<string | null>(
    () => morphEngineRef.current?.selectedNodeId ?? null
  );
  const [meshStats, setMeshStats] = useState<MorphMeshStats>({
    vertexCount: 0,
    triangleCount: 0,
    volumeEstimate: 0,
    extractMs: 0,
    lod: 'medium',
    uniqueColorBuckets: 0,
  });
  const [memoryEpisodes, setMemoryEpisodes] = useState<any[]>(
    () => [...(morphEngineRef.current?.memory?.episodes || [])]
  );
  const [memoryRecognition, setMemoryRecognition] = useState<{
    liveCondition: any;
    matches: MemoryMatchItem[];
    bestMatch: MemoryMatchItem | null;
  } | null>(() => morphEngineRef.current?.memory?.recognize(morphEngineRef.current) || null);
  const [recalledEpisodeId, setRecalledEpisodeId] = useState<string | null>(
    () => morphEngineRef.current?.memory?.episodes?.[0]?.id ?? null
  );
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [testReport, setTestReport] = useState<AcceptanceSuiteReport | null>(null);
  const [showTestDrawer, setShowTestDrawer] = useState(false);

  // Synced snapshot of 3D morph engine for Inspector & Telemetry strip
  const [morphUiState, setMorphUiState] = useState<{
    tick: number;
    nodes: MorphNode[];
    selectedNode: MorphNode | null;
    provenance: ProvenanceEntry[];
    metrics: any;
  }>(() => {
    const me = morphEngineRef.current;
    return {
      tick: me.tick,
      nodes: [...me.nodes],
      selectedNode: me.getSelectedNode(),
      provenance: me.ledger.getRecent(16),
      metrics: { ...me.metrics },
    };
  });

  // Tunable 2D spacetime parameters
  const [persistence, setPersistence] = useState(0.89);
  const [coupling, setCoupling] = useState(0.62);
  const [mutationRate, setMutationRate] = useState(0.28);
  const [unitsPerDim, setUnitsPerDim] = useState(14);
  const [dimWeights, setDimWeights] = useState<Record<DimensionId, number>>({
    D1: 1,
    D2: 1,
    D3: 1,
    D4: 1,
    D5: 1,
  });

  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingNotice, setRecordingNotice] = useState<string | null>(null);
  const [seedHexNum, setSeedHexNum] = useState<number>(11);

  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() => {
    const eng = engineRef.current!;
    return {
      tick: eng.tick,
      time: eng.time,
      unitCount: eng.units.length,
      emergentUnitCount: eng.metrics.emergentUnitCount,
      globalEmergence: eng.metrics.globalEmergence,
      activeMutations: eng.metrics.activeMutations,
      dominantHexagram: eng.metrics.dominantHexagram,
      dimensionEnergy: { ...eng.metrics.dimensionEnergy },
      history: [...eng.metrics.history],
      selectedUnit: eng.getSelectedUnit(),
      sampleUnits: buildSampleRoster(eng.units),
    };
  });

  const optionsRef = useRef({
    isPlaying,
    videoMode,
    lens,
    showMarkers,
    showLinks,
    showGrid,
  });
  optionsRef.current = {
    isPlaying,
    videoMode,
    lens,
    showMarkers,
    showLinks,
    showGrid,
  };

  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const syncMorphState = useCallback(() => {
    const me = morphEngineRef.current;
    if (!me) return;
    setSelectedMorphNodeId(me.selectedNodeId);
    setMorphUiState({
      tick: me.tick,
      nodes: [...me.nodes],
      selectedNode: me.getSelectedNode(),
      provenance: me.ledger.getRecent(16),
      metrics: { ...me.metrics },
    });
  }, []);

  const syncSnapshot = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const sel = eng.getSelectedUnit();
    setSnapshot({
      tick: eng.tick,
      time: eng.time,
      unitCount: eng.units.length,
      emergentUnitCount: eng.metrics.emergentUnitCount,
      globalEmergence: eng.metrics.globalEmergence,
      activeMutations: eng.metrics.activeMutations,
      dominantHexagram: eng.metrics.dominantHexagram,
      dimensionEnergy: { ...eng.metrics.dimensionEnergy },
      history: [...eng.metrics.history],
      selectedUnit: sel
        ? {
            ...sel,
            genotype: { ...sel.genotype, lines: [...sel.genotype.lines] },
            phenotype: {
              ...sel.phenotype,
              innerDimensions: { ...sel.phenotype.innerDimensions },
              identifier: { ...sel.phenotype.identifier },
            },
          }
        : null,
      sampleUnits: buildSampleRoster(eng.units),
    });
  }, []);

  // Push 2D config updates (including configurable modular cycles)
  useEffect(() => {
    engineRef.current?.setConfig({
      fieldPersistence: persistence,
      coupling,
      mutationRate,
      unitsPerDimension: unitsPerDim,
      dimensionWeights: dimWeights,
      cycleConfig,
    });
  }, [persistence, coupling, mutationRate, unitsPerDim, dimWeights, cycleConfig]);

  useEffect(() => {
    engineRef.current?.setPointer({ tool: pointerTool });
  }, [pointerTool]);

  // Push 3D dimension, color, modular cycle, and geometric expression config updates
  useEffect(() => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.setConfig({
      dimensionWeights: morphDimWeights,
      colorMode: morphColorMode,
      cycleConfig,
      geometricExpression,
      geometricInfluence,
    });
    setMorphRevision((r) => r + 1);
    syncMorphState();
  }, [morphDimWeights, morphColorMode, cycleConfig, geometricExpression, geometricInfluence, syncMorphState]);

  // Main 60fps Pure JavaScript 2D Spacetime Video Loop (runs only when viewing 2D modes)
  useEffect(() => {
    if (
      videoMode === 'morph-3d' ||
      videoMode === 'semantic-calc' ||
      videoMode === 'dual-swarm' ||
      videoMode === 'factory-lab'
    ) {
      return;
    }
    const canvas = canvasRef.current;
    const container = stageContainerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let displayW = container.clientWidth || 800;
    let displayH = container.clientHeight || 500;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      displayW = Math.max(320, Math.floor(rect.width));
      displayH = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(displayW * dpr);
      canvas.height = Math.floor(displayH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let uiTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const eng = engineRef.current!;
      const ren = rendererRef.current!;
      const opts = optionsRef.current;

      if (opts.isPlaying) {
        eng.step(dt);
      }

      ren.render(ctx, displayW, displayH, eng, {
        mode: opts.videoMode,
        lens: opts.lens,
        showMarkers: opts.showMarkers,
        showLinks: opts.showLinks,
        showGrid: opts.showGrid,
      });

      uiTimer += dt;
      if (uiTimer >= 0.09) {
        uiTimer = 0;
        syncSnapshot();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [videoMode, syncSnapshot]);

  // 2D Canvas pointer handlers
  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    if (videoMode === 'dual-split' && nx >= 0.5) {
      nx = (nx - 0.5) * 2;
    }
    return {
      nx: Math.max(0, Math.min(1, nx)),
      ny: Math.max(0, Math.min(1, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current;
    if (!eng) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { nx, ny } = getNormalizedCoords(e);
    const nearest = eng.findNearestUnit(nx, ny, pointerTool === 'probe' ? 0.12 : 0.045);
    if (nearest) {
      eng.selectedUnitId = nearest.id;
      syncSnapshot();
    }
    eng.setPointer({ active: true, down: true, x: nx, y: ny, tool: pointerTool });
    setCursorCoord({ x: nx, y: ny });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current;
    if (!eng) return;
    const { nx, ny } = getNormalizedCoords(e);
    eng.setPointer({ active: true, x: nx, y: ny });
    setCursorCoord({ x: nx, y: ny });
  };

  const handlePointerUp = () => {
    engineRef.current?.setPointer({ down: false });
  };

  const handlePointerLeave = () => {
    engineRef.current?.setPointer({ active: false, down: false });
    setCursorCoord(null);
  };

  // 3D Morphogenesis Interactive Handlers
  const handleSelectMorphTarget = (targetId: MorphTargetId) => {
    const me = morphEngineRef.current;
    if (!me) return;
    setMorphTarget(targetId);
    me.reset(targetId, me.seed);
    me.develop(54);
    setMorphRevision((r) => r + 1);
    syncMorphState();
  };

  const handleGrowFromSeed = () => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.reset(morphTarget, Math.floor(Math.random() * 89999) + 10000);
    setIsPlaying(true);
    setMorphRevision((r) => r + 1);
    syncMorphState();
    flashNotice('Reset to Depth-0 primitive seed — growing recursively');
  };

  const handleMorphStepOnce = () => {
    setIsPlaying(false);
    morphEngineRef.current?.step(0.032);
    setMorphRevision((r) => r + 1);
    syncMorphState();
  };

  const handleSelectMorphNode = useCallback(
    (nodeId: string) => {
      const me = morphEngineRef.current;
      if (!me) return;
      me.selectedNodeId = nodeId;
      syncMorphState();
    },
    [syncMorphState]
  );

  const handleMorphFlipLine = (nodeId: string, lineIndex: number) => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.flipNodeLine(nodeId, lineIndex);
    setMorphRevision((r) => r + 1);
    syncMorphState();
  };

  const handleMorphMutateColor = (nodeId: string | null) => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.mutateNodeColor(nodeId);
    setMorphColorMode('gp');
    setMorphRevision((r) => r + 1);
    syncMorphState();
  };

  const handleMorphDamage = (nodeId: string | null = null) => {
    const me = morphEngineRef.current;
    if (!me) return;
    const target = me.applyStructuralDamage(nodeId);
    setIsPlaying(true);
    setMorphRevision((r) => r + 1);
    syncMorphState();
    if (target) {
      flashNotice(`Damaged ${target.role} (${target.id}) — observing phenotype→genotype repair`);
    }
  };

  const handleApplyReferenceSwatch = (rgb: [number, number, number], label: string) => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.evolveReferenceColor(rgb, label);
    setMorphColorMode('reference');
    setMorphRevision((r) => r + 1);
    syncMorphState();
    flashNotice(`GP RGB trees evolved toward "${label}"`);
  };

  const handleReferenceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
        if (n > 0) {
          const avg: [number, number, number] = [r / (n * 255), g / (n * 255), b / (n * 255)];
          handleApplyReferenceSwatch(avg, file.name.slice(0, 20));
        }
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  const syncMemoryUi = useCallback(() => {
    const me = morphEngineRef.current;
    if (!me || !me.memory) return;
    setMemoryEpisodes([...me.memory.episodes]);
    setMemoryRecognition(me.memory.recognize(me, 8));
  }, []);

  const handleCycleModulusChange = (index: number, rawVal: string) => {
    const parsed = parseInt(rawVal, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(2, Math.min(64, parsed));
    setCycleConfig((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c, idx) => (idx === index ? { ...c, modulus: clamped } : c)),
    }));
  };

  const handleCycleWindowChange = (windowVal: number) => {
    setCycleConfig((prev) => ({
      ...prev,
      congruenceWindow: Math.max(0, Math.min(3, windowVal)),
    }));
  };

  const handleCaptureMemoryEpisode = () => {
    const me = morphEngineRef.current;
    if (!me) return;
    const ep = me.memory.captureEpisode(me);
    setRecalledEpisodeId(ep.id);
    syncMemoryUi();
    setShowTestDrawer(false);
    setShowMemoryDrawer(true);
    flashNotice(`Saved ${ep.id} (${ep.stateMemory.nodeCount} nodes · ${ep.causalMemory.interventions.length} ops)`);
  };

  const handleRefreshRecognition = () => {
    syncMemoryUi();
    const me = morphEngineRef.current;
    const rec = me?.memory?.recognize(me, 8);
    if (rec?.bestMatch) {
      flashNotice(
        `Recognized ${rec.bestMatch.episodeId} at ${Math.round(rec.bestMatch.score * 100)}% (${rec.bestMatch.reasons[0]})`
      );
    } else {
      flashNotice('No stored episodes to recognize yet');
    }
  };

  const handleRegenerateMemory = (episodeId: string, mode: 'exact-state' | 'causal-replay') => {
    const me = morphEngineRef.current;
    if (!me) return;
    const res = me.memory.regenerate(me, episodeId, mode);
    setMorphTarget(me.targetId);
    setMorphColorMode(me.config.colorMode);
    setGeometricExpression(me.config.geometricExpression || 'natural-phyllotaxis');
    setGeometricInfluence(me.config.geometricInfluence ?? 0.45);
    if (me.config.cycleConfig) {
      setCycleConfig(JSON.parse(JSON.stringify(me.config.cycleConfig)));
    }
    setMorphDimWeights({ ...me.config.dimensionWeights });
    setMorphRevision((r) => r + 1);
    syncMorphState();
    syncMemoryUi();
    flashNotice(
      mode === 'causal-replay'
        ? `Causal Replay of ${episodeId} from Depth-0 seed (${res.regeneratedNodes} nodes, ${res.replayedTicks}t)`
        : `Restored Exact State ${episodeId} (${res.regeneratedNodes} nodes)`
    );
  };

  const handleDeleteMemoryEpisode = (episodeId: string) => {
    const me = morphEngineRef.current;
    if (!me) return;
    me.memory.deleteEpisode(episodeId);
    if (recalledEpisodeId === episodeId) {
      setRecalledEpisodeId(me.memory.episodes[0]?.id ?? null);
    }
    syncMemoryUi();
  };

  const handleExportSnapshotJson = () => {
    const me = morphEngineRef.current;
    if (!me) return;
    const snap = me.captureSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-morph-${me.targetId}-t${me.tick}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    flashNotice('Exported provenance & state snapshot (.json)');
  };

  const handleRunAcceptanceTests = () => {
    const report = runAcceptanceTestSuite() as AcceptanceSuiteReport;
    setTestReport(report);
    setShowMemoryDrawer(false);
    setShowTestDrawer(true);
  };

  // 2D Interactive controls
  const handleStepOnce = () => {
    setIsPlaying(false);
    engineRef.current?.step(0.016);
    syncSnapshot();
  };

  const handleReset = () => {
    const eng = engineRef.current;
    const ren = rendererRef.current;
    if (!eng || !ren) return;
    eng.seed = Math.floor(Math.random() * 99999) + 1;
    eng.initSwarm();
    ren.clearField();
    syncSnapshot();
  };

  const handleFlipLine = (unitId: string, lineIndex: number) => {
    engineRef.current?.flipUnitLine(unitId, lineIndex);
    syncSnapshot();
  };

  const handleSelectUnit = (unitId: string) => {
    if (!engineRef.current) return;
    engineRef.current.selectedUnitId = unitId;
    syncSnapshot();
  };

  const handleInjectHexagram = () => {
    const target = lens === 'ALL' ? 'ALL' : lens;
    engineRef.current?.injectHexagram(seedHexNum, target);
    syncSnapshot();
  };

  const handleRandomCast = () => {
    const randomNum = Math.floor(Math.random() * 64) + 1;
    setSeedHexNum(randomNum);
    const target = lens === 'ALL' ? 'ALL' : lens;
    engineRef.current?.injectHexagram(randomNum, target);
    syncSnapshot();
  };

  // Live WebM Video Recording from active Pure JS Canvas (works for both 3D WebGL and 2D modes!)
  const handleToggleRecord = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const activeCanvas = videoMode === 'morph-3d' ? morphCanvasRef.current : canvasRef.current;
    if (!activeCanvas || typeof MediaRecorder === 'undefined') {
      setRecordingNotice('Video capture is unavailable in this browser.');
      return;
    }

    try {
      const stream = activeCanvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hexaswarm-${videoMode}-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setRecordingNotice('Video clip saved (.webm)');
        setTimeout(() => setRecordingNotice(null), 3500);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingNotice(null);
    } catch {
      setRecordingNotice('Unable to start canvas video recorder.');
    }
  };

  // Capture instant PNG Photo Snapshot from active 2D Video or 3D Morph canvas
  const handleCapturePhoto = () => {
    const activeCanvas = videoMode === 'morph-3d' ? morphCanvasRef.current : canvasRef.current;
    if (!activeCanvas) {
      setRecordingNotice('Switch to Video Maker or 3D Morph to capture a PNG photo.');
      return;
    }
    try {
      const url = activeCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `hexaswarm-${videoMode}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setRecordingNotice('Photo saved (.png)');
      setTimeout(() => setRecordingNotice(null), 3000);
    } catch {
      setRecordingNotice('Unable to capture canvas photo.');
    }
  };

  // Deploy any Swarm Blueprint from the Store, Factory, GitHub Pure JS Importer, or Local Weights
  const handleDeployBlueprint = useCallback(
    async (bp: any) => {
      if (!bp) return;
      if (bp.modality === 'video-synth' || bp.modality === 'photo-synth') {
        const nextCoupling = typeof bp.coupling === 'number' ? bp.coupling : 0.65;
        const nextMut = typeof bp.mutationRate === 'number' ? bp.mutationRate : 0.25;
        const nextUnits = Math.max(6, Math.min(28, Math.round((bp.unitCount || 16) * 0.85)));
        setCoupling(nextCoupling);
        setMutationRate(nextMut);
        setUnitsPerDim(nextUnits);
        engineRef.current?.setConfig({
          coupling: nextCoupling,
          mutationRate: nextMut,
          unitsPerDimension: nextUnits,
        });
        const hexNum = ((Number(bp.seedBits) || 10) % 64) + 1;
        engineRef.current?.injectHexagram(hexNum, 'ALL');
        setVideoMode('composite');
        syncSnapshot();
        flashNotice(`Deployed "${bp.name}" into Live 5D Video & Photo Maker.`);
        return;
      }

      if (bp.modality === '3d-morph') {
        setVideoMode('morph-3d');
        flashNotice(`Deployed "${bp.name}" into 3D Morphogenesis.`);
        return;
      }

      if (bp.modality === 'boolean-vectors' || bp.modality === 'acoustic-tone') {
        setVideoMode('semantic-calc');
        flashNotice(`Deployed "${bp.name}" into Boolean Vector & Tone Calculator.`);
        return;
      }

      // Default: deploy directly into live backend GenotypicSwarmRuntime & open Dual Swarm
      try {
        await fetch('/api/factory/deploy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ blueprint: bp }),
        });
      } catch {
        // Offline graceful fallback
      }
      setVideoMode('dual-swarm');
      flashNotice(`Deployed "${bp.name}" into Live Dual Swarm backend.`);
    },
    [flashNotice, syncSnapshot]
  );

  const activeLensMeta = lens !== 'ALL' ? DIMENSIONS[lens] : null;
  const isDualSwarm = videoMode === 'dual-swarm';
  const isFactoryLab = videoMode === 'factory-lab';
  const isMorph3D = videoMode === 'morph-3d';
  const isSemanticCalc = videoMode === 'semantic-calc';

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] flex flex-col bg-[#07090E] text-slate-100 overflow-x-hidden lg:overflow-hidden">
      {/* Top Bar: Mobile-Friendly 3-Zone Contract */}
      <header className="h-14 shrink-0 border-b border-slate-800/90 bg-[#090C13] px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-5">
        <a
          href="#stage"
          onClick={(e) => {
            e.preventDefault();
            setVideoMode('dual-swarm');
          }}
          className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          HexaSwarm
        </a>

        <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm overflow-x-auto mobile-scroll-x" aria-label="Synthesis view modes">
          {VIDEO_MODES.map((m) => {
            const active = videoMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setVideoMode(m.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-amber-400 text-slate-100 font-medium'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
          <AppGuideButton />
          {!isDualSwarm && !isSemanticCalc && !isFactoryLab && (
            <button
              type="button"
              onClick={handleCapturePhoto}
              className="px-2.5 sm:px-3 py-2 text-xs font-medium rounded border border-slate-700 hover:bg-slate-800 text-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Save current canvas frame as PNG photo"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Photo</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleRecord}
            className={`px-3 sm:px-4 py-2 text-xs font-medium rounded transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Circle className="w-3.5 h-3.5 fill-current" />}
            <span>{isRecording ? 'Stop' : 'Record'}</span>
          </button>
        </div>
      </header>

      {/* Unified Mobile View Mode Strip (touch-scrollable across all screens < md) */}
      <div className="md:hidden px-3 py-2 border-b border-slate-800/80 bg-[#0B0F17] flex items-center gap-1.5 overflow-x-auto mobile-scroll-x shrink-0">
        {VIDEO_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setVideoMode(m.id)}
            className={`px-3 py-1.5 text-xs rounded whitespace-nowrap shrink-0 cursor-pointer ${
              videoMode === m.id
                ? 'bg-slate-800 text-amber-300 font-medium border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Main Asymmetric Split Console */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {isDualSwarm || isSemanticCalc || isFactoryLab ? (
          <div className="flex-1 min-h-0 flex flex-col w-full">
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {isDualSwarm ? (
                <DualSwarmWorkspace />
              ) : isFactoryLab ? (
                <SwarmFactoryLabView onDeployBlueprint={handleDeployBlueprint} />
              ) : (
                <SemanticCalculatorView
                  activeMorphNode={morphUiState.selectedNode}
                  onSyncBitFlipToMorph={(bitIdx) => {
                    const n = morphEngineRef.current?.getSelectedNode();
                    if (n) handleMorphFlipLine(n.id, bitIdx);
                  }}
                />
              )}
            </div>
          </div>
        ) : (
        <>
        {/* Left Control & 5-Dimension Deck (shows below live stage on mobile so visual appears first!) */}
        <aside className="order-2 lg:order-1 w-full lg:w-[316px] shrink-0 border-t lg:border-t-0 lg:border-r border-slate-800/90 bg-[#0B0F17] flex flex-col lg:overflow-y-auto lab-scroll">
          {isMorph3D ? (
            <>
              {/* 3D Playback & Seed Controls */}
              <div className="p-4 border-b border-slate-800/80 space-y-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="flex-1 px-3 py-2 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMorphStepOnce}
                    className="px-2.5 py-2 text-xs font-medium rounded border border-slate-800 hover:bg-slate-800/70 text-slate-300 flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    title="Advance one morphogenesis tick"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Step</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGrowFromSeed}
                    className="px-2.5 py-2 text-xs font-medium rounded border border-slate-800 hover:bg-slate-800/70 text-amber-300 flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    title="Reset to Level-0 primitive seed and watch recursive growth live"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Seed</span>
                  </button>
                </div>

                {/* Rule-Seeded Developmental Targets */}
                <div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-1.5">
                    <span>Rule-Seeded Developmental Target</span>
                    <HelpTip
                      title="3D Developmental Target"
                      body="Pick the overall 3D body plan your swarm tries to grow into (like a branching plant, figure, or sculpted vessel). The swarm grows it step-by-step from a single seed cell."
                      tryThis="Tap Seed above to shrink it back to 1 cell and watch it grow live."
                    />
                  </div>
                  <div className="space-y-1.5">
                    {MORPH_TARGET_LIST.map((tid) => {
                      const t = MORPH_TARGETS[tid];
                      const active = morphTarget === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => handleSelectMorphTarget(tid)}
                          className={`w-full text-left rounded border px-3 py-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-800/80 border-amber-500/60 text-slate-100'
                              : 'bg-[#07090E]/70 border-slate-800/80 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-medium">
                            <span>{t.name}</span>
                            <span className="font-mono text-[10px] text-slate-500">H#{t.seedHexagram}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 leading-snug">{t.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Surface Shading, Adaptive LOD & Compositional GP RGB */}
              <div className="p-4 border-b border-slate-800/80 space-y-3">
                <div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-1.5">
                    <span>3D Surface Shading</span>
                    <HelpTip
                      title="3D Surface Shading"
                      body="Changes how the 3D swarm sculpture looks — realistic studio lighting (PBR), graphic Stylized, translucent Glass, or wireframe Topology."
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-[#07090E] border border-slate-800/80 rounded">
                    {VISUAL_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setVisualStyle(st.id)}
                        className={`py-1.5 text-[11px] rounded transition-colors whitespace-nowrap cursor-pointer ${
                          visualStyle === st.id
                            ? 'bg-slate-800 text-amber-300 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                    <span className="flex items-center gap-1">
                      <span>Adaptive Surface LOD</span>
                      <HelpTip
                        title="Surface Detail (LOD)"
                        body="Controls how smooth vs. fast the 3D mesh is. Use Low or Medium on phones for buttery smooth performance, or High for extra-crisp curves."
                      />
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {meshStats.extractMs.toFixed(1)}ms
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#07090E] border border-slate-800/80 rounded">
                    {(['low', 'medium', 'high'] as MorphLOD[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setMorphLod(lvl)}
                        className={`py-1 text-[11px] capitalize rounded transition-colors cursor-pointer ${
                          morphLod === lvl
                            ? 'bg-slate-800 text-amber-300 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                    <span className="flex items-center gap-1">
                      <span>Generative Color Source</span>
                      <HelpTip
                        title="Generative Color Source"
                        body="Chooses how colors are painted onto the 3D swarm: GP Trees evolve math-formula pigments, Ref-Guided matches a swatch or uploaded photo, and Dim Inspect color-codes each dimension."
                        tryThis="Tap Mutate GP to evolve brand new organic colors instantly."
                      />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleMorphMutateColor(null)}
                      className="text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Mutate GP</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#07090E] border border-slate-800/80 rounded">
                    {(
                      [
                        { id: 'gp', label: 'GP Trees' },
                        { id: 'reference', label: 'Ref-Guided' },
                        { id: 'dimension', label: 'Dim Inspect' },
                      ] as { id: MorphColorMode; label: string }[]
                    ).map((cm) => (
                      <button
                        key={cm.id}
                        type="button"
                        onClick={() => setMorphColorMode(cm.id)}
                        className={`py-1 text-[11px] rounded transition-colors cursor-pointer ${
                          morphColorMode === cm.id
                            ? 'bg-slate-800 text-amber-300 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cm.label}
                      </button>
                    ))}
                  </div>

                  {/* Optional Reference-Guided Palette / Local Image Sampler */}
                  {morphColorMode === 'reference' && (
                    <div className="mt-2 space-y-2 rounded border border-slate-800/80 bg-[#07090E]/70 p-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Reference Target</span>
                        <button
                          type="button"
                          onClick={() => refFileInputRef.current?.click()}
                          className="text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Sample Image</span>
                        </button>
                        <input
                          ref={refFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleReferenceImageUpload}
                          className="hidden"
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {REFERENCE_SWATCHES.map((sw) => (
                          <button
                            key={sw.label}
                            type="button"
                            onClick={() => handleApplyReferenceSwatch(sw.rgb, sw.label)}
                            title={sw.label}
                            className="h-6 rounded border border-slate-700 hover:border-slate-300 transition-colors cursor-pointer"
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4 Contributing Dimensions -> Emergent Space (D5) */}
              <div className="p-4 border-b border-slate-800/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <span>4 Contributing Dimensions</span>
                    <HelpTip
                      title="4 Dimensions → Emergent Space"
                      body="These 4 sliders control how strongly Movement, Evolution, Being, and Design shape the 3D form. The 5th dimension (Space) isn't set manually — it emerges from how the first 4 balance together."
                    />
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-amber-200">
                    D5◈ {Math.round((morphUiState.metrics.emergentSpaceCoherence || 0) * 100)}%
                  </span>
                </div>
                {(['D1', 'D2', 'D3', 'D4'] as const).map((dimId) => {
                  const dim = DIMENSIONS[dimId];
                  const val = morphDimWeights[dimId];
                  return (
                    <div key={dimId} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-300">
                          <span className="font-mono font-semibold mr-1.5" style={{ color: dim.colorHex }}>
                            {dim.id}{dim.arrow}
                          </span>
                          {dim.name}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">{Math.round(val * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1.5}
                        step={0.05}
                        value={val}
                        aria-label={`${dim.name} morphogenesis weight`}
                        onChange={(e) =>
                          setMorphDimWeights((prev) => ({
                            ...prev,
                            [dimId]: parseFloat(e.target.value),
                          }))
                        }
                        className="lab-slider"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Native Activation: Configurable Cycles, Ternary Selection & Geometric Expression */}
              <div className="p-4 border-b border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold text-slate-200">
                    Activation · Cycles & Geometry
                  </h2>
                  <span className="font-mono text-[10px] tabular-nums text-slate-400">
                    LCM {morphUiState.metrics.selectionSummary?.roundPeriod ?? 420}
                  </span>
                </div>

                {/* Configurable Geometric Expression (Not Hardcoded to Dimensions) */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                    <span>Geometric Expression</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {GEOMETRIC_EXPRESSIONS[geometricExpression]?.name.split(' ')[0]}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#07090E] border border-slate-800/80 rounded">
                    {GEOMETRIC_EXPRESSION_LIST.map((gOpt) => (
                      <button
                        key={gOpt.id}
                        type="button"
                        onClick={() => setGeometricExpression(gOpt.id)}
                        className={`py-1 px-1.5 text-[11px] rounded transition-colors whitespace-nowrap cursor-pointer ${
                          geometricExpression === gOpt.id
                            ? 'bg-slate-800 text-amber-300 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {gOpt.shortLabel}
                      </button>
                    ))}
                  </div>

                  {geometricExpression !== 'natural-phyllotaxis' && (
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Lattice Influence</span>
                        <span className="font-mono tabular-nums text-slate-300">
                          {Math.round(geometricInfluence * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={0.85}
                        step={0.05}
                        value={geometricInfluence}
                        aria-label="Geometric lattice influence"
                        onChange={(e) => setGeometricInfluence(parseFloat(e.target.value))}
                        className="lab-slider"
                      />
                    </div>
                  )}
                </div>

                {/* Configurable Independent Modular Cycles (No Hardcoded Calendar Lengths) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Modular Cycle Lengths</span>
                    <span className="font-mono text-[10px] tabular-nums text-slate-400">
                      {morphUiState.metrics.selectionSummary?.cycleFingerprint ?? '0/5·0/7·0/12'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {cycleConfig.cycles.map((cyc, idx) => (
                      <label
                        key={cyc.id}
                        className="flex flex-col gap-0.5 rounded border border-slate-800/80 bg-[#07090E] px-2 py-1"
                      >
                        <span className="text-[10px] text-slate-500">{cyc.label}</span>
                        <input
                          type="number"
                          min={2}
                          max={64}
                          value={cyc.modulus}
                          onChange={(e) => handleCycleModulusChange(idx, e.target.value)}
                          className="w-full bg-transparent font-mono text-xs tabular-nums text-slate-100 focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <span>Congruence Window (±{cycleConfig.congruenceWindow})</span>
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => handleCycleWindowChange(w)}
                          className={`px-1.5 py-0.5 rounded font-mono cursor-pointer ${
                            cycleConfig.congruenceWindow === w
                              ? 'bg-slate-800 text-amber-300'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          ±{w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Balanced Ternary Selection Distribution */}
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums pt-1 border-t border-slate-800/70">
                  <span className="text-emerald-400">
                    +1 {morphUiState.metrics.selectionSummary?.include ?? 0}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-amber-300">
                    0 {morphUiState.metrics.selectionSummary?.unresolved ?? 0}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-rose-400">
                    -1 {morphUiState.metrics.selectionSummary?.exclude ?? 0}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Stb {morphUiState.metrics.selectionSummary?.stableNodes ?? 0}/Alt{' '}
                    {morphUiState.metrics.selectionSummary?.alternatingNodes ?? 0}
                  </span>
                </div>
              </div>

              {/* Structural Repair, Level 1 Dual Memory & Executable Acceptance Tests */}
              <div className="p-4 space-y-2">
                <h2 className="font-display text-xs font-semibold text-slate-200 mb-1 flex items-center gap-1">
                  <span>Memory, Repair & Verification</span>
                  <HelpTip
                    title="Memory, Repair & Tests"
                    body="Save snapshots of shapes you like into Memory, test how the swarm self-heals after Damage/Repair, export the raw JSON data, or run all 46 built-in math & engine self-tests."
                  />
                </h2>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleCaptureMemoryEpisode}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Episode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      syncMemoryUi();
                      setShowTestDrawer(false);
                      setShowMemoryDrawer((v) => !v);
                    }}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded border flex items-center justify-center gap-1.5 cursor-pointer ${
                      showMemoryDrawer
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                        : 'border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Memory ({memoryEpisodes.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMorphDamage(null)}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Damage / Repair</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSnapshotJson}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-slate-800 hover:bg-slate-800/70 text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRunAcceptanceTests}
                  className="w-full mt-1 px-3 py-2 text-xs font-medium rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>
                    {testReport
                      ? `Acceptance Tests: ${testReport.passedCount}/${testReport.totalCount} Passed`
                      : 'Run Acceptance Test Suite (46 Tests)'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Preserved 2D Playback & Canvas Interaction Tool */}
              <div className="p-4 border-b border-slate-800/80 space-y-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="flex-1 px-3 py-2 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStepOnce}
                    className="px-3 py-2 text-xs font-medium rounded border border-slate-800 hover:bg-slate-800/70 text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    title="Advance one spacetime frame"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Step</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3 py-2 text-xs font-medium rounded border border-slate-800 hover:bg-slate-800/70 text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    title="Reset and reseed swarm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-1.5">
                    <span>Canvas Pointer Action</span>
                    <HelpTip
                      title="Canvas Pointer Action"
                      body="Pick what happens when you touch or drag on the live video canvas: Wave pushes ripples through units, Probe inspects a unit, Mutate flips bits, and Attract pulls units toward your finger."
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-[#07090E] border border-slate-800/80 rounded">
                    {POINTER_TOOLS.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setPointerTool(tool.id)}
                        className={`py-1.5 text-xs rounded transition-colors whitespace-nowrap cursor-pointer ${
                          pointerTool === tool.id
                            ? 'bg-slate-800 text-amber-300 font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tool.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Five Dimensions & Perception Lens Matrix */}
              <div className="p-4 border-b border-slate-800/80">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <span>Five Dimensions & Perception Lens</span>
                    <HelpTip
                      title="5 Dimensions & Lens"
                      body="Each swarm unit belongs to one of 5 dimensions (Movement, Evolution, Being, Design, Space). Tap any dimension name to filter the whole screen through that single lens, or drag sliders to boost its strength."
                    />
                  </h2>
                  {lens !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setLens('ALL')}
                      className="text-[11px] text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                    >
                      Show All
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                  Select any dimension to view the whole swarm through its own rules, direction, and 5-within-1 perception.
                </p>

                <div className="space-y-2.5">
                  {DIMENSION_LIST.map((dim) => {
                    const isLens = lens === dim.id;
                    const weight = dimWeights[dim.id as DimensionId];
                    return (
                      <div
                        key={dim.id}
                        className={`rounded border px-3 py-2 transition-colors ${
                          isLens
                            ? 'bg-slate-800/70 border-amber-500/60'
                            : 'bg-[#07090E]/70 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setLens(isLens ? 'ALL' : (dim.id as DimensionId))}
                            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                          >
                            <span
                              className="font-mono text-xs font-semibold shrink-0"
                              style={{ color: dim.colorHex }}
                            >
                              {dim.id}{dim.arrow}
                            </span>
                            <span className="text-xs font-medium text-slate-100 truncate">
                              {dim.name}
                            </span>
                          </button>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                            {dim.markerRule}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                          <span>{dim.directionLabel}</span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {Math.round(weight * 100)}%
                          </span>
                        </div>

                        <input
                          type="range"
                          min={0}
                          max={1.5}
                          step={0.05}
                          value={weight}
                          aria-label={`${dim.name} weight`}
                          onChange={(e) =>
                            setDimWeights((prev) => ({
                              ...prev,
                              [dim.id]: parseFloat(e.target.value),
                            }))
                          }
                          className="lab-slider mt-2"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Symbolic I Ching Field Injection */}
              <div className="p-4 border-b border-slate-800/80">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <span>I Ching Symbolic Seed</span>
                    <HelpTip
                      title="I Ching 6-Bit Seed"
                      body="Every unit's DNA is a 6-bit pattern (1 of 64 hexagrams). Pick one and tap Apply to re-seed the swarm's wave pattern, or tap the shuffle icon for a random seed."
                    />
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    Target: {lens === 'ALL' ? 'All 5D' : DIMENSIONS[lens].name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select I Ching hexagram seed"
                    value={seedHexNum}
                    onChange={(e) => setSeedHexNum(Number(e.target.value))}
                    className="flex-1 min-w-0 bg-[#07090E] border border-slate-800 rounded px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {FEATURED_HEXAGRAMS.map((num) => {
                      const h = HEXAGRAMS_BY_NUMBER[num];
                      return (
                        <option key={num} value={num}>
                          {h.unicode} #{String(h.number).padStart(2, '0')} {h.name}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={handleInjectHexagram}
                    className="px-3 py-2 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomCast}
                    title="Cast random hexagram"
                    className="p-2 rounded border border-slate-800 hover:bg-slate-800/70 text-slate-300 cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Spacetime Video Synthesis Parameters */}
              <div className="p-4 space-y-3.5">
                <h2 className="font-display text-xs font-semibold text-slate-200 flex items-center gap-1">
                  <span>Video Field Parameters</span>
                  <HelpTip
                    title="Video Field Controls"
                    body="Persistence controls how long glowing trails linger. Coupling controls how tightly units synchronize. Mutation controls how often bits flip randomly. Units per Dimension sets swarm density."
                  />
                </h2>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Field Persistence</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {persistence.toFixed(2)} τ
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.74}
                    max={0.95}
                    step={0.01}
                    value={persistence}
                    onChange={(e) => setPersistence(parseFloat(e.target.value))}
                    className="lab-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Hexagram Coupling</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {coupling.toFixed(2)} κ
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={coupling}
                    onChange={(e) => setCoupling(parseFloat(e.target.value))}
                    className="lab-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Changing-Line Mutation</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {Math.round(mutationRate * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.85}
                    step={0.02}
                    value={mutationRate}
                    onChange={(e) => setMutationRate(parseFloat(e.target.value))}
                    className="lab-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Units per Dimension</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {unitsPerDim} pairs
                    </span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={24}
                    step={2}
                    value={unitsPerDim}
                    onChange={(e) => setUnitsPerDim(parseInt(e.target.value, 10))}
                    className="lab-slider"
                  />
                </div>
              </div>
            </>
          )}
        </aside>

        {/* Center Main Stage (appears FIRST on mobile so live visual is immediately visible!) */}
        <main id="stage" className="order-1 lg:order-2 flex-1 min-w-0 flex flex-col bg-[#07090E] min-h-[300px] h-[48vh] lg:h-auto">
          {/* Stage Utility Strip */}
          <div className="h-10 shrink-0 border-b border-slate-800/80 bg-[#090C13] px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 text-xs">
            {isMorph3D ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-medium text-slate-200 truncate">
                    {MORPH_TARGETS[morphTarget].name}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                    {meshStats.triangleCount.toLocaleString()} tris · {meshStats.uniqueColorBuckets} GP pigments
                  </span>
                  {(statusNotice || recordingNotice) && (
                    <span className="text-amber-300 truncate">{statusNotice || recordingNotice}</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowSkeleton((s) => !s)}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      showSkeleton
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Skeleton & Bonds
                  </button>
                  <span className="hidden sm:inline-block h-3.5 w-px bg-slate-800" aria-hidden="true" />
                  <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                    Tick {String(morphUiState.tick).padStart(4, '0')} · {morphUiState.nodes.length} nodes
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-slate-400 whitespace-nowrap">
                    Lens:{' '}
                    <strong
                      className="font-medium"
                      style={{ color: activeLensMeta ? activeLensMeta.colorHex : '#F1F5F9' }}
                    >
                      {activeLensMeta
                        ? `${activeLensMeta.name} ${activeLensMeta.arrow} (${activeLensMeta.directionLabel})`
                        : 'Unified 5D Field'}
                    </strong>
                  </span>
                  {recordingNotice && (
                    <span className="text-amber-300 whitespace-nowrap">{recordingNotice}</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMarkers((v) => !v)}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      showMarkers
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Markers
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLinks((v) => !v)}
                    className={`px-2.5 py-1 rounded text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      showLinks
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Links
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                      showGrid
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Grid3X3 className="w-3 h-3" />
                    <span>Grid</span>
                  </button>

                  <span className="hidden sm:inline-block h-3.5 w-px bg-slate-800 mx-1" aria-hidden="true" />

                  <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                    Frame {String(snapshot.tick).padStart(5, '0')} · {snapshot.unitCount} units
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Primary Center Viewport */}
          {isMorph3D ? (
            <>
              <div className="relative flex-1 min-h-[420px] lg:min-h-0 bg-[#0c0f17] overflow-hidden">
                <MorphViewport3D
                  engine={morphEngineRef.current}
                  isPlaying={isPlaying}
                  visualStyle={visualStyle}
                  lod={morphLod}
                  colorMode={morphColorMode}
                  showSkeleton={showSkeleton}
                  selectedNodeId={selectedMorphNodeId}
                  revision={morphRevision}
                  onSelectNode={handleSelectMorphNode}
                  onMeshStats={setMeshStats}
                  onTickSync={syncMorphState}
                  onCanvasReady={(c) => {
                    morphCanvasRef.current = c;
                  }}
                />
              </div>

              {/* Bottom Morphogenesis Telemetry & Acceptance Test Drawer */}
              <div className="shrink-0 border-t border-slate-800/90 bg-[#090C13] px-4 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Depth <strong className="text-slate-200">0→{morphUiState.metrics.maxDepthReached}</strong>
                    </span>
                    <span className="text-slate-700">·</span>
                    <span>
                      Bonds <strong className="text-sky-300">{morphUiState.metrics.activeBonds}</strong>
                    </span>
                    <span className="text-slate-700">·</span>
                    <span>
                      Geno→Pheno <strong className="text-slate-200">{morphUiState.metrics.genotypeMutations}</strong>
                    </span>
                    <span className="text-slate-700">·</span>
                    <span>
                      Pheno→Geno <strong className="text-amber-300">{morphUiState.metrics.phenotypeFeedbackEvents}</strong>
                    </span>
                    <span className="text-slate-700">·</span>
                    <span>
                      Repairs <strong className="text-emerald-300">{morphUiState.metrics.repairsCompleted}</strong>
                    </span>
                    <span className="text-slate-700">·</span>
                    <span>
                      Vol <strong className="text-slate-200">{meshStats.volumeEstimate.toFixed(2)} u³</strong>
                    </span>
                  </div>

                  <span className="text-slate-500">
                    Drag to orbit · Scroll to zoom · Click surface or joint to inspect
                  </span>
                </div>

                {showMemoryDrawer && (
                  <MemoryDrawer
                    episodes={memoryEpisodes}
                    recognition={memoryRecognition}
                    recalledEpisode={
                      recalledEpisodeId
                        ? morphEngineRef.current?.memory?.recall(recalledEpisodeId) || null
                        : null
                    }
                    onCaptureEpisode={handleCaptureMemoryEpisode}
                    onRefreshRecognition={handleRefreshRecognition}
                    onRecallEpisode={(id) => setRecalledEpisodeId(id)}
                    onRegenerateExact={(id) => handleRegenerateMemory(id, 'exact-state')}
                    onRegenerateCausalReplay={(id) => handleRegenerateMemory(id, 'causal-replay')}
                    onDeleteEpisode={handleDeleteMemoryEpisode}
                    onClose={() => setShowMemoryDrawer(false)}
                  />
                )}

                {showTestDrawer && testReport && (
                  <div className="mt-3 rounded border border-slate-800 bg-[#07090E] p-3">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-display font-semibold text-slate-100">
                          Executable Acceptance Verification
                        </span>
                        <span
                          className={`font-mono text-[11px] ${
                            testReport.allPassed ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {testReport.passedCount}/{testReport.totalCount} Passed · {testReport.durationMs}ms
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTestDrawer(false)}
                        className="text-slate-400 hover:text-slate-200 cursor-pointer"
                        aria-label="Close test results"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="lab-scroll max-h-44 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
                      {testReport.results.map((item) => (
                        <div
                          key={item.id}
                          className="rounded border border-slate-800/80 bg-slate-950/70 px-2.5 py-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-medium text-slate-200 truncate">
                              {item.passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              )}
                              <span className="truncate">
                                {item.id}: {item.name}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">
                              {item.durationMs}ms
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-slate-400 leading-snug">{item.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Preserved 2D Interactive Real-Time Spacetime Video Canvas */}
              <div
                ref={stageContainerRef}
                className="relative flex-1 min-h-[380px] lg:min-h-0 bg-[#07090E] overflow-hidden select-none"
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerLeave}
                  className="block w-full h-full cursor-crosshair touch-none"
                />

                {cursorCoord && (
                  <div className="pointer-events-none absolute bottom-3 left-3 bg-[#07090E]/80 border border-slate-800/80 px-2.5 py-1 rounded font-mono tabular-nums text-[11px] text-slate-300">
                    S({String(Math.floor(cursorCoord.x * 16)).padStart(2, '0')},
                    {String(Math.floor(cursorCoord.y * 16)).padStart(2, '0')}) ·{' '}
                    {cursorCoord.x.toFixed(3)}, {cursorCoord.y.toFixed(3)}
                  </div>
                )}

                {videoMode !== 'pure-video' && (
                  <div className="pointer-events-none absolute bottom-3 right-3 hidden sm:flex items-center gap-3 bg-[#07090E]/80 border border-slate-800/80 px-3 py-1.5 rounded text-[11px] text-slate-300">
                    <span className="text-sky-400">D1↑ 1 Title</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-emerald-400">D2↔ 2 Titles</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-amber-400">D3↓ Numbers</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-indigo-400">D4◇ Form</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-amber-100">D5◈ Emergent</span>
                  </div>
                )}
              </div>

              <DimensionWaveform
                history={snapshot.history}
                dimensionEnergy={snapshot.dimensionEnergy}
                globalEmergence={snapshot.globalEmergence}
                dominantHexagram={snapshot.dominantHexagram}
                emergentUnitCount={snapshot.emergentUnitCount}
              />
            </>
          )}
        </main>

        {/* Right Dual-Pair Genotype / Phenotype Inspector */}
        {isMorph3D ? (
          <aside className="w-full lg:w-[348px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800/90 bg-[#0B0F17] overflow-y-auto lab-scroll">
            <MorphInspector
              selectedNode={morphUiState.selectedNode}
              allNodes={morphUiState.nodes}
              provenance={morphUiState.provenance}
              onSelectNode={handleSelectMorphNode}
              onFlipLine={handleMorphFlipLine}
              onMutateColor={handleMorphMutateColor}
              onDamageNode={handleMorphDamage}
            />
          </aside>
        ) : (
          <UnitInspector
            unit={snapshot.selectedUnit}
            sampleUnits={snapshot.sampleUnits}
            onFlipLine={handleFlipLine}
            onSelectUnit={handleSelectUnit}
          />
        )}
        </>
        )}
      </div>
    </div>
  );
}
