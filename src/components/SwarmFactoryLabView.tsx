import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Camera,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FlaskConical,
  FolderGit2,
  HardDrive,
  Play,
  RefreshCw,
  Rocket,
  Save,
  Search,
  Sparkles,
  Store,
  Trash2,
  Upload,
  Volume2,
  Wrench,
} from 'lucide-react';
import {
  MEMORY_MECHANICS,
  OPEN_WEIGHT_MODELS,
  OUTPUT_MODALITIES,
  RUNTIME_MODES,
  SELECTION_MECHANICS,
  STARTER_STORE_BLUEPRINTS,
  analyzePureJsSourceToBlueprint,
  runABExperiment,
  validateBlueprint,
} from '../engine/swarmFactory.js';
import { getHexagramByBits } from '../engine/iching.js';
import { locateHexagramInHouse } from '../engine/kleinPrimitives.js';
import { projectAllModalities } from '../engine/multimodalProjections.js';

type SubTab = 'store' | 'factory' | 'lab' | 'weights';

interface SwarmBlueprint {
  id: string;
  name: string;
  tagline: string;
  runtimeMode: string;
  modality: string;
  selectionMechanic: string;
  memoryMechanic: string;
  seedBits: number;
  atoMask: string;
  unitCount: number;
  symmetryFold: number;
  coupling: number;
  mutationRate: number;
  dampingStrength: number;
  branchAngleRad: number;
  stepLength: number;
  geminiRole: string;
  localModelId?: string;
  builtIn?: boolean;
  sourceMeta?: {
    origin?: string;
    owner?: string;
    repo?: string;
    path?: string;
    url?: string;
    lineCount?: number;
    symbols?: string[];
    detectedSignals?: string[];
    excerpt?: string;
  };
}

interface MountedLocalWeight {
  id: string;
  fileName: string;
  format: string;
  sizeBytes: number;
  detail: string;
  mountedAt: string;
}

interface SwarmFactoryLabViewProps {
  onDeployBlueprint: (blueprint: SwarmBlueprint) => Promise<void> | void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}

function labelFor(list: readonly { id: string; label: string }[], id: string): string {
  return list.find((item) => item.id === id)?.label || id;
}

function playShortTone(freqHz: number) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = Math.max(80, Math.min(1800, freqHz || 220));
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 450);
  } catch {
    // WebAudio blocked or unsupported
  }
}

/**
 * Inspect a local weight file's binary header strictly inside the browser (zero upload):
 * parses GGUF magic/version or Safetensors JSON tensor table header cleanly.
 */
async function inspectLocalWeightFile(file: File): Promise<MountedLocalWeight> {
  const lower = file.name.toLowerCase();
  let format = 'Binary Checkpoint';
  let detail = `${formatBytes(file.size)}`;

  try {
    if (lower.endsWith('.gguf')) {
      format = 'GGUF';
      const buf = await file.slice(0, 24).arrayBuffer();
      const view = new DataView(buf);
      const magic = String.fromCharCode(
        view.getUint8(0),
        view.getUint8(1),
        view.getUint8(2),
        view.getUint8(3)
      );
      if (magic === 'GGUF') {
        const version = view.getUint32(4, true);
        const tensorCount = Number(view.getBigUint64(8, true));
        detail = `Verified GGUF v${version} · ${tensorCount} tensors`;
      } else {
        detail = 'GGUF extension (non-standard header)';
      }
    } else if (lower.endsWith('.safetensors')) {
      format = 'Safetensors';
      const lenBuf = await file.slice(0, 8).arrayBuffer();
      const headerLen = Number(new DataView(lenBuf).getBigUint64(0, true));
      if (headerLen > 0 && headerLen < 2_000_000) {
        const hdrText = await file.slice(8, 8 + Math.min(headerLen, 250_000)).text();
        try {
          const parsed = JSON.parse(hdrText);
          const keys = Object.keys(parsed).filter((k) => k !== '__metadata__');
          const dtypes = Array.from(
            new Set(keys.slice(0, 24).map((k) => parsed[k]?.dtype).filter(Boolean))
          );
          detail = `Verified Safetensors · ${keys.length} tensors${dtypes.length ? ` (${dtypes.join(', ')})` : ''}`;
        } catch {
          detail = `Safetensors header ${formatBytes(headerLen)}`;
        }
      }
    } else if (lower.endsWith('.onnx')) {
      format = 'ONNX';
      detail = `ONNX graph (${formatBytes(file.size)})`;
    } else if (lower.endsWith('.bin') || lower.endsWith('.pt') || lower.endsWith('.ckpt')) {
      format = 'PyTorch / Bin';
      detail = `Checkpoint (${formatBytes(file.size)})`;
    }
  } catch {
    detail = `${formatBytes(file.size)} local file`;
  }

  return {
    id: `local-file-${Date.now().toString(36)}`,
    fileName: file.name.slice(0, 120),
    format,
    sizeBytes: file.size,
    detail,
    mountedAt: new Date().toISOString(),
  };
}

/**
 * Side-by-side live visual canvas for each Lab trial:
 * draws either a 6-bit Boolean vector trajectory heatmap or a live 2D projection
 * of the GenotypicSwarmRuntime cells, with instant PNG photo capture.
 */
