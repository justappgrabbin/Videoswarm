import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Circle,
  Grid3X3,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  Square,
} from 'lucide-react';
import { HEXAGRAMS_BY_NUMBER } from './engine/iching.js';
import { DIMENSIONS, DIMENSION_LIST, SwarmEngine } from './engine/swarmEngine.js';
import { SpacetimeVideoRenderer } from './engine/videoRenderer.js';
import type {
  DimensionId,
  EngineSnapshot,
  PerceptionLens,
  PointerTool,
  SwarmUnit,
  VideoMode,
} from './engine/types';
import { DimensionWaveform } from './components/DimensionWaveform';
import { UnitInspector } from './components/UnitInspector';

const FEATURED_HEXAGRAMS = [1, 2, 11, 12, 24, 29, 30, 42, 49, 51, 61, 63, 64];

const VIDEO_MODES: { id: VideoMode; label: string }[] = [
  { id: 'composite', label: 'Composite' },
  { id: 'pure-video', label: 'Pure Video' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'dual-split', label: 'Genotype / Phenotype' },
];

const POINTER_TOOLS: { id: PointerTool; label: string }[] = [
  { id: 'impulse', label: 'Wave' },
  { id: 'probe', label: 'Probe' },
  { id: 'mutate', label: 'Mutate' },
  { id: 'gravity', label: 'Attract' },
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
  const engineRef = useRef<SwarmEngine | null>(null);
  const rendererRef = useRef<SpacetimeVideoRenderer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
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

  const [isPlaying, setIsPlaying] = useState(true);
  const [videoMode, setVideoMode] = useState<VideoMode>('composite');
  const [lens, setLens] = useState<PerceptionLens>('ALL');
  const [pointerTool, setPointerTool] = useState<PointerTool>('impulse');
  const [showMarkers, setShowMarkers] = useState(true);
  const [showLinks, setShowLinks] = useState(true);
  const [showGrid, setShowGrid] = useState(false);

  // Tunable spacetime parameters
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

  // Live cursor coordinate readout
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);

  // Recording state (real-time pure-JS WebM capture)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingNotice, setRecordingNotice] = useState<string | null>(null);

  // Selected hexagram for symbolic field injection
  const [seedHexNum, setSeedHexNum] = useState<number>(11);

  // Throttled React snapshot from the pure-JS engine (12Hz UI updates, 60Hz canvas video)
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

  // Keep refs of live render options so RAF loop runs without re-binding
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

  // Push config updates into the pure JS engine
  useEffect(() => {
    engineRef.current?.setConfig({
      fieldPersistence: persistence,
      coupling,
      mutationRate,
      unitsPerDimension: unitsPerDim,
      dimensionWeights: dimWeights,
    });
  }, [persistence, coupling, mutationRate, unitsPerDim, dimWeights]);

  useEffect(() => {
    engineRef.current?.setPointer({ tool: pointerTool });
  }, [pointerTool]);

  // Main 60fps Pure JavaScript Spacetime Video Loop + Canvas ResizeObserver
  useEffect(() => {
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
  }, [syncSnapshot]);

  // Canvas pointer handlers (direct interactive video synthesis + unit probing)
  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    // In dual-split mode, map right half coordinates cleanly to 0..1 phenotype space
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

    // Clicking near a unit always lets you inspect it in Probe mode, or if clicked directly in other modes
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

  // Interactive controls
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

  // Live WebM Video Recording from Pure JS Canvas (no neural nets, real interactive video capture)
  const handleToggleRecord = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setRecordingNotice('Video capture is unavailable in this browser.');
      return;
    }

    try {
      const stream = canvas.captureStream(30);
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
        a.download = `hexaswarm-spacetime-${Date.now()}.webm`;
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

  const activeLensMeta = lens !== 'ALL' ? DIMENSIONS[lens] : null;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#07090E] text-slate-100 overflow-x-hidden lg:overflow-hidden">
      {/* Top Bar: Strict 3-Zone Contract (Wordmark — 4 Single-Line Nav Links — 1 Primary Action) */}
      <header className="h-14 shrink-0 border-b border-slate-800/90 bg-[#090C13] px-5 flex items-center justify-between gap-8">
        <a
          href="#stage"
          onClick={(e) => {
            e.preventDefault();
            setVideoMode('composite');
          }}
          className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          HexaSwarm
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm" aria-label="Video synthesis view modes">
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

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleToggleRecord}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Circle className="w-3.5 h-3.5 fill-current" />}
            <span>{isRecording ? 'Stop Recording' : 'Record Video'}</span>
          </button>
        </div>
      </header>

      {/* Main Asymmetric Split Console */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Left Control & 5-Dimension Deck */}
        <aside className="w-full lg:w-[316px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/90 bg-[#0B0F17] flex flex-col overflow-y-auto lab-scroll">
          {/* Mobile View Mode Bar */}
          <div className="md:hidden p-3 border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto">
            {VIDEO_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setVideoMode(m.id)}
                className={`px-3 py-1.5 text-xs rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  videoMode === m.id
                    ? 'bg-slate-800 text-amber-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Playback & Canvas Interaction Tool */}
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
              <div className="text-[11px] text-slate-400 mb-1.5">Canvas Pointer Action</div>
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
              <h2 className="font-display text-xs font-semibold text-slate-200">
                Five Dimensions & Perception Lens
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
              <h2 className="font-display text-xs font-semibold text-slate-200">
                I Ching Symbolic Seed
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
            <h2 className="font-display text-xs font-semibold text-slate-200">
              Video Field Parameters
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
        </aside>

        {/* Center Main Video Canvas Stage + Live Waveform Strip */}
        <main id="stage" className="flex-1 min-w-0 flex flex-col bg-[#07090E]">
          {/* Stage Utility Strip (kept inside workspace, never in Top Bar) */}
          <div className="h-10 shrink-0 border-b border-slate-800/80 bg-[#090C13] px-4 flex items-center justify-between gap-4 text-xs">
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
          </div>

          {/* Interactive Real-Time Spacetime Video Canvas */}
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

            {/* Minimal Floating Corner Coordinate Readout */}
            {cursorCoord && (
              <div className="pointer-events-none absolute bottom-3 left-3 bg-[#07090E]/80 border border-slate-800/80 px-2.5 py-1 rounded font-mono tabular-nums text-[11px] text-slate-300">
                S({String(Math.floor(cursorCoord.x * 16)).padStart(2, '0')},
                {String(Math.floor(cursorCoord.y * 16)).padStart(2, '0')}) ·{' '}
                {cursorCoord.x.toFixed(3)}, {cursorCoord.y.toFixed(3)}
              </div>
            )}

            {/* Quiet Dimension Key Overlay in bottom-right */}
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

          {/* Bottom 5D Harmonic Waveform & Dominant Hexagram Strip */}
          <DimensionWaveform
            history={snapshot.history}
            dimensionEnergy={snapshot.dimensionEnergy}
            globalEmergence={snapshot.globalEmergence}
            dominantHexagram={snapshot.dominantHexagram}
            emergentUnitCount={snapshot.emergentUnitCount}
          />
        </main>

        {/* Right Dual-Pair Genotype / Phenotype & I Ching Inspector */}
        <UnitInspector
          unit={snapshot.selectedUnit}
          sampleUnits={snapshot.sampleUnits}
          onFlipLine={handleFlipLine}
          onSelectUnit={handleSelectUnit}
        />
      </div>
    </div>
  );
}
