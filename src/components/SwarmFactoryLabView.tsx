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
import {
  QTable,
  SwarmReadingLearner,
  createSwarmMesh,
  runNonNeuralIngestAndLearn,
} from '../engine/donorPrimitives.js';
import { HelpTip } from './HelpTip';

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

function isSafeLocalhostUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    return (
      (u.protocol === 'http:' || u.protocol === 'https:') &&
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]')
    );
  } catch {
    return false;
  }
}

interface UserLocalAiConfig {
  mode: 'pure-js' | 'gemini' | 'ollama' | 'lmstudio';
  localBaseUrl: string;
  localModel: string;
  mediaRunnerUrl: string;
}

const DEFAULT_USER_AI: UserLocalAiConfig = {
  mode: 'gemini',
  localBaseUrl: 'http://localhost:11434/v1',
  localModel: 'qwen2.5:1.5b',
  mediaRunnerUrl: 'http://localhost:8188',
};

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

  // End-user's own AI preference (persisted locally in their browser — no API keys needed)
  const [userAi, setUserAi] = useState<UserLocalAiConfig>(() => {
    try {
      const saved = localStorage.getItem('hexaswarm_user_ai_v1');
      if (saved) return { ...DEFAULT_USER_AI, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_USER_AI;
  });
  const [localTestStatus, setLocalTestStatus] = useState<string | null>(null);
  const [detectedLocalModels, setDetectedLocalModels] = useState<string[]>([]);
  const [mediaAspect, setMediaAspect] = useState<'1:1' | '16:9' | '9:16'>('16:9');
  const [mediaTargetModel, setMediaTargetModel] = useState<string>('Wan 2.1 T2V 1.3B');
  const [studioRecording, setStudioRecording] = useState(false);
  const studioCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioRecorderRef = useRef<MediaRecorder | null>(null);

  const updateUserAi = useCallback((patch: Partial<UserLocalAiConfig>) => {
    setUserAi((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('hexaswarm_user_ai_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Store filters
  const [runtimeFilter, setRuntimeFilter] = useState<string>('all');
  const [modalityFilter, setModalityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  // Factory Draft State
  const [draft, setDraft] = useState<SwarmBlueprint>(
    () => validateBlueprint(STARTER_STORE_BLUEPRINTS[0]) as SwarmBlueprint
  );
  const [aiProviderChoice, setAiProviderChoice] = useState<'gemini' | 'local'>('gemini');
  const [aiGoal, setAiGoal] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProposalNote, setAiProposalNote] = useState<{ rationale: string; hypothesis: string; model?: string } | null>(
    null
  );

  // GitHub Pure JS Piece Importer State (neutral for any end user)
  const [ghOwner, setGhOwner] = useState('');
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

  // Non-Neural Ingest & Learn Workbench State (AUTOLING Reading + FP-Growth + Q-Learning + Cross-Tab Mesh)
  const readerRef = useRef<any>(null);
  const qTableRef = useRef<any>(null);
  const meshRef = useRef<any>(null);
  const ingestFileRef = useRef<HTMLInputElement | null>(null);
  const [ingestLabel, setIngestLabel] = useState<string>('swarm-notes.txt');
  const [ingestText, setIngestText] = useState<string>(
    'unit aligns north bond with resonance\nunit aligns south bond with resonance\nagent branches spiral pattern on contact\nagent branches orbit pattern on contact\nswarm gathers flock formation through sight\nswarm gathers cluster formation through sight'
  );
  const [ingestResult, setIngestResult] = useState<any | null>(null);
  const [canSayQuery, setCanSayQuery] = useState<string>('unit aligns east bond with resonance');
  const [canSayAnswer, setCanSayAnswer] = useState<any | null>(null);
  const [meshEnabled, setMeshEnabled] = useState<boolean>(false);
  const [meshJournalCount, setMeshJournalCount] = useState<number>(0);

  useEffect(() => {
    const mesh = createSwarmMesh({
      onReceive: (msg: any) => {
        setMeshJournalCount(mesh.getState().journalCount);
        if (msg?.kind === 'non-neural-ingest' && typeof msg.data?.text === 'string') {
          if (!readerRef.current) readerRef.current = new SwarmReadingLearner(8);
          if (!qTableRef.current) qTableRef.current = new QTable({ alpha: 0.4, gamma: 0.9, seed: 42 });
          const res = runNonNeuralIngestAndLearn(msg.data.text, {
            sourceLabel: `mesh:${msg.data.label || 'peer'}`,
            reader: readerRef.current,
            qTable: qTableRef.current,
            episodes: 48,
          });
          setIngestResult(res);
        }
      },
    });
    meshRef.current = mesh;
    return () => {
      mesh.close();
    };
  }, []);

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

  // Test user's own local AI runtime (Ollama / LM Studio running on their machine)
  const handleTestLocalAiConnection = async () => {
    setLocalTestStatus('Checking local runtime...');
    setErrorMsg(null);
    const base = userAi.localBaseUrl.trim().replace(/\/+$/, '');
    if (!isSafeLocalhostUrl(base)) {
      setLocalTestStatus(null);
      setErrorMsg('Local AI address must use http://localhost or http://127.0.0.1.');
      return;
    }
    try {
      const resp = await fetch(`${base}/models`, { signal: AbortSignal.timeout(4000) });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const ids: string[] = Array.isArray(data?.data)
        ? data.data.map((m: any) => String(m.id || '')).filter(Boolean).slice(0, 20)
        : [];
      setDetectedLocalModels(ids);
      setLocalTestStatus(
        ids.length > 0
          ? `Connected on your device (${ids.length} model${ids.length === 1 ? '' : 's'} found)`
          : 'Connected to local runtime (no models pulled yet)'
      );
      if (ids.length > 0 && !ids.includes(userAi.localModel)) {
        updateUserAi({ localModel: ids[0] });
      }
    } catch {
      setDetectedLocalModels([]);
      setLocalTestStatus(
        'Could not reach local runtime. Start Ollama or LM Studio on your computer (for Ollama, allow browser access with OLLAMA_ORIGINS=*).'
      );
    }
  };

  // Gemini 4 or End-User's Own Local AI (Ollama / LM Studio) Rule Co-Designer
  const handleAiSynthesize = async () => {
    if (!aiGoal.trim()) {
      setErrorMsg('Describe what you want to test or improve on this unit.');
      return;
    }
    setAiLoading(true);
    setErrorMsg(null);
    try {
      if (aiProviderChoice === 'local') {
        const base = userAi.localBaseUrl.trim().replace(/\/+$/, '');
        if (!isSafeLocalhostUrl(base)) {
          throw new Error('Configure a valid http://localhost or http://127.0.0.1 AI address in the Your AI & Weights tab.');
        }
        const modelId = userAi.localModel.trim() || 'qwen2.5:1.5b';
        const sysPrompt =
          'You are the HexaSwarm Rule Architect. Respond ONLY with a compact JSON object containing: name, tagline, runtimeMode ("byo-ai"|"local-weights"|"pure-js"), modality ("boolean-vectors"|"video-synth"|"photo-synth"|"dual-swarm"|"3d-morph"|"acoustic-tone"), selectionMechanic ("traceback-promise"|"klein-eight-house"|"weighted-tzolkin"|"bar-dot-hold"|"ternary-nuclear"), memoryMechanic ("dual-occupied-completed"|"messy-metacompiler"|"autoling-informant"|"diachronic-drift"), seedBits (0..63), atoMask (6 chars of 0/1), unitCount (4..48), symmetryFold (1..6), coupling (0.05..1), mutationRate (0.02..1), dampingStrength (0..1), rationale, testHypothesis.';
        const resp = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelId,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: `Design a HexaSwarm unit blueprint for: ${aiGoal.trim()}` },
            ],
            format: 'json',
          }),
          signal: AbortSignal.timeout(20000),
        });
        if (!resp.ok) {
          throw new Error(`Your local AI returned HTTP ${resp.status} for model "${modelId}".`);
        }
        const data = await resp.json();
        const rawText = String(data?.choices?.[0]?.message?.content || '{}');
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
        const proposed = validateBlueprint({
          ...parsed,
          id: `bp-local-ai-${Date.now().toString(36)}`,
          runtimeMode: 'byo-ai',
          localModelId: modelId,
          builtIn: false,
        }) as SwarmBlueprint;
        setDraft(proposed);
        setAiProposalNote({
          rationale: String(parsed.rationale || `Generated locally on your device using ${modelId}.`),
          hypothesis: String(parsed.testHypothesis || 'Compare against a Store baseline in the A/B Mechanic Lab.'),
          model: `Your Local AI (${modelId})`,
        });
        flash(`Synthesized "${proposed.name}" using your local ${modelId}.`);
        return;
      }

      const resp = await fetch('/api/factory/gemini-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: aiGoal.trim(),
          baseBlueprint: draft,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Gemini design request failed');
      }
      setDraft(data.proposedBlueprint);
      setAiProposalNote({
        rationale: data.rationale,
        hypothesis: data.testHypothesis,
        model: data.model,
      });
      flash(`Synthesized "${data.proposedBlueprint.name}" via ${data.model}.`);
    } catch (err: any) {
      setErrorMsg(
        aiProviderChoice === 'local'
          ? `Could not reach your local AI (${err?.message || 'connection failed'}). Make sure Ollama or LM Studio is running on your device.`
          : err?.message || 'AI synthesis failed.'
      );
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
    const useUserLocal = userAi.mode === 'ollama' || userAi.mode === 'lmstudio';
    try {
      if (useUserLocal) {
        const base = userAi.localBaseUrl.trim().replace(/\/+$/, '');
        if (!isSafeLocalhostUrl(base)) {
          throw new Error('Configure a valid localhost AI address in Your AI & Local Weights.');
        }
        const modelId = userAi.localModel.trim() || 'qwen2.5:1.5b';
        const resp = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelId,
            messages: [
              {
                role: 'system',
                content:
                  'You are the HexaSwarm Lab Analyst. Respond ONLY with JSON: { "diagnosis": string, "winnerExplanation": string, "nextAdjustmentRationale": string, "suggestedPatch": { "selectionMechanic"?: string, "memoryMechanic"?: string, "atoMask"?: string, "coupling"?: number, "mutationRate"?: number, "dampingStrength"?: number, "symmetryFold"?: number } }.',
              },
              {
                role: 'user',
                content: `Critique these measured A/B results: ${JSON.stringify({
                  unitA: experiment.trialA.metrics,
                  unitB: experiment.trialB.metrics,
                  deltas: experiment.deltas,
                  summary: experiment.summary,
                })}`,
              },
            ],
            format: 'json',
          }),
          signal: AbortSignal.timeout(20000),
        });
        if (!resp.ok) throw new Error(`Your local AI returned HTTP ${resp.status}`);
        const data = await resp.json();
        const rawText = String(data?.choices?.[0]?.message?.content || '{}');
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
        setCritique({
          diagnosis: String(parsed.diagnosis || 'Local analysis complete.'),
          winnerExplanation: String(parsed.winnerExplanation || ''),
          nextAdjustmentRationale: String(parsed.nextAdjustmentRationale || ''),
          suggestedPatch: parsed.suggestedPatch && typeof parsed.suggestedPatch === 'object' ? parsed.suggestedPatch : {},
        });
        return;
      }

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
      setErrorMsg(
        useUserLocal
          ? `Could not reach your local AI (${err?.message || 'connection failed'}). Make sure Ollama or LM Studio is running on your device.`
          : err?.message || 'Could not fetch Lab critique.'
      );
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

  // Hugging Face real open-weights lookup (works directly in browser with zero backend required!)
  const handleInspectHfRepo = async (repoStr: string) => {
    const cleanRepo = repoStr.trim();
    if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(cleanRepo)) {
      setErrorMsg('Enter a valid Hugging Face repo in owner/model format (e.g. onnx-community/Qwen2.5-0.5B-Instruct).');
      return;
    }
    setHfRepoInput(cleanRepo);
    setHfLookupLoading(true);
    setErrorMsg(null);
    try {
      let manifest: any = null;
      // 1. Direct browser fetch from Hugging Face public API (no backend needed!)
      try {
        const hfResp = await fetch(`https://huggingface.co/api/models/${cleanRepo}?blobs=true`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(9000),
        });
        if (hfResp.ok) {
          const data = await hfResp.json();
          const weightExt = /\.(safetensors|gguf|onnx|onnx_data|bin|pt|ckpt|json|model|txt)$/i;
          const files = (Array.isArray(data?.siblings) ? data.siblings : [])
            .map((s: any) => {
              const filename = String(s.rfilename || '');
              const sizeBytes = Number(s.size || s.lfs?.size || 0);
              return {
                filename,
                sizeBytes,
                isWeight: /\.(safetensors|gguf|onnx|onnx_data|bin|pt|ckpt)$/i.test(filename),
                downloadUrl: `https://huggingface.co/${cleanRepo}/resolve/main/${encodeURIComponent(filename).replace(/%2F/g, '/')}`,
              };
            })
            .filter((f: any) => f.filename && weightExt.test(f.filename))
            .sort((a: any, b: any) => Number(b.isWeight) - Number(a.isWeight) || b.sizeBytes - a.sizeBytes)
            .slice(0, 60);
          manifest = {
            ok: true,
            repo: cleanRepo,
            pipelineTag: String(data?.pipeline_tag || 'open-weights'),
            files,
            source: 'direct-browser',
          };
        }
      } catch {
        // Fallback to backend proxy if browser CORS/network blocks direct HF call
      }

      if (!manifest) {
        const resp = await fetch(`/api/factory/models/hf-files?repo=${encodeURIComponent(cleanRepo)}`);
        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          throw new Error(data.error || 'Hugging Face lookup failed');
        }
        manifest = data;
      }

      setHfManifest(manifest);
      flash(`Loaded ${manifest.files?.length || 0} direct download files for ${manifest.repo}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not inspect Hugging Face repository.');
    } finally {
      setHfLookupLoading(false);
    }
  };

  // Non-Neural Ingest & Learn handlers (AUTOLING Reading + FP-Growth + Tabular Q-Learning)
  const handleRunNonNeuralIngest = (overrideText?: string, overrideLabel?: string) => {
    const textToRead = (overrideText ?? ingestText).trim();
    const label = (overrideLabel ?? ingestLabel).trim() || 'ingested-text';
    if (!textToRead) {
      setErrorMsg('Upload a file or enter text for the swarm to ingest and learn from.');
      return;
    }
    if (!readerRef.current) readerRef.current = new SwarmReadingLearner(8);
    if (!qTableRef.current) qTableRef.current = new QTable({ alpha: 0.4, gamma: 0.9, seed: 42 });

    const res = runNonNeuralIngestAndLearn(textToRead, {
      sourceLabel: label,
      reader: readerRef.current,
      qTable: qTableRef.current,
      episodes: 90,
    });
    setIngestResult(res);
    setCanSayAnswer(readerRef.current.whoCanSay(canSayQuery));

    if (meshEnabled && meshRef.current) {
      meshRef.current.share('non-neural-ingest', { label, text: textToRead.slice(0, 4000) });
      setMeshJournalCount(meshRef.current.getState().journalCount);
    }
    flash(
      `Swarm ingested "${label}": ${Math.round(res.readReport.understood * 100)}% understood, ${res.fpGrowth.topRules.length} FP-Growth rules, ${res.qLearning.qEntriesCount} Q-entries.`
    );
  };

  const handleUploadIngestFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = (await file.text()).slice(0, 80000);
      setIngestLabel(file.name);
      setIngestText(content);
      handleRunNonNeuralIngest(content, file.name);
    } catch {
      setErrorMsg('Could not read the selected file.');
    }
    e.target.value = '';
  };

  const handleApplyLearnedBrainToDraft = () => {
    if (!ingestResult) return;
    const cleanLabel = ingestResult.sourceLabel.replace(/\.[^.]+$/, '').slice(0, 32);
    setDraft((prev) => ({
      ...prev,
      id: `bp-learned-${Date.now().toString(36)}`,
      name: `Learned: ${cleanLabel}`,
      tagline: `Non-neural swarm trained on ${ingestResult.sourceLabel} (${ingestResult.readerSummary.uniquePatterns} AUTOLING patterns, ${ingestResult.fpGrowth.topRules.length} FP-Growth rules, ${ingestResult.qLearning.qEntriesCount} Q-entries).`,
      runtimeMode: 'pure-js',
      selectionMechanic: 'donor-qlearn-policy',
      memoryMechanic: 'donor-fpgrowth-reading',
      seedBits: ingestResult.qLearning.targetBits,
      atoMask: ingestResult.qLearning.learnedAtoMask,
      builtIn: false,
    }));
    flash(`Applied non-neural learned policy from "${ingestResult.sourceLabel}" to your active unit.`);
  };

  const handleExportNonNeuralBrain = () => {
    if (!ingestResult || !qTableRef.current) return;
    const payload = {
      schema: 'hexaswarm-non-neural-brain/v1',
      exportedAt: new Date().toISOString(),
      sourceLabel: ingestResult.sourceLabel,
      readerSummary: ingestResult.readerSummary,
      fpGrowthRules: ingestResult.fpGrowth.topRules,
      qTable: qTableRef.current.toJSON(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-non-neural-brain-${Date.now().toString(36)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash('Exported non-neural swarm brain (AUTOLING + FP-Growth + QTable JSON).');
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

  // Animate the User Local Photo & Video Render Canvas when viewing the Your AI & Weights tab
  useEffect(() => {
    if (subTab !== 'weights') return;
    const canvas = studioCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    const mod = projectAllModalities(draft.seedBits, {
      tone: (draft.seedBits % 6) + 1,
      colorChannel: draft.symmetryFold,
    });
    const offeredHex = mod.color.sourceOffered.hex;
    const realizedHex = mod.color.realizedCondition.hex;

    const renderFrame = (now: number) => {
      const t = (now - start) * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#07090E';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const fold = Math.max(2, draft.symmetryFold);
      const count = Math.max(8, Math.min(48, draft.unitCount));
      const baseR = Math.min(w, h) * 0.34;

      // Radial swarm harmonic rings driven directly by blueprint seedBits & atoMask
      for (let i = 0; i < count; i++) {
        const frac = i / count;
        const bitOn = draft.atoMask[i % 6] === '1';
        const angle = frac * Math.PI * 2 * fold + t * (0.55 + draft.coupling * 0.8);
        const radius =
          baseR *
          (0.32 + 0.68 * Math.abs(Math.sin(t * (0.7 + draft.mutationRate) + frac * Math.PI * 2)));
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle * (bitOn ? 1 : 0.5)) * radius;
        const r = 3.5 + ((draft.seedBits >> (i % 6)) & 1) * 5;

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = bitOn ? realizedHex : offeredHex;
        ctx.globalAlpha = 0.78;
        ctx.fill();

        if (i > 0) {
          const prevAngle = ((i - 1) / count) * Math.PI * 2 * fold + t * (0.55 + draft.coupling * 0.8);
          const prevR =
            baseR *
            (0.32 + 0.68 * Math.abs(Math.sin(t * (0.7 + draft.mutationRate) + ((i - 1) / count) * Math.PI * 2)));
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(prevAngle) * prevR, cy + Math.sin(prevAngle) * prevR);
          ctx.lineTo(x, y);
          ctx.strokeStyle = realizedHex;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(renderFrame);
    };
    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [subTab, draft]);

  const handleSaveStudioPhoto = () => {
    const canvas = studioCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hexaswarm-photo-${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    flash(`Saved ${mediaAspect} photo (.png) to your device.`);
  };

  const handleToggleStudioVideo = () => {
    if (studioRecording) {
      studioRecorderRef.current?.stop();
      setStudioRecording(false);
      return;
    }
    const canvas = studioCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Video recording is not supported in this browser.');
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream, { mimeType });
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hexaswarm-clip-${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        flash('Saved local swarm video clip (.webm) to your device.');
      };
      rec.start();
      studioRecorderRef.current = rec;
      setStudioRecording(true);
    } catch {
      setErrorMsg('Unable to start local video recording.');
    }
  };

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

  const activeAiSummary =
    userAi.mode === 'ollama'
      ? `My Ollama (${userAi.localModel})`
      : userAi.mode === 'lmstudio'
        ? `My LM Studio (${userAi.localModel})`
        : userAi.mode === 'pure-js'
          ? 'Pure JS Offline'
          : providers.geminiConfigured
            ? 'Built-in Gemini 4'
            : 'Built-in Gemini 4';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#07090E] text-slate-100 overflow-hidden">
      {/* Sub-Navigation Bar */}
      <div className="shrink-0 border-b border-slate-800/90 bg-[#0B0F17] px-3 sm:px-5 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto mobile-scroll-x max-w-full">
          {(
            [
              { id: 'store', label: 'Swarm Store', icon: Store },
              { id: 'factory', label: 'Unit Factory & GitHub JS', icon: Wrench },
              { id: 'lab', label: 'A/B Mechanic Lab', icon: FlaskConical },
              { id: 'weights', label: 'Your AI & Local Weights', icon: HardDrive },
            ] as { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          <HelpTip
            title="Factory & Lab Sub-Tabs"
            body="Swarm Store holds ready-made swarm presets. Unit Factory lets you edit swarm rules, pull Pure JS from GitHub, or teach a swarm by feeding it text. A/B Lab races two swarms head-to-head. Your AI & Weights lets you connect Ollama/LM Studio, download TinyLlama/Qwen/Wan/Chitra weights, and make photos or videos."
            tryThis="Tap any tab above, then tap any little ? icon next to a box whenever you want to know what it does."
          />
        </div>

        <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-400">
          <span>{blueprints.length} Blueprints</span>
          <span className="text-slate-700">·</span>
          <span>Active AI: {activeAiSummary}</span>
          <span className="text-slate-700">·</span>
          <span>{mountedWeights.length} Local Weight{mountedWeights.length === 1 ? '' : 's'}</span>
        </div>
      </div>

      {/* Inline Feedback Banners */}
      {(notice || errorMsg) && (
        <div
          className={`shrink-0 px-3 sm:px-5 py-2 text-xs border-b flex items-center justify-between gap-3 ${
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
            className="text-slate-400 hover:text-slate-100 text-[11px] shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Scrollable Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto lab-scroll p-3 sm:p-5">
        {/* ======================== TAB 1: SWARM STORE ======================== */}
        {subTab === 'store' && (
          <div className="max-w-7xl mx-auto space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <h1 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-1.5">
                  <span>Swarm Blueprint Store</span>
                  <HelpTip
                    title="Swarm Blueprint Store"
                    body="A library of saved swarm recipes ('blueprints'). Each card controls how a swarm moves, learns, and draws — including Pure JS engines imported from your donor files."
                    tryThis="Tap 'Deploy' on any card to see it run live in 3D/2D, or 'Fork' to tweak its settings in the Factory."
                  />
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Browse Pure JavaScript, Hybrid, Gemini 4, Local Weights, and BYO AI swarm units. Fork any unit into the Factory, race two units in the A/B Lab, or deploy live.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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

              <div className="flex items-center gap-1 bg-[#0B0F17] border border-slate-800 rounded p-1 overflow-x-auto mobile-scroll-x max-w-full">
                {[{ id: 'all', label: 'All Runtimes' }, ...RUNTIME_MODES].map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => setRuntimeFilter(rm.id)}
                    className={`px-2.5 py-1 text-[11px] rounded whitespace-nowrap shrink-0 cursor-pointer ${
                      runtimeFilter === rm.id
                        ? 'bg-slate-800 text-amber-300 font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {rm.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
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
                <HelpTip
                  title="Filter Swarms"
                  body="Narrow down the store by what powers the swarm (Pure JS runs right in your phone/browser with no AI needed) or what it outputs (3D shapes, 2D video, photos, sound, or math)."
                />
              </div>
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
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <FolderGit2 className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Import Pure JS Pieces from GitHub or Snippet</span>
                      <HelpTip
                        title="Import Pure JS from GitHub"
                        body="Type any public GitHub username to browse their JavaScript files and pull them right into HexaSwarm as a runnable swarm unit — or switch to Paste mode to drop in any JS snippet directly."
                        tryThis="Type a GitHub username and tap Browse Repos, or tap 'Paste Pure JS Instead' to paste code."
                      />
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
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={ghOwner}
                        onChange={(e) => setGhOwner(e.target.value)}
                        placeholder="Enter any GitHub username..."
                        className="flex-1 min-w-[180px] px-3 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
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
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>Unit Mechanics Composer</span>
                      <HelpTip
                        title="Unit Mechanics Composer"
                        body="This is the workbench where you build or customize a swarm unit from scratch. Mix and match how it picks moves, how it remembers, how many agents it has, and its 6-bit DNA."
                        tryThis="Change a couple dropdowns or tap the 0/1 bit buttons, then hit 'Deploy Live' to watch your custom swarm."
                      />
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Swap selection rules, memory subsystems, 6-bit registers, and Klein ATO masks to test unit upgrades.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveToStore(draft)}
                      className="px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5 cursor-pointer"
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
                      className="px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Test in Lab</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeployBlueprint(draft)}
                      className="px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer"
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
                    <span className="text-slate-400 inline-flex items-center gap-1">
                      <span>Runtime Engine</span>
                      <HelpTip
                        title="Runtime Engine"
                        body="Decides what powers this unit: Pure JS runs 100% offline in your browser with zero AI, Gemini uses cloud AI, Local Weights pairs with downloaded models, and BYO AI connects to your own Ollama or LM Studio."
                      />
                    </span>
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
                    <span className="text-slate-400 inline-flex items-center gap-1">
                      <span>Output Modality</span>
                      <HelpTip
                        title="Output Modality"
                        body="What kind of thing this swarm produces when deployed — a 3D morphing sculpture, a 2D animated video field, still photos, musical tones, or a math/calculator structure."
                      />
                    </span>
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
                    <span className="text-slate-400 inline-flex items-center gap-1">
                      <span>Bound Open Weights / BYO Model</span>
                      <HelpTip
                        title="Bound Open Weights / Model"
                        body="Optional link to a downloaded local model (like TinyLlama, Qwen, Wan, Chitra, or Ditya) so this blueprint remembers which model you want to pair with it."
                      />
                    </span>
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
                    <span className="text-slate-400 inline-flex items-center gap-1">
                      <span>Selection Mechanic</span>
                      <HelpTip
                        title="Selection Mechanic"
                        body="The 'brain rule' each agent uses to decide its next move — for example, checking past paths (Trace-Back), Q-Learning rewards, energy-based physics (Ising/Boltzmann), or video swarm flow."
                      />
                    </span>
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
                    <span className="text-slate-400 inline-flex items-center gap-1">
                      <span>Memory / Learning Subsystem</span>
                      <HelpTip
                        title="Memory / Learning Subsystem"
                        body="How the swarm remembers what happened — from simple trails, to FP-Growth pattern mining, AUTOLING grammar learning, or Hebbian bond strengthening."
                      />
                    </span>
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
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>6-Bit Seed Register</span>
                        <HelpTip
                          title="6-Bit Seed Register"
                          body="Six on/off switches (0 or 1) that act as your swarm's starting DNA. Because 2⁶ = 64, every switch combo maps to one of the 64 I Ching hexagrams, a unique color, and a musical pitch."
                          tryThis="Tap any 0 or 1 button below and watch the Live Unit Projection card change color, symbol, and Hz."
                        />
                      </span>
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
                            className={`py-2 sm:py-1.5 font-mono text-xs rounded border cursor-pointer ${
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
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Klein ATO Mask</span>
                        <HelpTip
                          title="Klein ATO Mask"
                          body="A 6-bit transformation rule: '1' means KEEP that DNA bit the same, '0' means FLIP it to the opposite. It controls how strongly the swarm mutates on each step."
                        />
                      </span>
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
                            className={`py-2 sm:py-1.5 font-mono text-xs rounded border cursor-pointer ${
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
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Unit Count</span>
                        <HelpTip
                          title="Unit Count"
                          body="How many independent agents/particles run in this swarm at once. More units create denser patterns; fewer units are cleaner and faster."
                        />
                      </span>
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
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Symmetry Fold</span>
                        <HelpTip
                          title="Symmetry Fold"
                          body="Mirrors the swarm's shape around a center point (like a kaleidoscope). 1-fold is freeform; 6-fold creates hexagonal crystal symmetry."
                        />
                      </span>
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
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Coupling</span>
                        <HelpTip
                          title="Coupling"
                          body="How strongly neighboring swarm units pull on and copy each other. High coupling makes them move together like a flock; low coupling lets them roam solo."
                        />
                      </span>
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
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Mutation Rate</span>
                        <HelpTip
                          title="Mutation Rate"
                          body="How often swarm units experiment with random bit flips. Low = steady and predictable; High = wild and constantly evolving."
                        />
                      </span>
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
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <span>Damping Strength</span>
                        <HelpTip
                          title="Damping Strength"
                          body="Prevents the swarm from nervously bouncing back and forth between the same two states. Higher damping encourages smoother exploration of new patterns."
                        />
                      </span>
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
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>AI Rule Co-Designer</span>
                    <HelpTip
                      title="AI Rule Co-Designer"
                      body="Don't want to tweak sliders by hand? Describe what you want your swarm to do in normal English (like 'make it calmer and more symmetrical'), and AI will fill in the settings for you."
                      tryThis="Type a quick wish in the box and tap Synthesize."
                    />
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
                      onClick={() => setAiProviderChoice('local')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        aiProviderChoice === 'local'
                          ? 'bg-slate-800 text-emerald-300 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      My Local AI
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {aiProviderChoice === 'gemini'
                    ? 'Uses built-in Gemini 4 to translate your plain-English unit improvement idea into validated HexaSwarm mechanics.'
                    : `Calls your own local Ollama or LM Studio on this computer (${userAi.localModel} at ${userAi.localBaseUrl}) — configure anytime in Your AI & Local Weights.`}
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
                        : `Synthesize with My Local ${userAi.localModel}`}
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
              <section className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Live Unit Projection</span>
                    <HelpTip
                      title="Live Unit Projection"
                      body="Shows what your current 6-bit DNA translates to right now: its I Ching hexagram symbol, its color swatch, and its musical note (tap the Hz button to hear it)."
                    />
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

            {/* Non-Neural Ingest & Learn Workbench (Extracted from synthia-lean-v64: reading.js + fpgrowth.js + qlearn.js + mesh.js) */}
            <section className="lg:col-span-12 rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5 flex-wrap">
                    <span>Non-Neural Ingest & Learn Workbench</span>
                    <HelpTip
                      title="Non-Neural Ingest & Learn"
                      body="Teaches your swarm straight from anything you paste or upload — WITHOUT any neural network or GPU! It reads sentences to learn grammar patterns (AUTOLING), finds frequent word combos (FP-Growth), and trains a tiny reward table (Q-Learning) right in your browser."
                      tryThis="Hit the yellow 'Ingest & Learn (Zero Neural)' button to watch it learn from the sample text, then test a phrase in the 'Can the swarm say this?' box."
                    />
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Feed any text, notes, or JS file into the swarm to learn distributional grammar patterns, mine FP-Growth association rules, and train a tabular Q-policy — 100% in-browser with zero neural weights.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => ingestFileRef.current?.click()}
                    className="px-2.5 py-1.5 text-xs font-medium rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File to Learn</span>
                  </button>
                  <input
                    ref={ingestFileRef}
                    type="file"
                    accept=".txt,.md,.js,.mjs,.ts,.json,.csv,.py"
                    onChange={handleUploadIngestFile}
                    className="hidden"
                  />
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !meshEnabled;
                        setMeshEnabled(next);
                        meshRef.current?.setEnabled(next);
                        flash(next ? 'Cross-Tab Swarm Mesh ON (syncs learned patterns across tabs).' : 'Cross-Tab Swarm Mesh OFF.');
                      }}
                      className={`px-2.5 py-1.5 text-xs rounded border cursor-pointer ${
                        meshEnabled
                          ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                          : 'border-slate-700 bg-[#07090E] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      Tab Mesh: {meshEnabled ? 'ON' : 'OFF'} ({meshJournalCount})
                    </button>
                    <HelpTip
                      title="Cross-Tab Swarm Mesh"
                      body="When turned ON, if you open HexaSwarm in two browser tabs at the same time, whatever your swarm learns in one tab automatically syncs over to the other tab."
                    />
                  </div>
                  {meshJournalCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        meshRef.current?.undoLast();
                        setMeshJournalCount(meshRef.current?.getState().journalCount || 0);
                      }}
                      className="px-2 py-1.5 text-xs rounded border border-slate-700 hover:bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      Undo Mesh
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Input Corpus */}
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ingestLabel}
                      onChange={(e) => setIngestLabel(e.target.value)}
                      placeholder="corpus-label.txt"
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        readerRef.current = new SwarmReadingLearner(8);
                        qTableRef.current = new QTable({ alpha: 0.4, gamma: 0.9, seed: 42 });
                        setIngestResult(null);
                        setCanSayAnswer(null);
                        flash('Reset non-neural learner memory.');
                      }}
                      className="px-2.5 py-1.5 text-xs rounded border border-slate-700 hover:bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      Reset Brain
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={ingestText}
                    onChange={(e) => setIngestText(e.target.value)}
                    placeholder="Paste text, rules, logs, or Pure JS code for your swarm to read and learn..."
                    className="w-full px-2.5 py-2 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-200 focus:outline-none focus:border-amber-500/60"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRunNonNeuralIngest()}
                      className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Ingest & Learn (Zero Neural)
                    </button>
                    {ingestResult && (
                      <>
                        <button
                          type="button"
                          onClick={handleApplyLearnedBrainToDraft}
                          className="px-2.5 py-1.5 text-xs rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 cursor-pointer"
                        >
                          Turn Into Unit Blueprint
                        </button>
                        <button
                          type="button"
                          onClick={handleExportNonNeuralBrain}
                          className="px-2.5 py-1.5 text-xs rounded border border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer"
                        >
                          Export Brain (.json)
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Learned Output: Reading + FP-Growth + Q-Learning */}
                <div className="lg:col-span-7 space-y-3">
                  {ingestResult ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                        <div className="rounded border border-slate-800 bg-[#07090E] p-2">
                          <div className="text-[10px] text-slate-500 font-sans">Understood</div>
                          <div className="text-emerald-300 font-semibold">
                            {Math.round(ingestResult.readReport.understood * 100)}%
                          </div>
                        </div>
                        <div className="rounded border border-slate-800 bg-[#07090E] p-2">
                          <div className="text-[10px] text-slate-500 font-sans">Grammar Patterns</div>
                          <div className="text-slate-100 font-semibold">
                            {ingestResult.readerSummary.uniquePatterns}
                          </div>
                        </div>
                        <div className="rounded border border-slate-800 bg-[#07090E] p-2">
                          <div className="text-[10px] text-slate-500 font-sans">FP-Growth Rules</div>
                          <div className="text-amber-300 font-semibold">
                            {ingestResult.fpGrowth.topRules.length}
                          </div>
                        </div>
                        <div className="rounded border border-slate-800 bg-[#07090E] p-2">
                          <div className="text-[10px] text-slate-500 font-sans">Q-Table Entries</div>
                          <div className="text-sky-300 font-semibold">
                            {ingestResult.qLearning.qEntriesCount}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                        <div className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1.5">
                          <div className="font-medium text-slate-200">
                            FP-Growth Association Rules (minSup {ingestResult.fpGrowth.minSupport})
                          </div>
                          {ingestResult.fpGrowth.topRules.length > 0 ? (
                            <div className="max-h-28 overflow-y-auto lab-scroll space-y-1 font-mono text-[10px]">
                              {ingestResult.fpGrowth.topRules.slice(0, 8).map((r: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between gap-2 text-slate-300">
                                  <span className="truncate">
                                    [{r.if.join(', ')}] → <strong className="text-amber-300">{r.then}</strong>
                                  </span>
                                  <span className="text-slate-500 shrink-0">
                                    {Math.round(r.confidence * 100)}% ({r.support})
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-slate-500">Add a few more repeating lines to mine co-occurrence rules.</div>
                          )}
                        </div>

                        <div className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1.5">
                          <div className="font-medium text-slate-200">
                            Learned AUTOLING Patterns & Q-Policy
                          </div>
                          <div className="max-h-28 overflow-y-auto lab-scroll space-y-1 font-mono text-[10px]">
                            {ingestResult.readerSummary.topPatterns.slice(0, 5).map((p: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between gap-2 text-slate-300">
                                <span className="truncate">{p.pattern}</span>
                                <span className="text-slate-500 shrink-0">×{p.weight}</span>
                              </div>
                            ))}
                            <div className="pt-1 border-t border-slate-800/70 text-sky-300">
                              Learned ATO Mask: {ingestResult.qLearning.learnedAtoMask} · Top Action:{' '}
                              {ingestResult.qLearning.topActions[0]?.action} (Q={ingestResult.qLearning.topActions[0]?.qValue})
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Live "Can the swarm say this?" query */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={canSayQuery}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCanSayQuery(val);
                            if (readerRef.current) setCanSayAnswer(readerRef.current.whoCanSay(val));
                          }}
                          placeholder='Test "Can the swarm say this?"'
                          className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-200"
                        />
                        <HelpTip
                          title="Can the Swarm Say This?"
                          body="Type any short sentence here to ask whether the swarm units recognize its word pattern from what they already read, or if it's brand-new to them."
                        />
                        {canSayAnswer && (
                          <span
                            className={`text-[11px] font-mono ${
                              canSayAnswer.canSay ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {canSayAnswer.canSay
                              ? `Recognized by ${canSayAnswer.matchingUnits.length} units (${canSayAnswer.abstractPattern})`
                              : `New pattern gap (${canSayAnswer.abstractPattern})`}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="h-full rounded border border-slate-800/70 bg-[#07090E] p-4 flex flex-col justify-center space-y-1.5 text-xs text-slate-400">
                      <div className="text-slate-200 font-medium">
                        Zero-Neural Learning Pipeline Ready
                      </div>
                      <p>
                        Click <strong className="text-amber-300">Ingest & Learn (Zero Neural)</strong> or upload any text/code file. Units split the file, learn distributional frame/slot patterns, gossip across bonds, mine FP-Growth rules, and update their tabular Q-policy locally.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ======================== TAB 3: A/B MECHANIC LAB ======================== */}
        {subTab === 'lab' && (
          <div className="max-w-7xl mx-auto space-y-5">
            <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-base font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Head-to-Head A/B Mechanic Lab</span>
                    <HelpTip
                      title="Head-to-Head A/B Mechanic Lab"
                      body="A fair racetrack for two swarms! Pick any two swarm blueprints (Unit A vs Unit B) and run them on the exact same starting conditions to see which one explores better, stays smoother, and runs faster."
                      tryThis="Pick two different swarms in the dropdowns and tap 'Run A/B Experiment' to see side-by-side visuals and scores."
                    />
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
                  <div className="px-3.5 sm:px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs flex flex-wrap items-center gap-1.5">
                      <span className="font-display font-semibold text-slate-100">
                        Measured Comparison Summary
                      </span>
                      <HelpTip
                        title="How to Read the Scorecard"
                        body="Green numbers mean Unit B beat Unit A on that stat; red means Unit B did worse. Coverage = how many unique patterns it discovered; Oscillation & Strain = lower is calmer and cleaner."
                      />
                      <span className="text-slate-500">·</span>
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
                      <span>
                        {critiqueLoading
                          ? 'Analyzing...'
                          : userAi.mode === 'ollama' || userAi.mode === 'lmstudio'
                            ? `Analyze with My Local ${userAi.localModel}`
                            : 'Ask Gemini Lab Analyst'}
                      </span>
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

        {/* ======================== TAB 4: YOUR AI & LOCAL OPEN WEIGHTS ======================== */}
        {subTab === 'weights' && (
          <div className="max-w-7xl mx-auto space-y-5">
            {/* User Header + Device Readiness */}
            <div className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div>
                <h1 className="font-display text-base font-semibold text-slate-100 flex items-center gap-1.5 flex-wrap">
                  <span>Your AI & Local Open Weights</span>
                  <HelpTip
                    title="Your AI & Local Weights"
                    body="Everything here puts YOU in control: connect your own local AI (like Ollama or LM Studio), grab direct download links for open-source AI weights (TinyLlama, Qwen, Wan, Chitra, Ditya), or record photos and videos right from your swarm."
                  />
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Choose your own AI engine, download open-weight checkpoints for local video & photo creation, mount files from your device, or capture photos and clips right from your swarm.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] font-mono tabular-nums text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-sky-400" />
                  {webGpuInfo}
                </span>
                <span className="text-slate-700">·</span>
                <span>{storageInfo}</span>
              </div>
            </div>

            {/* Row 1: Bring Your Own Local AI (End-User Controls) + Instant Local Photo & Video Studio */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* End-User Local AI Picker (Zero API Keys Needed) */}
              <section className="lg:col-span-6 rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Bring Your Own AI (Choose Your Engine)</span>
                    <HelpTip
                      title="Bring Your Own AI"
                      body="Pick what brain you want to use: Pure JS needs zero AI, Gemini 4 is built in, or pick My Ollama / LM Studio to talk to an AI running privately on your own computer."
                      tryThis="If you don't run Ollama on your device, leave it on Pure JS or Gemini 4 — everything works out of the box."
                    />
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Pick whether this workspace runs Pure JS offline, Built-in Gemini 4, or connects directly to Ollama / LM Studio on your own computer. No API keys required.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'pure-js', label: 'Pure JS' },
                      { id: 'gemini', label: 'Gemini 4' },
                      { id: 'ollama', label: 'My Ollama' },
                      { id: 'lmstudio', label: 'LM Studio' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const presetUrl =
                          opt.id === 'ollama'
                            ? 'http://localhost:11434/v1'
                            : opt.id === 'lmstudio'
                              ? 'http://localhost:1234/v1'
                              : userAi.localBaseUrl;
                        updateUserAi({ mode: opt.id, localBaseUrl: presetUrl });
                        if (opt.id === 'ollama' || opt.id === 'lmstudio') {
                          setAiProviderChoice('local');
                        } else if (opt.id === 'gemini') {
                          setAiProviderChoice('gemini');
                        }
                        flash(`Switched your active AI engine to ${opt.label}.`);
                      }}
                      className={`py-2 px-2 text-xs rounded border transition-colors cursor-pointer ${
                        userAi.mode === opt.id
                          ? 'bg-slate-800 border-amber-500/60 text-amber-300 font-medium'
                          : 'bg-[#07090E] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Your Local AI Address (localhost)</span>
                    <input
                      type="text"
                      value={userAi.localBaseUrl}
                      onChange={(e) => updateUserAi({ localBaseUrl: e.target.value })}
                      placeholder="http://localhost:11434/v1"
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-400">Your Local Model Name</span>
                    <input
                      type="text"
                      value={userAi.localModel}
                      onChange={(e) => updateUserAi({ localModel: e.target.value })}
                      placeholder="tinyllama or qwen2.5:1.5b"
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-500">Quick models:</span>
                  {['tinyllama', 'qwen2.5:0.5b', 'qwen2.5:1.5b'].map((mTag) => (
                    <button
                      key={mTag}
                      type="button"
                      onClick={() => updateUserAi({ localModel: mTag, mode: 'ollama' })}
                      className="px-2 py-0.5 rounded bg-[#07090E] border border-slate-800 hover:border-slate-600 font-mono text-slate-300 cursor-pointer"
                    >
                      {mTag}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleTestLocalAiConnection}
                    className="ml-auto px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium cursor-pointer"
                  >
                    Test My Local AI
                  </button>
                </div>

                {localTestStatus && (
                  <div className="text-[11px] rounded border border-slate-800 bg-[#07090E] px-2.5 py-2 text-slate-300">
                    {localTestStatus}
                  </div>
                )}

                {detectedLocalModels.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-emerald-400">Detected on your device:</span>
                    {detectedLocalModels.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateUserAi({ localModel: m })}
                        className="px-2 py-0.5 rounded bg-emerald-950/50 border border-emerald-800/60 font-mono text-emerald-200 cursor-pointer"
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* End-User Local Photo & Video Maker Studio */}
              <section className="lg:col-span-6 rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>Local Video & Photo Maker ({draft.name})</span>
                      <HelpTip
                        title="Local Video & Photo Maker"
                        body="Snap a still PNG picture or record a live WebM video clip of your swarm in 1:1 (square), 16:9 (widescreen), or 9:16 (phone vertical). You can also export a Conditioning Pack (starter frame + settings) to feed into Wan, Chitra, or Ditya."
                        tryThis="Pick 9:16 for phone-sized video, then tap 'Save Photo' or 'Record Video'."
                      />
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Capture PNG photos or record WebM clips right here, or export a conditioning pack for your downloaded Wan, Chitra, or Ditya weights.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-[#07090E] border border-slate-800 rounded p-0.5 text-[11px]">
                    {(['1:1', '16:9', '9:16'] as const).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        onClick={() => setMediaAspect(ar)}
                        className={`px-2 py-0.5 font-mono rounded cursor-pointer ${
                          mediaAspect === ar ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-center bg-[#07090E] border border-slate-800/80 rounded p-2">
                  <canvas
                    ref={studioCanvasRef}
                    width={mediaAspect === '1:1' ? 320 : mediaAspect === '9:16' ? 216 : 420}
                    height={mediaAspect === '1:1' ? 320 : mediaAspect === '9:16' ? 320 : 236}
                    className="max-h-[190px] w-auto rounded block"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveStudioPhoto}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Save Photo (.png)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleStudioVideo}
                    className={`px-3 py-1.5 text-xs font-medium rounded flex items-center gap-1.5 cursor-pointer ${
                      studioRecording
                        ? 'bg-rose-600 text-white hover:bg-rose-500'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{studioRecording ? 'Stop & Save Clip' : 'Record Video (.webm)'}</span>
                  </button>
                  <select
                    value={mediaTargetModel}
                    onChange={(e) => setMediaTargetModel(e.target.value)}
                    aria-label="Target local weights for conditioning pack"
                    className="px-2 py-1.5 text-[11px] rounded border border-slate-800 bg-[#07090E] text-slate-200"
                  >
                    <option value="Wan 2.1 T2V 1.3B">Wan 2.1 Video Pack</option>
                    <option value="Chitra Tiny (212M)">Chitra Photo Pack</option>
                    <option value="Ditya / TinyDiT">Ditya / DiT Pack</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleExportMediaConditioningPack(mediaTargetModel)}
                    className="px-2.5 py-1.5 text-xs rounded border border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    Export Pack
                  </button>
                </div>
              </section>
            </div>

            {/* Row 2: Downloadable Open Weights Catalog (TinyLlama, Qwen, Wan, Chitra, Ditya/DiT) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Downloadable Open-Weight Models
                </h2>
                <HelpTip
                  title="Downloadable Open Weights"
                  body="These are direct download links to free AI model files hosted on Hugging Face — nothing is stuffed inside the app itself. TinyLlama & Qwen have browser-ready ONNX links that work without any backend, while Wan, Chitra, and Ditya are for local video & photo generation."
                  tryThis="Tap any blue download link on a card to save the model weights, or tap 'List Files in Browser' to browse every file in that repo."
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {OPEN_WEIGHT_MODELS.map((model) => (
                <div
                  key={model.id}
                  className="rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 flex flex-col justify-between gap-3"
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
                      {Array.isArray((model as any).directLinks) && (model as any).directLinks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                          {(model as any).directLinks.map((lnk: { label: string; url: string }) => (
                            <a
                              key={lnk.url}
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1 rounded bg-[#07090E] border border-sky-500/40 hover:border-sky-400 text-[10px] font-sans font-medium text-sky-300 hover:text-sky-200 flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              <span>{lnk.label}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 bg-[#07090E] px-2 py-1 rounded border border-slate-800/80 mt-1">
                        <code className="text-[10px] text-slate-300 truncate">
                          {model.hfCliCmd}
                        </code>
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
                      <span>List Files in Browser</span>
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
                        if (model.category === 'text-rules') {
                          updateUserAi({
                            mode: 'ollama',
                            localModel:
                              model.family === 'TinyLlama'
                                ? 'tinyllama'
                                : model.id === 'qwen2.5-0.5b'
                                  ? 'qwen2.5:0.5b'
                                  : 'qwen2.5:1.5b',
                          });
                          setAiProviderChoice('local');
                        } else {
                          setMediaTargetModel(model.name);
                        }
                        flash(`Selected ${model.name} for your active swarm unit.`);
                      }}
                      className="px-2.5 py-1.5 text-[11px] rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer"
                    >
                      Use This Model
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </div>

            {/* Row 3: Live Hugging Face Weight File Downloader + Mount Downloaded Checkpoint */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <section className="lg:col-span-7 rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Download Weight Files Directly (Hugging Face)</span>
                    <HelpTip
                      title="Direct Hugging Face File Lister"
                      body="Paste any public Hugging Face model name (like owner/model) to see all its downloadable weight files (.onnx, .gguf, .safetensors) with direct one-tap download links straight from Hugging Face."
                    />
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Enter any Hugging Face model repo (TinyLlama, Qwen, Wan-AI, udgamlabs/Chitra-Tiny, or your own Ditya/DiT repo) to download actual .safetensors, .gguf, or .onnx weights directly to your computer.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={hfRepoInput}
                    onChange={(e) => setHfRepoInput(e.target.value)}
                    placeholder="owner/model (e.g. Wan-AI/Wan2.1-T2V-1.3B)"
                    className="flex-1 min-w-[180px] px-3 py-1.5 text-xs font-mono rounded border border-slate-800 bg-[#07090E] text-slate-100 focus:outline-none focus:border-amber-500/60"
                  />
                  <button
                    type="button"
                    disabled={hfLookupLoading}
                    onClick={() => handleInspectHfRepo(hfRepoInput)}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer disabled:opacity-50"
                  >
                    {hfLookupLoading ? 'Loading Files...' : 'List Weight Files'}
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

              <section className="lg:col-span-5 rounded border border-slate-800/90 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Load Weights Already on Your Device</span>
                    <HelpTip
                      title="Load Weights From Your Device"
                      body="Already downloaded a .gguf, .safetensors, or .onnx file? Pick it here to inspect its format locally (nothing gets uploaded anywhere) and attach it to your swarm blueprint."
                    />
                  </h2>
                  <button
                    type="button"
                    onClick={() => localWeightFileRef.current?.click()}
                    className="px-2.5 py-1 text-[11px] font-medium rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Pick Weight File</span>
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
                  Select any downloaded TinyLlama, Qwen, Wan, Chitra, or Ditya file (.gguf, .safetensors, .onnx). Your browser reads only its header locally (nothing is uploaded) to verify tensors and attach it to your swarm units.
                </p>

                {mountedWeights.length > 0 ? (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto lab-scroll">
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
                            flash(`Attached "${mw.fileName}" to your active unit.`);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 bg-[#07090E] border border-slate-800/70 rounded p-3">
                    No weight files loaded yet. Download any model on the left or pick an existing .gguf / .safetensors / .onnx checkpoint from your computer.
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800/70 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onDeployBlueprint({ ...draft, modality: 'video-synth' })}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    Open Full-Screen 5D Video & Photo Maker
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