const LabPreviewCanvas: React.FC<{
  trial: any;
  title: string;
}> = ({ trial, title }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !trial?.preview) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const bitsList: number[] = Array.isArray(trial.preview.trajectoryBits)
      ? trial.preview.trajectoryBits
      : [];

    if (trial.modality === 'boolean-vectors' || trial.modality === 'acoustic-tone') {
      // Draw crisp 6-bit Boolean vector lattice across steps
      const cols = Math.max(1, bitsList.length);
      const padX = 14;
      const padY = 16;
      const cellW = Math.max(4, (w - padX * 2) / cols);
      const cellH = (h - padY * 2) / 6;
      const accent = trial.preview.realizedColorHex || '#38bdf8';

      for (let step = 0; step < bitsList.length; step++) {
        const val = bitsList[step];
        for (let b = 0; b < 6; b++) {
          const on = ((val >> (5 - b)) & 1) === 1;
          ctx.fillStyle = on ? accent : 'rgba(30, 41, 59, 0.55)';
          ctx.fillRect(
            padX + step * cellW + 1,
            padY + b * cellH + 1.5,
            Math.max(2, cellW - 2),
            Math.max(4, cellH - 3)
          );
        }
      }
    } else {
      // Draw live cellular projection from GenotypicSwarmRuntime + trajectory wave
      const cells: any[] = Array.isArray(trial.preview.cells) ? trial.preview.cells : [];
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.24;

      // Trajectory ribbon along bottom
      if (bitsList.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 1.5;
        bitsList.forEach((bVal, idx) => {
          const px = 10 + (idx / Math.max(1, bitsList.length - 1)) * (w - 20);
          const py = h - 12 - (bVal / 63) * 28;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Links between consecutive cells
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      for (let i = 1; i < cells.length; i++) {
        const a = cells[i - 1].pos || [0, 0, 0];
        const b = cells[i].pos || [0, 0, 0];
        ctx.beginPath();
        ctx.moveTo(cx + a[0] * scale, cy - a[1] * scale);
        ctx.lineTo(cx + b[0] * scale, cy - b[1] * scale);
        ctx.stroke();
      }

      // Cells
      for (const c of cells) {
        const p = c.pos || [0, 0, 0];
        const px = cx + p[0] * scale;
        const py = cy - p[1] * scale;
        const r = Math.max(3, Math.min(12, (c.radius || 0.2) * 26));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = c.color || trial.preview.realizedColorHex || '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }, [trial]);

  const handleDownloadPhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-${(trial?.blueprintId || 'unit').replace(/[^a-z0-9_-]/gi, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="rounded border border-slate-800/90 bg-[#090C13] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <div className="font-medium text-slate-100 truncate">{title}</div>
          <div className="text-[11px] text-slate-400 truncate">
            {labelFor(RUNTIME_MODES, trial.runtimeMode)} · {labelFor(OUTPUT_MODALITIES, trial.modality)}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => playShortTone(trial.preview?.toneHz || 220)}
            className="px-2 py-1 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer"
            title="Play projected Tone Hz"
          >
            <Volume2 className="w-3 h-3" />
            <span className="font-mono tabular-nums">{Math.round(trial.preview?.toneHz || 220)}Hz</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPhoto}
            className="px-2 py-1 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer"
            title="Save preview frame as PNG photo"
          >
            <Camera className="w-3 h-3" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={340}
        height={138}
        className="w-full h-[138px] rounded border border-slate-800/80 bg-[#07090E] block"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
        <span>House: {trial.houseLocation?.houseName || '—'}</span>
        <span>
          Cells {trial.metrics?.cellCount ?? 0} · Coverage {trial.metrics?.stateCoveragePct ?? 0}%
        </span>
      </div>
    </div>
  );
};

export const SwarmFactoryLabView: React.FC<SwarmFactoryLabViewProps> = ({ onDeployBlueprint }) => {
  const [subTab, setSubTab] = useState<SubTab>('store');
  const [blueprints, setBlueprints] = useState<SwarmBlueprint[]>(() =>
    STARTER_STORE_BLUEPRINTS.map((b) => validateBlueprint(b) as SwarmBlueprint)
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Provider readiness from server
  const [providers, setProviders] = useState({
    geminiConfigured: false,
    byoAiConfigured: false,
    byoAiModel: 'qwen2.5:1.5b',
    localMediaRunnerConfigured: false,
  });

  // Store filters
  const [runtimeFilter, setRuntimeFilter] = useState<string>('all');
  const [modalityFilter, setModalityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  // Factory Draft State
  const [draft, setDraft] = useState<SwarmBlueprint>(
    () => validateBlueprint(STARTER_STORE_BLUEPRINTS[0]) as SwarmBlueprint
  );
  const [aiProviderChoice, setAiProviderChoice] = useState<'gemini' | 'byo'>('gemini');
  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProposalNote, setAiProposalNote] = useState<{ rationale: string; hypothesis: string; model?: string } | null>(
    null
  );

  // GitHub Pure JS Piece Importer State
  const [ghOwner, setGhOwner] = useState('justappgrabbin');
  const [ghRepos, setGhRepos] = useState<any[]>([]);
  const [ghSelectedRepo, setGhSelectedRepo] = useState<any | null>(null);
  const [ghFiles, setGhFiles] = useState<any[]>([]);
  const [ghLoading, setGhLoading] = useState(false);
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedName, setPastedName] = useState('custom-swarm-piece.js');
  const [pastedCode, setPastedCode] = useState('');

  // A/B Mechanic Lab State
  const [labAId, setLabAId] = useState<string>(STARTER_STORE_BLUEPRINTS[0].id);
  const [labBId, setLabBId] = useState<string>(STARTER_STORE_BLUEPRINTS[3].id);
  const [labTicks, setLabTicks] = useState<number>(120);
  const [labSeeds, setLabSeeds] = useState<number>(3);
  const [labRunning, setLabRunning] = useState(false);
  const [experiment, setExperiment] = useState<any | null>(null);
  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critique, setCritique] = useState<any | null>(null);

  // Local Open Weights & Hardware State
  const [webGpuInfo, setWebGpuInfo] = useState<string>('Checking WebGPU...');
  const [storageInfo, setStorageInfo] = useState<string>('Checking storage...');
  const [hfRepoInput, setHfRepoInput] = useState<string>('udgamlabs/Chitra-Tiny');
  const [hfLookupLoading, setHfLookupLoading] = useState(false);
  const [hfManifest, setHfManifest] = useState<any | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mountedWeights, setMountedWeights] = useState<MountedLocalWeight[]>(() => {
    try {
      const saved = localStorage.getItem('hexaswarm_mounted_weights_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const localWeightFileRef = useRef<HTMLInputElement | null>(null);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    setErrorMsg(null);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  // Load Store catalog & Provider status from server
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storeResp, modelsResp] = await Promise.all([
          fetch('/api/factory/store'),
          fetch('/api/factory/models/catalog'),
        ]);
        if (storeResp.ok) {
          const data = await storeResp.json();
          if (active && Array.isArray(data.blueprints) && data.blueprints.length > 0) {
            setBlueprints(data.blueprints);
          }
        }
        if (modelsResp.ok) {
          const mdata = await modelsResp.json();
          if (active && mdata.providers) {
            setProviders(mdata.providers);
          }
        }
      } catch {
        // Offline isomorphic fallback stays functional
      }
    })();

    // Real browser WebGPU & Storage quota inspection
    (async () => {
      try {
        const nav: any = navigator;
        if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
          const adapter = await nav.gpu.requestAdapter();
          if (active) {
            setWebGpuInfo(adapter ? 'WebGPU adapter available' : 'WebGPU API present (no adapter)');
          }
        } else if (active) {
          setWebGpuInfo('WebGPU unavailable (CPU / Local Runner mode)');
        }
      } catch {
        if (active) setWebGpuInfo('WebGPU unavailable');
      }
      try {
        if (navigator.storage && navigator.storage.estimate) {
          const est = await navigator.storage.estimate();
          if (active && est.quota) {
            setStorageInfo(`${formatBytes(est.usage || 0)} used / ${formatBytes(est.quota)} browser quota`);
          }
        } else if (active) {
          setStorageInfo('Browser storage API unavailable');
        }
      } catch {
        if (active) setStorageInfo('Browser storage API unavailable');
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const filteredBlueprints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blueprints.filter((bp) => {
      if (runtimeFilter !== 'all' && bp.runtimeMode !== runtimeFilter) return false;
      if (modalityFilter !== 'all' && bp.modality !== modalityFilter) return false;
      if (
        q &&
        !bp.name.toLowerCase().includes(q) &&
        !bp.tagline.toLowerCase().includes(q) &&
        !bp.selectionMechanic.toLowerCase().includes(q) &&
        !bp.memoryMechanic.toLowerCase().includes(q) &&
        !(bp.localModelId || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [blueprints, runtimeFilter, modalityFilter, searchQuery]);

  // Save draft to server Store
  const handleSaveToStore = async (bpToSave: SwarmBlueprint = draft) => {
    setErrorMsg(null);
    const validated = validateBlueprint(bpToSave) as SwarmBlueprint;
    try {
      const resp = await fetch('/api/factory/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprint: validated }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Save failed');
      }
      setBlueprints(data.blueprints);
      setDraft(data.blueprint);
      flash(`Saved "${data.blueprint.name}" to Swarm Store.`);
    } catch {
      // Local fallback if backend offline
      const custom = { ...validated, builtIn: false };
      setBlueprints((prev) => [custom, ...prev.filter((b) => b.id !== custom.id)]);
      flash(`Saved "${custom.name}" locally in Swarm Store.`);
    }
  };

  const handleDeleteBlueprint = async (id: string) => {
    try {
      const resp = await fetch(`/api/factory/store/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await resp.json();
      if (resp.ok && data.ok) {
        setBlueprints(data.blueprints);
        flash('Removed custom blueprint from Store.');
      }
    } catch {
      setBlueprints((prev) => prev.filter((b) => b.id !== id));
    }
  };

  const handleForkBlueprint = (bp: SwarmBlueprint) => {
    const forked = validateBlueprint({
      ...bp,
      id: `${bp.id}-fork-${Date.now().toString(36).slice(-4)}`,
      name: `${bp.name} (Fork)`,
      builtIn: false,
    }) as SwarmBlueprint;
    setDraft(forked);
    setSubTab('factory');
    flash(`Forked "${bp.name}" into Unit Factory.`);
  };

  const handleExportStoreJson = () => {
    const blob = new Blob([JSON.stringify(blueprints, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-store-blueprints.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    flash('Exported Swarm Store catalog (.json).');
  };

  const handleImportStoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const items = Array.isArray(parsed) ? parsed : [parsed];
        let count = 0;
        for (const item of items.slice(0, 12)) {
          const clean = validateBlueprint({ ...item, builtIn: false }) as SwarmBlueprint;
          await handleSaveToStore(clean);
          count++;
        }
        flash(`Imported ${count} blueprint(s) from JSON.`);
      } catch {
        setErrorMsg('Could not parse blueprint JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // GitHub Pure JS Repository & File Browser
  const handleBrowseGithubRepos = async () => {
    setGhLoading(true);
    setErrorMsg(null);
    setGhSelectedRepo(null);
    setGhFiles([]);
    try {
      const resp = await fetch(`/api/factory/github/repos?owner=${encodeURIComponent(ghOwner.trim())}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Could not fetch repositories');
      }
      setGhRepos(data.repos || []);
      flash(`Loaded ${data.repos?.length || 0} public repositories for ${data.owner}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to browse GitHub repositories.');
    } finally {
      setGhLoading(false);
    }
  };

  const handleSelectGithubRepo = async (repo: any) => {
    setGhSelectedRepo(repo);
    setGhLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(
        `/api/factory/github/files?owner=${encodeURIComponent(ghOwner.trim())}&repo=${encodeURIComponent(repo.name)}&branch=${encodeURIComponent(repo.defaultBranch || 'main')}`
      );
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Could not list files');
      }
      setGhFiles(data.files || []);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not list repository files.');
    } finally {
      setGhLoading(false);
    }
  };

  const handleImportGithubFile = async (filePath: string, useGemini: boolean) => {
    if (!ghSelectedRepo) return;
    setGhLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/factory/github/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: ghOwner.trim(),
          repo: ghSelectedRepo.name,
          branch: ghSelectedRepo.defaultBranch || 'main',
          path: filePath,
          useGemini,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Import failed');
      }
      setDraft(data.blueprint);
      setAiProposalNote({
        rationale: data.rationale,
        hypothesis: data.testHypothesis,
        model: useGemini ? 'gemini-4-hydrogen' : 'Pure JS Static Analyzer',
      });
      flash(`Imported Pure JS piece "${filePath}" into Factory.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to import GitHub Pure JS piece.');
    } finally {
      setGhLoading(false);
    }
  };

  const handleImportPastedJs = async (useGemini: boolean) => {
    if (!pastedCode.trim()) {
      setErrorMsg('Paste a Pure JavaScript snippet first.');
      return;
    }
    setGhLoading(true);
    setErrorMsg(null);
    try {
      if (!useGemini) {
        const extracted = analyzePureJsSourceToBlueprint(pastedCode, {
          name: pastedName.replace(/\.js$/i, ''),
          path: pastedName,
        });
        setDraft(extracted.blueprint as SwarmBlueprint);
        setAiProposalNote({
          rationale: `Static zero-eval analysis detected ${extracted.analysis.detectedSignals.join(', ')} (${extracted.analysis.lineCount} lines, ${extracted.analysis.symbols.length} symbols).`,
          hypothesis: `Compare your Pure JS piece against a Store baseline in the A/B Mechanic Lab.`,
          model: 'Pure JS Static Analyzer',
        });
        flash(`Extracted Pure JS piece "${pastedName}" into Factory.`);
      } else {
        const resp = await fetch('/api/factory/github/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawCode: pastedCode, name: pastedName, path: pastedName, useGemini: true }),
        });
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || 'Gemini import failed');
        setDraft(data.blueprint);
        setAiProposalNote({
          rationale: data.rationale,
          hypothesis: data.testHypothesis,
          model: 'gemini-4-hydrogen',
        });
        flash(`Analyzed "${pastedName}" with Gemini 4 into Factory.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not import pasted JavaScript.');
    } finally {
      setGhLoading(false);
    }
  };

  // Gemini 4 or Server-Side BYO AI Rule Co-Designer
  const handleAiSynthesize = async () => {
    if (!aiGoal.trim()) {
      setErrorMsg('Describe what you want to test or improve on this unit.');
      return;
    }
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const endpoint = aiProviderChoice === 'gemini' ? '/api/factory/gemini-design' : '/api/factory/byo-design';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: aiGoal.trim(),
          baseBlueprint: draft,
          model: draft.localModelId || providers.byoAiModel,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'AI design request failed');
      }
      setDraft(data.proposedBlueprint);
      setAiProposalNote({
        rationale: data.rationale,
        hypothesis: data.testHypothesis,
        model: data.model,
      });
      flash(`Synthesized "${data.proposedBlueprint.name}" via ${data.model}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI synthesis failed.');
    } finally {
      setAiLoading(false);
    }
  };

  // A/B Mechanic Lab Execution
  const findBlueprintById = useCallback(
    (id: string): SwarmBlueprint => {
      if (id === '__factory_draft__') return draft;
      return blueprints.find((b) => b.id === id) || blueprints[0];
    },
    [blueprints, draft]
  );

  const handleRunABExperiment = async (overrideA?: SwarmBlueprint, overrideB?: SwarmBlueprint) => {
    setLabRunning(true);
    setErrorMsg(null);
    setCritique(null);
    const bpA = overrideA || findBlueprintById(labAId);
    const bpB = overrideB || findBlueprintById(labBId);
    try {
      const resp = await fetch('/api/factory/experiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprintA: bpA, blueprintB: bpB, ticks: labTicks, seeds: labSeeds }),
      });
      const data = await resp.json();
      if (resp.ok && data.ok) {
        setExperiment(data.experiment);
        return;
      }
      throw new Error(data.error || 'Server experiment failed');
    } catch {
      // Deterministic isomorphic fallback runs identical math locally
      const localExp = runABExperiment(bpA, bpB, { ticks: labTicks, seeds: labSeeds });
      setExperiment(localExp);
    } finally {
      setLabRunning(false);
    }
  };

  const handleRequestGeminiCritique = async () => {
    if (!experiment) return;
    setCritiqueLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/factory/gemini-critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experiment }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Critique failed');
      }
      setCritique(data.critique);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not fetch Gemini Lab critique.');
    } finally {
      setCritiqueLoading(false);
    }
  };

  const handleApplyCritiquePatchAndRerun = async () => {
    if (!critique?.suggestedPatch) return;
    const baseB = findBlueprintById(labBId);
    const patchedB = validateBlueprint({
      ...baseB,
      ...critique.suggestedPatch,
      id: `${baseB.id}-iter`,
      name: `${baseB.name.replace(/\s*\(Iter\)$/, '')} (Iter)`,
      builtIn: false,
    }) as SwarmBlueprint;
    setDraft(patchedB);
    setLabBId('__factory_draft__');
    await handleRunABExperiment(findBlueprintById(labAId), patchedB);
    flash('Applied Gemini Challenger patch and re-ran A/B experiment.');
  };

  // Hugging Face real open-weights lookup
  const handleInspectHfRepo = async (repoStr: string) => {
    setHfRepoInput(repoStr);
    setHfLookupLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/factory/models/hf-files?repo=${encodeURIComponent(repoStr.trim())}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Hugging Face lookup failed');
      }
      setHfManifest(data);
      flash(`Loaded ${data.files?.length || 0} downloadable files for ${data.repo}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not inspect Hugging Face repository.');
    } finally {
      setHfLookupLoading(false);
    }
  };

  const handleMountLocalWeight = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mounted = await inspectLocalWeightFile(file);
    const next = [mounted, ...mountedWeights.filter((m) => m.fileName !== mounted.fileName)].slice(0, 12);
    setMountedWeights(next);
    try {
      localStorage.setItem('hexaswarm_mounted_weights_v1', JSON.stringify(next));
    } catch {
      // ignore quota error
    }
    setDraft((prev) => ({
      ...prev,
      runtimeMode: 'local-weights',
      localModelId: mounted.fileName,
    }));
    flash(`Mounted local checkpoint "${mounted.fileName}" (${mounted.detail}).`);
    e.target.value = '';
  };

  const handleCopyCommand = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const handleExportMediaConditioningPack = (modelName: string) => {
    const hex = getHexagramByBits(draft.seedBits);
    const mod = projectAllModalities(draft.seedBits, { tone: (draft.seedBits % 6) + 1, colorChannel: draft.symmetryFold });
    const pack = {
      schema: 'hexaswarm-local-media-pack-v1',
      exportedAt: new Date().toISOString(),
      targetModel: modelName,
      blueprint: {
        id: draft.id,
        name: draft.name,
        modality: draft.modality,
        seedBits: draft.seedBits,
        seedBinary: draft.seedBits.toString(2).padStart(6, '0'),
        hexagram: { number: hex.number, name: hex.name, unicode: hex.unicode },
        atoMask: draft.atoMask,
        symmetryFold: draft.symmetryFold,
        coupling: draft.coupling,
        mutationRate: draft.mutationRate,
      },
      conditioning: {
        deterministicSeed: 42064 + draft.seedBits * 137 + parseInt(draft.atoMask, 2),
        paletteHex: [mod.color.sourceOffered.hex, mod.color.realizedCondition.hex],
        acousticToneHz: mod.tone.frequencyHz,
        suggestedPrompt: `Generative structural swarm form derived from Hexagram ${hex.number} (${hex.name}), ${draft.symmetryFold}-fold radial symmetry, ATO transformation mask ${draft.atoMask}, primary chromatic condition ${mod.color.realizedCondition.hex}, crisp studio lighting`,
        recommendedVideoFrames: draft.modality === 'video-synth' ? 49 : 1,
        recommendedResolution: modelName.toLowerCase().includes('chitra') ? '256x256' : '832x480',
      },
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-${modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pack.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    flash(`Exported ${modelName} local conditioning pack (.json).`);
  };

  // Computed Factory preview metadata
  const draftHex = useMemo(() => getHexagramByBits(draft.seedBits), [draft.seedBits]);
  const draftHouse = useMemo(() => locateHexagramInHouse(draft.seedBits), [draft.seedBits]);
  const draftMod = useMemo(
    () => projectAllModalities(draft.seedBits, { tone: (draft.seedBits % 6) + 1, colorChannel: draft.symmetryFold }),
    [draft.seedBits, draft.symmetryFold]
  );

  const toggleSeedBit = (bitIdx: number) => {
    setDraft((prev) => ({ ...prev, seedBits: (prev.seedBits ^ (1 << bitIdx)) & 63 }));
  };

  const toggleAtoBit = (charIdx: number) => {
    setDraft((prev) => {
      const arr = prev.atoMask.padStart(6, '1').split('');
      arr[charIdx] = arr[charIdx] === '1' ? '0' : '1';
      return { ...prev, atoMask: arr.join('') };
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#07090E] text-slate-100 overflow-hidden">
      {/* Sub-Navigation Bar */}
      <div className="shrink-0 border-b border-slate-800/90 bg-[#0B0F17] px-5 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'store', label: 'Swarm Store', icon: Store },
              { id: 'factory', label: 'Unit Factory & GitHub JS', icon: Wrench },
              { id: 'lab', label: 'A/B Mechanic Lab', icon: FlaskConical },
              { id: 'weights', label: 'Local Weights & BYO AI', icon: HardDrive },
            ] as { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-3 py-1.5 text-xs rounded flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-amber-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-400">
          <span>{blueprints.length} Blueprints</span>
          <span className="text-slate-700">·</span>
          <span>Gemini 4: {providers.geminiConfigured ? 'Ready' : 'Key via Secrets'}</span>
          <span className="text-slate-700">·</span>
          <span>BYO AI: {providers.byoAiConfigured ? providers.byoAiModel : 'Server Env Optional'}</span>
        </div>
      </div>

      {/* Inline Feedback Banners */}
      {(notice || errorMsg) && (
        <div
          className={`shrink-0 px-5 py-2 text-xs border-b flex items-center justify-between gap-3 ${
            errorMsg
              ? 'bg-rose-950/50 border-rose-900/70 text-rose-200'
              : 'bg-emerald-950/40 border-emerald-900/60 text-emerald-200'
          }`}
        >
          <span>{errorMsg || notice}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setNotice(null);
            }}
            className="text-slate-400 hover:text-slate-100 text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Scrollable Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto lab-scroll p-5">
        {/* ======================== TAB 1: SWARM STORE ======================== */}
        {subTab === 'store' && (
          <div className="max-w-7xl mx-auto space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <h1 className="font-display text-lg font-semibold text-slate-100">
                  Swarm Blueprint Store
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Browse Pure JavaScript, Hybrid, Gemini 4, Local Weights, and BYO AI swarm units. Fork any unit into the Factory, race two units in the A/B Lab, or deploy live.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('factory')}
                  className="px-3 py-1.5 text-xs rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderGit2 className="w-3.5 h-3.5" />
                  <span>Import GitHub Pure JS</span>
                </button>
                <button
                  type="button"
                  onClick={() => importJsonRef.current?.click()}
                  className="px-3 py-1.5 text-xs rounded border border-slate-800 hover:bg-slate-800 text-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={importJsonRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportStoreJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleExportStoreJson}
                  className="px-3 py-1.5 text-xs rounded border border-slate-800 hover:bg-slate-800 text-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Catalog</span>
                </button>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search swarms, mechanics, models..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-slate-800 bg-[#0B0F17] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
                />
              </div>

              <div className="flex items-center gap-1 bg-[#0B0F17] border border-slate-800 rounded p-1 overflow-x-auto">
                {[{ id: 'all', label: 'All Runtimes' }, ...RUNTIME_MODES].map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => setRuntimeFilter(rm.id)}
                    className={`px-2.5 py-1 text-[11px] rounded whitespace-nowrap cursor-pointer ${
                      runtimeFilter === rm.id
                        ? 'bg-slate-800 text-amber-300 font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {rm.label}
                  </button>
                ))}
              </div>

              <select
                value={modalityFilter}
                onChange={(e) => setModalityFilter(e.target.value)}
                aria-label="Filter by output modality"
                className="px-2.5 py-1.5 text-xs rounded border border-slate-800 bg-[#0B0F17] text-slate-200 focus:outline-none focus:border-amber-500/60"
              >
                <option value="all">All Modalities</option>
                {OUTPUT_MODALITIES.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Catalog Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredBlueprints.map((bp) => {
                const hex = getHexagramByBits(bp.seedBits);
                return (
                  <div
                    key={bp.id}
                    className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-display text-sm font-semibold text-slate-100 truncate">
                            {bp.name}
                          </h2>
                          <div className="mt-0.5 text-[11px] text-amber-300/90 font-medium">
                            {labelFor(RUNTIME_MODES, bp.runtimeMode)}
                            <span className="text-slate-600 mx-1.5">·</span>
                            <span className="text-sky-300">{labelFor(OUTPUT_MODALITIES, bp.modality)}</span>
                          </div>
                        </div>
                        <span
                          className="font-mono text-xl leading-none text-slate-200 shrink-0"
                          title={`Hexagram #${hex.number} ${hex.name}`}
                        >
                          {hex.unicode}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{bp.tagline}</p>

                      {/* Clean Unboxed Specs */}
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 border-t border-slate-800/70 text-[11px] font-mono tabular-nums">
                        <div className="text-slate-500 truncate">
                          Select: <span className="text-slate-300">{labelFor(SELECTION_MECHANICS, bp.selectionMechanic)}</span>
                        </div>
                        <div className="text-slate-500 truncate">
                          Memory: <span className="text-slate-300">{labelFor(MEMORY_MECHANICS, bp.memoryMechanic)}</span>
                        </div>
                        <div className="text-slate-500">
                          Seed: <span className="text-slate-200">{bp.seedBits.toString(2).padStart(6, '0')}</span>
                        </div>
                        <div className="text-slate-500">
                          ATO: <span className="text-amber-300">{bp.atoMask}</span>
                        </div>
                        <div className="text-slate-500">
                          Units: <span className="text-slate-200">{bp.unitCount} · {bp.symmetryFold}-fold</span>
                        </div>
                        <div className="text-slate-500">
                          Cpl/Mut: <span className="text-slate-200">{bp.coupling} / {bp.mutationRate}</span>
                        </div>
                      </div>

                      {bp.localModelId && (
                        <div className="text-[11px] font-mono text-emerald-300/90 truncate">
                          Weights: {bp.localModelId}
                        </div>
                      )}

                      {bp.sourceMeta?.repo && (
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          Source: {bp.sourceMeta.owner}/{bp.sourceMeta.repo}/{bp.sourceMeta.path}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => onDeployBlueprint(bp)}
                        className="px-2.5 py-1.5 text-[11px] font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Rocket className="w-3 h-3" />
                        <span>Deploy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleForkBlueprint(bp)}
                        className="px-2.5 py-1.5 text-[11px] rounded border border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer"
                      >
                        Fork
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLabAId(bp.id);
                          setSubTab('lab');
                          flash(`Loaded "${bp.name}" as Lab Unit A.`);
                        }}
                        className="px-2 py-1.5 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 cursor-pointer"
                      >
                        Lab A
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLabBId(bp.id);
                          setSubTab('lab');
                          flash(`Loaded "${bp.name}" as Lab Unit B.`);
                        }}
                        className="px-2 py-1.5 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 cursor-pointer"
                      >
                        Lab B
                      </button>
                      {!bp.builtIn && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBlueprint(bp.id)}
                          className="ml-auto p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                          title="Delete custom blueprint"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================== TAB 2: UNIT FACTORY & GITHUB PURE JS ======================== */}
        {subTab === 'factory' && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 Columns: GitHub Pure JS Piece Importer + Modular Mechanic Editor */}
            <div className="lg:col-span-7 space-y-5">
              {/* GitHub Pure JS Piece Importer */}
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <FolderGit2 className="w-4 h-4 text-amber-400" />
                      <span>Import Pure JS Pieces from GitHub or Snippet</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Pull Pure JS files from your GitHub repositories (zero-eval static extraction) and immediately remix or A/B test them in HexaSwarm.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPasteMode((p) => !p)}
                    className="px-2.5 py-1 text-[11px] rounded border border-slate-700 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{pasteMode ? 'Browse GitHub Repos' : 'Paste Pure JS Instead'}</span>
                  </button>
                </div>

                {!pasteMode ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ghOwner}
                        onChange={(e) => setGhOwner(e.target.value)}
                        placeholder="GitHub username (e.g. justappgrabbin)"
                        className="flex-1 px-3 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                      />
                      <button
                        type="button"
                        onClick={handleBrowseGithubRepos}
                        disabled={ghLoading}
                        className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${ghLoading ? 'animate-spin' : ''}`} />
                        <span>Browse Repos</span>
                      </button>
                    </div>

                    {ghRepos.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto lab-scroll pr-1">
                        {ghRepos.map((repo) => {
                          const selected = ghSelectedRepo?.name === repo.name;
                          return (
                            <button
                              key={repo.name}
                              type="button"
                              onClick={() => handleSelectGithubRepo(repo)}
                              className={`text-left px-2.5 py-2 rounded border text-xs transition-colors cursor-pointer ${
                                selected
                                  ? 'border-amber-500/60 bg-slate-800/80 text-slate-100'
                                  : 'border-slate-800/80 bg-[#07090E] text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-medium truncate">{repo.name}</span>
                                <span className="text-[10px] text-slate-500 shrink-0">{repo.language}</span>
                              </div>
                              {repo.description && (
                                <div className="text-[10px] text-slate-500 truncate mt-0.5">{repo.description}</div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {ghSelectedRepo && (
                      <div className="border-t border-slate-800/80 pt-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-mono">
                            {ghOwner}/{ghSelectedRepo.name} ({ghFiles.length} code files)
                          </span>
                          <span>Pure JS files listed first</span>
                        </div>
                        <div className="max-h-44 overflow-y-auto lab-scroll space-y-1 pr-1">
                          {ghFiles.map((f) => (
                            <div
                              key={f.path}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#07090E] border border-slate-800/70 text-[11px]"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <FileCode2
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    f.isPureJs ? 'text-amber-400' : 'text-slate-500'
                                  }`}
                                />
                                <span className="font-mono text-slate-200 truncate">{f.path}</span>
                                <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                                  {formatBytes(f.size)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={ghLoading}
                                  onClick={() => handleImportGithubFile(f.path, false)}
                                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                                >
                                  Extract JS
                                </button>
                                <button
                                  type="button"
                                  disabled={ghLoading}
                                  onClick={() => handleImportGithubFile(f.path, true)}
                                  className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer"
                                  title="Analyze this JS module with Gemini 4"
                                >
                                  + Gemini
                                </button>
                              </div>
                            </div>
                          ))}
                          {ghFiles.length === 0 && !ghLoading && (
                            <div className="text-xs text-slate-500 py-2">
                              No JS/TS/JSON files found on branch {ghSelectedRepo.defaultBranch}.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={pastedName}
                      onChange={(e) => setPastedName(e.target.value)}
                      placeholder="module-name.js"
                      className="w-full px-3 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    />
                    <textarea
                      rows={5}
                      value={pastedCode}
                      onChange={(e) => setPastedCode(e.target.value)}
                      placeholder="Paste Pure JavaScript (e.g., bitwise hexagram transforms, oscillator loops, Klein ATO functions)..."
                      className="w-full p-2.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/60"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={ghLoading}
                        onClick={() => handleImportPastedJs(false)}
                        className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                      >
                        Instant Pure JS Extract
                      </button>
                      <button
                        type="button"
                        disabled={ghLoading}
                        onClick={() => handleImportPastedJs(true)}
                        className="px-3 py-1.5 text-xs font-medium rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Analyze with Gemini 4</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Modular Unit Mechanics Composer */}
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100">
                      Unit Mechanics Composer
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Swap selection rules, memory subsystems, 6-bit registers, and Klein ATO masks to test unit upgrades.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveToStore(draft)}
                      className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save to Store</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLabBId('__factory_draft__');
                        setSubTab('lab');
                        handleRunABExperiment(findBlueprintById(labAId), draft);
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Test in Lab</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeployBlueprint(draft)}
                      className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>Deploy Live</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Blueprint Name</span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Runtime Engine</span>
                    <select
                      value={draft.runtimeMode}
                      onChange={(e) => setDraft((p) => ({ ...p, runtimeMode: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    >
                      {RUNTIME_MODES.map((rm) => (
                        <option key={rm.id} value={rm.id}>
                          {rm.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="text-slate-400">Tagline / Hypothesis</span>
                    <input
                      type="text"
                      value={draft.tagline}
                      onChange={(e) => setDraft((p) => ({ ...p, tagline: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-200"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Output Modality</span>
                    <select
                      value={draft.modality}
                      onChange={(e) => setDraft((p) => ({ ...p, modality: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    >
                      {OUTPUT_MODALITIES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Bound Open Weights / BYO Model (Optional)</span>
                    <select
                      value={draft.localModelId || ''}
                      onChange={(e) => setDraft((p) => ({ ...p, localModelId: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    >
                      <option value="">None (Pure JS / Gemini)</option>
                      {OPEN_WEIGHT_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.family})
                        </option>
                      ))}
                      {mountedWeights.map((mw) => (
                        <option key={mw.id} value={mw.fileName}>
                          Mounted: {mw.fileName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Selection Mechanic</span>
                    <select
                      value={draft.selectionMechanic}
                      onChange={(e) => setDraft((p) => ({ ...p, selectionMechanic: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    >
                      {SELECTION_MECHANICS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Memory / Learning Subsystem</span>
                    <select
                      value={draft.memoryMechanic}
                      onChange={(e) => setDraft((p) => ({ ...p, memoryMechanic: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                    >
                      {MEMORY_MECHANICS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Clickable 6-Bit Registers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/70">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">6-Bit Seed Register</span>
                      <span className="font-mono text-slate-200">
                        {draft.seedBits.toString(2).padStart(6, '0')} (#{draftHex.number})
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {[5, 4, 3, 2, 1, 0].map((bitIdx) => {
                        const on = ((draft.seedBits >> bitIdx) & 1) === 1;
                        return (
                          <button
                            key={bitIdx}
                            type="button"
                            onClick={() => toggleSeedBit(bitIdx)}
                            className={`py-1.5 font-mono text-xs rounded border cursor-pointer ${
                              on
                                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 font-semibold'
                                : 'bg-[#07090E] border-slate-800 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {on ? '1' : '0'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Klein ATO Mask (1=Same · 0=Flip)</span>
                      <span className="font-mono text-amber-300">{draft.atoMask}</span>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {draft.atoMask.padStart(6, '1').split('').map((ch, idx) => {
                        const on = ch === '1';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleAtoBit(idx)}
                            className={`py-1.5 font-mono text-xs rounded border cursor-pointer ${
                              on
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 font-semibold'
                                : 'bg-[#07090E] border-slate-800 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Numeric Physics Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3 pt-2 border-t border-slate-800/70 text-[11px]">
                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Unit Count</span>
                      <span className="font-mono tabular-nums text-slate-200">{draft.unitCount}</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={48}
                      step={2}
                      value={draft.unitCount}
                      onChange={(e) => setDraft((p) => ({ ...p, unitCount: Number(e.target.value) }))}
                      className="lab-slider"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Symmetry Fold</span>
                      <span className="font-mono tabular-nums text-slate-200">{draft.symmetryFold}-fold</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      step={1}
                      value={draft.symmetryFold}
                      onChange={(e) => setDraft((p) => ({ ...p, symmetryFold: Number(e.target.value) }))}
                      className="lab-slider"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Coupling</span>
                      <span className="font-mono tabular-nums text-slate-200">{draft.coupling.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={draft.coupling}
                      onChange={(e) => setDraft((p) => ({ ...p, coupling: Number(e.target.value) }))}
                      className="lab-slider"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Mutation Rate</span>
                      <span className="font-mono tabular-nums text-slate-200">{draft.mutationRate.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={1}
                      step={0.02}
                      value={draft.mutationRate}
                      onChange={(e) => setDraft((p) => ({ ...p, mutationRate: Number(e.target.value) }))}
                      className="lab-slider"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Damping Strength</span>
                      <span className="font-mono tabular-nums text-slate-200">{draft.dampingStrength.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={draft.dampingStrength}
                      onChange={(e) => setDraft((p) => ({ ...p, dampingStrength: Number(e.target.value) }))}
                      className="lab-slider"
                    />
                  </label>
                </div>
              </section>
            </div>

            {/* Right 5 Columns: AI Rule Co-Designer (Gemini 4 / BYO AI) + Live Modality Projection */}
            <div className="lg:col-span-5 space-y-5">
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>AI Rule Co-Designer</span>
                  </h2>
                  <div className="flex items-center gap-1 bg-[#07090E] border border-slate-800 rounded p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAiProviderChoice('gemini')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        aiProviderChoice === 'gemini'
                          ? 'bg-slate-800 text-amber-300 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      Gemini 4
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiProviderChoice('byo')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        aiProviderChoice === 'byo'
                          ? 'bg-slate-800 text-emerald-300 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      BYO AI
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {aiProviderChoice === 'gemini'
                    ? 'Uses server-side Gemini 4 to translate your plain-English unit improvement idea into validated HexaSwarm mechanics.'
                    : `Routes through your server-configured BYO OpenAI-compatible endpoint (Ollama / LM Studio running ${providers.byoAiModel}).`}
                </p>

                <textarea
                  rows={3}
                  value={aiGoal}
                  onChange={(e) => setAiGoal(e.target.value)}
                  placeholder="Example: Make a low-oscillation Boolean vector swarm that maximizes 64-state exploration while keeping structural strain under 0.2..."
                  className="w-full p-2.5 text-xs rounded border border-slate-800 bg-[#07090E] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
                />

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiSynthesize}
                  className="w-full py-2 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {aiLoading
                      ? 'Synthesizing Mechanics...'
                      : aiProviderChoice === 'gemini'
                        ? 'Synthesize with Gemini 4'
                        : 'Synthesize with BYO AI'}
                  </span>
                </button>

                {aiProposalNote && (
                  <div className="rounded border border-slate-800 bg-[#07090E] p-3 space-y-2 text-xs">
                    <div className="text-[11px] font-mono text-amber-300">
                      Source: {aiProposalNote.model || 'Architect'}
                    </div>
                    <p className="text-slate-300 leading-relaxed">{aiProposalNote.rationale}</p>
                    <p className="text-slate-400 leading-relaxed border-t border-slate-800/80 pt-2">
                      <strong className="text-slate-200 font-medium">Test Hypothesis:</strong>{' '}
                      {aiProposalNote.hypothesis}
                    </p>
                  </div>
                )}
              </section>

              {/* Live Hexagram, Acoustic & Imported JS Source Inspector */}
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Live Unit Projection
                  </h2>
                  <button
                    type="button"
                    onClick={() => playShortTone(draftMod.tone.frequencyHz)}
                    className="px-2 py-1 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span className="font-mono">{draftMod.tone.frequencyHz} Hz</span>
                  </button>
                </div>

                <div className="flex items-center gap-4 bg-[#07090E] rounded border border-slate-800/80 p-3">
                  <div className="text-4xl leading-none font-mono text-amber-300">{draftHex.unicode}</div>
                  <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                    <div className="font-semibold text-slate-100 truncate">
                      #{draftHex.number} {draftHex.name} ({draftHex.pinyin})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      House: {draftHouse.houseName} · Row {draftHouse.row}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1">
                      <span
                        className="inline-block w-3 h-3 rounded-sm border border-slate-600"
                        style={{ backgroundColor: draftMod.color.realizedCondition.hex }}
                      />
                      <span>Color R: {draftMod.color.realizedCondition.hex}</span>
                    </div>
                  </div>
                </div>

                {draft.sourceMeta && (
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sky-300 truncate">
                        {draft.sourceMeta.owner
                          ? `${draft.sourceMeta.owner}/${draft.sourceMeta.repo}/${draft.sourceMeta.path}`
                          : draft.sourceMeta.path}
                      </span>
                      <span className="font-mono text-slate-500 shrink-0">
                        {draft.sourceMeta.lineCount} lines
                      </span>
                    </div>
                    {draft.sourceMeta.detectedSignals && draft.sourceMeta.detectedSignals.length > 0 && (
                      <div className="text-slate-400">
                        Signals: {draft.sourceMeta.detectedSignals.join(' · ')}
                      </div>
                    )}
                    {draft.sourceMeta.symbols && draft.sourceMeta.symbols.length > 0 && (
                      <div className="font-mono text-slate-300 break-words">
                        Symbols: {draft.sourceMeta.symbols.slice(0, 10).join(', ')}
                      </div>
                    )}
                    {draft.sourceMeta.excerpt && (
                      <pre className="max-h-36 overflow-auto lab-scroll text-[10px] font-mono text-slate-400 bg-[#05070B] p-2 rounded border border-slate-800/60">
                        {draft.sourceMeta.excerpt}
                      </pre>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* ======================== TAB 3: A/B MECHANIC LAB ======================== */}
        {subTab === 'lab' && (
          <div className="max-w-7xl mx-auto space-y-5">
            <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-base font-semibold text-slate-100">
                    Head-to-Head A/B Mechanic Lab
                  </h1>
                  <p className="text-xs text-slate-400">
                    Test any two swarms (Pure JS, GitHub imports, Gemini, Local Weights, or Factory drafts) over identical deterministic seeds.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={labRunning}
                  onClick={() => handleRunABExperiment()}
                  className="px-4 py-2 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{labRunning ? 'Running Trials...' : 'Run A/B Experiment'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <label className="md:col-span-4 space-y-1 text-xs">
                  <span className="text-slate-400">Unit A (Baseline)</span>
                  <select
                    value={labAId}
                    onChange={(e) => setLabAId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                  >
                    <option value="__factory_draft__">Current Factory Draft: {draft.name}</option>
                    {blueprints.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({labelFor(RUNTIME_MODES, b.runtimeMode)})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="md:col-span-1 flex justify-center pb-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const prevA = labAId;
                      setLabAId(labBId);
                      setLabBId(prevA);
                    }}
                    className="p-2 rounded border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                    title="Swap Unit A and Unit B"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                <label className="md:col-span-4 space-y-1 text-xs">
                  <span className="text-slate-400">Unit B (Challenger)</span>
                  <select
                    value={labBId}
                    onChange={(e) => setLabBId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded border border-slate-800 bg-[#07090E] text-slate-100"
                  >
                    <option value="__factory_draft__">Current Factory Draft: {draft.name}</option>
                    {blueprints.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({labelFor(RUNTIME_MODES, b.runtimeMode)})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="md:col-span-2 space-y-1 text-xs">
                  <span className="text-slate-400">Ticks / Seed</span>
                  <select
                    value={labTicks}
                    onChange={(e) => setLabTicks(Number(e.target.value))}
                    className="w-full px-2.5 py-2 font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100"
                  >
                    <option value={60}>60 ticks</option>
                    <option value={120}>120 ticks</option>
                    <option value={240}>240 ticks</option>
                  </select>
                </label>

                <label className="md:col-span-1 space-y-1 text-xs">
                  <span className="text-slate-400">Seeds</span>
                  <select
                    value={labSeeds}
                    onChange={(e) => setLabSeeds(Number(e.target.value))}
                    className="w-full px-2 py-2 font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100"
                  >
                    <option value={1}>1</option>
                    <option value={3}>3</option>
                    <option value={5}>5</option>
                  </select>
                </label>
              </div>
            </div>

            {experiment ? (
              <div className="space-y-5">
                {/* Side-by-Side Live Preview Canvases */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <LabPreviewCanvas
                    trial={experiment.trialA}
                    title={`Unit A · ${experiment.trialA.blueprintName}`}
                  />
                  <LabPreviewCanvas
                    trial={experiment.trialB}
                    title={`Unit B · ${experiment.trialB.blueprintName}`}
                  />
                </div>

                {/* Measured Quantitative Comparison Table */}
                <div className="rounded border border-slate-800/90 bg-[#0B0F17] overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs">
                      <span className="font-display font-semibold text-slate-100">
                        Measured Comparison Summary
                      </span>
                      <span className="text-slate-500 mx-2">·</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        Unit A wins {experiment.summary.winsA} · Unit B wins {experiment.summary.winsB} · Ties{' '}
                        {experiment.summary.ties}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={critiqueLoading}
                      onClick={handleRequestGeminiCritique}
                      className="px-3 py-1.5 text-xs font-medium rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{critiqueLoading ? 'Analyzing...' : 'Ask Gemini Lab Analyst'}</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#090C13] text-[11px] text-slate-400 border-b border-slate-800/80">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Measured Metric</th>
                          <th className="py-2.5 px-4 font-medium text-right">Unit A (Baseline)</th>
                          <th className="py-2.5 px-4 font-medium text-right">Unit B (Challenger)</th>
                          <th className="py-2.5 px-4 font-medium text-right">Delta (B − A)</th>
                          <th className="py-2.5 px-4 font-medium text-right">Leading</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                        {experiment.comparisons.map((row: any) => {
                          const improved =
                            (row.higherIsBetter && row.delta > 0) || (!row.higherIsBetter && row.delta < 0);
                          const worse =
                            (row.higherIsBetter && row.delta < 0) || (!row.higherIsBetter && row.delta > 0);
                          return (
                            <tr key={row.metric} className="hover:bg-slate-900/30">
                              <td className="py-2.5 px-4 font-sans text-slate-200">
                                {row.metric}
                                <span className="text-[10px] text-slate-500 ml-1.5">
                                  ({row.higherIsBetter ? 'higher better' : 'lower better'})
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-right text-slate-300">{row.a}</td>
                              <td className="py-2.5 px-4 text-right text-slate-100 font-medium">{row.b}</td>
                              <td
                                className={`py-2.5 px-4 text-right ${
                                  improved
                                    ? 'text-emerald-400'
                                    : worse
                                      ? 'text-rose-400'
                                      : 'text-slate-400'
                                }`}
                              >
                                {row.delta > 0 ? `+${row.delta}` : row.delta}
                              </td>
                              <td className="py-2.5 px-4 text-right text-slate-300">
                                {row.winner === 'B' ? 'Unit B' : row.winner === 'A' ? 'Unit A' : 'Tie'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Gemini Lab Analyst Critique Panel */}
                {critique && (
                  <div className="rounded border border-amber-500/30 bg-[#0B0F17] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-amber-200">
                        Gemini 4 Lab Analyst Diagnosis
                      </h3>
                      <button
                        type="button"
                        onClick={handleApplyCritiquePatchAndRerun}
                        className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        Apply Suggested Challenger Patch & Re-Run
                      </button>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{critique.diagnosis}</p>
                    <p className="text-slate-400 leading-relaxed">{critique.winnerExplanation}</p>
                    <div className="border-t border-slate-800 pt-2.5 text-slate-300">
                      <strong className="text-slate-100">Next Experiment:</strong>{' '}
                      {critique.nextAdjustmentRationale}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded border border-slate-800/80 bg-[#0B0F17] p-8 text-center space-y-2">
                <p className="text-sm text-slate-200 font-medium">
                  Select Unit A and Unit B above, then run an experiment.
                </p>
                <p className="text-xs text-slate-400">
                  Every trial runs real HexaSwarm engines across identical seeds to measure coverage, oscillation, form error, strain, Promise crossings, and execution speed.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB 4: LOCAL OPEN WEIGHTS & BYO AI ======================== */}
        {subTab === 'weights' && (
          <div className="max-w-7xl mx-auto space-y-5">
            {/* Hardware & Server Provider Readiness */}
            <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-base font-semibold text-slate-100">
                  Bring Your Own AI & Local Open Weights (TinyLlama, Qwen, Wan, Ditya/DiT, Chitra)
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Download official open-weight checkpoints from Hugging Face, mount local .gguf / .safetensors / .onnx files in your browser, export local photo/video conditioning packs, or connect a server-side Ollama/LM Studio BYO AI endpoint.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-sky-400" />
                  {webGpuInfo}
                </span>
                <span className="text-slate-700">·</span>
                <span>{storageInfo}</span>
              </div>
            </div>

            {/* Curated Open Weights Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {OPEN_WEIGHT_MODELS.map((model) => (
                <div
                  key={model.id}
                  className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-sm font-semibold text-slate-100">{model.name}</h2>
                        <div className="text-[11px] text-amber-300/90">
                          {model.roleLabel}
                          <span className="text-slate-600 mx-1.5">·</span>
                          <span className="font-mono text-slate-300">{model.params}</span>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">{model.approxSize}</span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">{model.summary}</p>

                    <div className="text-[11px] font-mono text-slate-500 space-y-1 pt-2 border-t border-slate-800/70">
                      <div className="truncate">
                        HF Repo: <span className="text-sky-300">{model.hfRepo}</span>
                      </div>
                      <div>
                        Formats: <span className="text-slate-300">{model.formats.join(' · ')}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-[#07090E] px-2 py-1 rounded border border-slate-800/80 mt-1">
                        <code className="text-[10px] text-slate-300 truncate">{model.hfCliCmd}</code>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(model.id, model.hfCliCmd)}
                          className="text-slate-400 hover:text-slate-100 shrink-0 cursor-pointer"
                          title="Copy download command"
                        >
                          {copiedKey === model.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-800/70">
                    <button
                      type="button"
                      onClick={() => handleInspectHfRepo(model.hfRepo)}
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Weight Files</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          runtimeMode: model.category === 'text-rules' ? 'byo-ai' : 'local-weights',
                          modality:
                            model.category === 'video'
                              ? 'video-synth'
                              : model.category === 'photo' || model.category === 'photo-video'
                                ? 'photo-synth'
                                : prev.modality,
                          localModelId: model.id,
                        }));
                        setSubTab('factory');
                        flash(`Bound ${model.name} to Factory blueprint.`);
                      }}
                      className="px-2.5 py-1.5 text-[11px] rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer"
                    >
                      Bind to Unit
                    </button>
                    {(model.category === 'video' ||
                      model.category === 'photo' ||
                      model.category === 'photo-video') && (
                      <button
                        type="button"
                        onClick={() => handleExportMediaConditioningPack(model.name)}
                        className="px-2 py-1.5 text-[11px] rounded border border-slate-800 hover:bg-slate-800 text-slate-300 cursor-pointer"
                      >
                        Media Pack
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Two-Column Row: Live Hugging Face File Downloader + Local Weight Mount & BYO Server Setup */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Live Hugging Face Weight File Inspector */}
              <section className="lg:col-span-7 rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Hugging Face Weight Manifest & Direct Download
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Enter any public Hugging Face repository (such as TinyLlama, Qwen, Wan-AI, udgamlabs/Chitra-Tiny, or your own Ditya/DiT repo) to list and download actual weight files.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={hfRepoInput}
                    onChange={(e) => setHfRepoInput(e.target.value)}
                    placeholder="owner/model (e.g. Wan-AI/Wan2.1-T2V-1.3B)"
                    className="flex-1 px-3 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                  />
                  <button
                    type="button"
                    disabled={hfLookupLoading}
                    onClick={() => handleInspectHfRepo(hfRepoInput)}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer disabled:opacity-50"
                  >
                    {hfLookupLoading ? 'Inspecting...' : 'Inspect Weights'}
                  </button>
                </div>

                {hfManifest && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                      <span className="text-sky-300">{hfManifest.repo}</span>
                      <span>
                        {hfManifest.pipelineTag || 'open-weights'} · {hfManifest.files?.length || 0} files
                      </span>
                    </div>
                    <div className="max-h-56 overflow-y-auto lab-scroll space-y-1 pr-1">
                      {(hfManifest.files || []).map((f: any) => (
                        <div
                          key={f.filename}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#07090E] border border-slate-800/70 text-[11px]"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span
                              className={`font-mono truncate ${
                                f.isWeight ? 'text-slate-100 font-medium' : 'text-slate-400'
                              }`}
                            >
                              {f.filename}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">
                              {formatBytes(f.sizeBytes)}
                            </span>
                          </div>
                          <a
                            href={f.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center gap-1 shrink-0"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Mount Local Weight File + BYO AI Server Configuration */}
              <section className="lg:col-span-5 space-y-4">
                <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-slate-100">
                      Mount Downloaded Local Checkpoint
                    </h2>
                    <button
                      type="button"
                      onClick={() => localWeightFileRef.current?.click()}
                      className="px-2.5 py-1 text-[11px] font-medium rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Select Weight File</span>
                    </button>
                    <input
                      ref={localWeightFileRef}
                      type="file"
                      accept=".gguf,.safetensors,.onnx,.bin,.pt,.ckpt"
                      onChange={handleMountLocalWeight}
                      className="hidden"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Reads only the GGUF / Safetensors / ONNX header locally in your browser (zero server upload) to verify tensors and attach the checkpoint to your Swarm Blueprints.
                  </p>

                  {mountedWeights.length > 0 ? (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto lab-scroll">
                      {mountedWeights.map((mw) => (
                        <div
                          key={mw.id}
                          className="px-2.5 py-1.5 rounded bg-[#07090E] border border-slate-800/80 text-[11px] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-slate-200 truncate">{mw.fileName}</div>
                            <div className="text-[10px] text-slate-500">
                              {mw.format} · {mw.detail}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDraft((p) => ({
                                ...p,
                                runtimeMode: 'local-weights',
                                localModelId: mw.fileName,
                              }));
                              flash(`Bound "${mw.fileName}" to Factory draft.`);
                            }}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                          >
                            Use
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 bg-[#07090E] border border-slate-800/70 rounded p-2.5">
                      No local weight files mounted yet. Select a downloaded .gguf, .safetensors, or .onnx file to verify its header.
                    </div>
                  )}
                </div>

                {/* Server-Side BYO AI Setup Reference (Zero Client API Key Inputs) */}
                <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-4 space-y-2 text-xs">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Bring Your Own AI (Server-Side Connection)
                  </h2>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    To connect Ollama, LM Studio, vLLM (running TinyLlama or Qwen), or a local ComfyUI/Diffusers video/photo runner without exposing credentials in the browser, set these server environment variables:
                  </p>
                  <pre className="p-2.5 rounded bg-[#07090E] border border-slate-800/80 font-mono text-[10px] text-slate-300 overflow-x-auto">
{`BYO_AI_BASE_URL=http://localhost:11434/v1
BYO_AI_MODEL=qwen2.5:1.5b
BYO_AI_API_KEY=   # optional Bearer secret
LOCAL_MEDIA_RUNNER_URL=http://localhost:8188`}
                  </pre>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-slate-400">
                      Status: {providers.byoAiConfigured ? `Connected (${providers.byoAiModel})` : 'Standby (configure env)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeployBlueprint({ ...draft, modality: 'video-synth' })}
                      className="px-2.5 py-1 text-[11px] font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Open Live Video & Photo Maker
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
