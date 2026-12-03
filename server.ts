/**
 * Functional Backend: Genotypic Automata Swarm Server (Express + Vite Middleware)
 *
 * Runs the recursive 5D GenotypicSwarmRuntime on the server as a live swarm of
 * interacting automata exchanging StatePackets over Promise-bound edges, compiling
 * reusable Structural Rules from phenotypic visual fields, and returning state
 * projections to the browser phenotypic collective renderer.
 */

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { GenotypicSwarmRuntime, sanitizePayload } from './src/engine/dualSwarmCore.js';
import {
  OPEN_WEIGHT_MODELS,
  STARTER_STORE_BLUEPRINTS,
  analyzePureJsSourceToBlueprint,
  runABExperiment,
  validateBlueprint,
} from './src/engine/swarmFactory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_HOUSES = new Set([
  'creative',
  'abysmal',
  'keepingStill',
  'arousing',
  'gentle',
  'clinging',
  'receptive',
  'joyous',
]);

const ALLOWED_ACTIONS = new Set(['flip-bit', 'sculpt', 'drill-frame', 'reset-frame']);
const ALLOWED_TRANSFORM_MODES = new Set(['house', 'composite']);

// Live Backend Genotypic Swarm Instance (starts with minimal 1-cell germ, 0 hardcoded forms)
const genotypicSwarm = new GenotypicSwarmRuntime({ seed: 42064 });
// Advance 4 initial ticks so the germ begins organic rule-driven growth upon first load
genotypicSwarm.stepGenotypeTick({ steps: 4 });

// Server-side Swarm Store catalog (seeded with starter blueprints + user saved/imported pieces)
const storeBlueprints: any[] = STARTER_STORE_BLUEPRINTS.map((bp) => validateBlueprint(bp));
const MAX_STORE_BLUEPRINTS = 80;

function parseBody(req: express.Request): Record<string, any> {
  const clean = sanitizePayload(req.body ?? {});
  if (!clean || typeof clean !== 'object' || Array.isArray(clean)) {
    throw new Error('INVALID_JSON_OBJECT');
  }
  return clean as Record<string, any>;
}

function getGeminiClient(): { ai?: GoogleGenAI; error?: string } {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      error:
        'GEMINI_API_KEY is not configured on the server. Add it in AI Studio Settings > Secrets to use Gemini Rule Architect and Lab Analyst. Pure JS Factory, Store, GitHub Importer, and A/B Lab work without an API key.',
    };
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    }),
  };
}

// Strict SSRF-hardened GitHub segment & path validators
const GH_SEGMENT_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const GH_PATH_RE = /^[A-Za-z0-9_./-]{1,220}$/;
const ALLOWED_GITHUB_HOSTS = new Set(['api.github.com', 'raw.githubusercontent.com']);

function assertValidGithubSegment(val: unknown, label: string): string {
  const s = String(val || '').trim();
  if (!GH_SEGMENT_RE.test(s) || s === '.' || s === '..' || s.includes('..')) {
    throw new Error(`INVALID_${label.toUpperCase()}`);
  }
  return s;
}

function assertValidGithubPath(val: unknown): string {
  const s = String(val || '')
    .trim()
    .replace(/^\/+/, '');
  if (!GH_PATH_RE.test(s) || s.includes('..') || s.includes('//') || s.includes('\\')) {
    throw new Error('INVALID_FILE_PATH');
  }
  return s;
}

async function safeGithubFetch(urlStr: string, expectJson: boolean): Promise<any> {
  const parsed = new URL(urlStr);
  if (parsed.protocol !== 'https:' || !ALLOWED_GITHUB_HOSTS.has(parsed.hostname)) {
    throw new Error('DISALLOWED_REMOTE_HOST');
  }
  const resp = await fetch(parsed.toString(), {
    headers: {
      'User-Agent': 'HexaSwarm-Factory/1.0',
      Accept: expectJson ? 'application/vnd.github+json' : 'text/plain',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`GITHUB_HTTP_${resp.status}`);
  }
  const rawText = await resp.text();
  if (rawText.length > 260_000 && !expectJson) {
    return rawText.slice(0, 120_000);
  }
  if (expectJson) {
    return JSON.parse(rawText);
  }
  return rawText;
}

const BLUEPRINT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    tagline: { type: Type.STRING },
    runtimeMode: { type: Type.STRING, enum: ['pure-js', 'hybrid', 'gemini', 'local-weights', 'byo-ai'] },
    modality: {
      type: Type.STRING,
      enum: ['boolean-vectors', 'video-synth', 'photo-synth', 'dual-swarm', '3d-morph', 'acoustic-tone'],
    },
    selectionMechanic: {
      type: Type.STRING,
      enum: [
        'traceback-promise',
        'klein-eight-house',
        'weighted-tzolkin',
        'bar-dot-hold',
        'ternary-nuclear',
      ],
    },
    memoryMechanic: {
      type: Type.STRING,
      enum: ['dual-occupied-completed', 'messy-metacompiler', 'autoling-informant', 'diachronic-drift'],
    },
    seedBits: { type: Type.INTEGER },
    atoMask: { type: Type.STRING },
    unitCount: { type: Type.INTEGER },
    symmetryFold: { type: Type.INTEGER },
    coupling: { type: Type.NUMBER },
    mutationRate: { type: Type.NUMBER },
    dampingStrength: { type: Type.NUMBER },
    branchAngleRad: { type: Type.NUMBER },
    stepLength: { type: Type.NUMBER },
    rationale: { type: Type.STRING },
    testHypothesis: { type: Type.STRING },
  },
  required: [
    'name',
    'tagline',
    'runtimeMode',
    'modality',
    'selectionMechanic',
    'memoryMechanic',
    'seedBits',
    'atoMask',
    'unitCount',
    'symmetryFold',
    'coupling',
    'mutationRate',
    'dampingStrength',
    'rationale',
    'testHypothesis',
  ],
};

const CRITIQUE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    diagnosis: { type: Type.STRING },
    winnerExplanation: { type: Type.STRING },
    nextAdjustmentRationale: { type: Type.STRING },
    suggestedPatch: {
      type: Type.OBJECT,
      properties: {
        selectionMechanic: {
          type: Type.STRING,
          enum: [
            'traceback-promise',
            'klein-eight-house',
            'weighted-tzolkin',
            'bar-dot-hold',
            'ternary-nuclear',
          ],
        },
        memoryMechanic: {
          type: Type.STRING,
          enum: ['dual-occupied-completed', 'messy-metacompiler', 'autoling-informant', 'diachronic-drift'],
        },
        atoMask: { type: Type.STRING },
        coupling: { type: Type.NUMBER },
        mutationRate: { type: Type.NUMBER },
        dampingStrength: { type: Type.NUMBER },
        symmetryFold: { type: Type.INTEGER },
      },
    },
  },
  required: ['diagnosis', 'winnerExplanation', 'nextAdjustmentRationale', 'suggestedPatch'],
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '512kb' }));

  // --- GENOTYPIC AUTOMATA SWARM API (/api/genotype/*) ---

  app.get('/api/genotype/state', (_req, res) => {
    res.json({
      ok: true,
      source: 'backend-genotypic-swarm',
      snapshot: genotypicSwarm.getSnapshot(),
    });
  });

  app.post('/api/genotype/tick', (req, res) => {
    try {
      const body = parseBody(req);
      const steps = typeof body.steps === 'number' ? Math.max(1, Math.min(12, Math.floor(body.steps))) : 1;
      const externalFeedback =
        body.feedback && typeof body.feedback === 'object' ? body.feedback : null;
      const snapshot = genotypicSwarm.stepGenotypeTick({ steps, externalFeedback });
      res.json({ ok: true, source: 'backend-genotypic-swarm', snapshot });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'TICK_FAILED' });
    }
  });

  app.post('/api/genotype/acquire', (req, res) => {
    try {
      const body = parseBody(req);
      const width = Number(body.width);
      const height = Number(body.height);
      const clusters = typeof body.clusters === 'number' ? Math.max(2, Math.min(12, Math.floor(body.clusters))) : 7;
      const label = typeof body.label === 'string' ? body.label.slice(0, 64) : 'Acquired Field';

      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || width * height > 4096) {
        return res.status(400).json({ ok: false, error: 'INVALID_FIELD_DIMENSIONS' });
      }
      if (!Array.isArray(body.rgba) || body.rgba.length !== width * height * 4) {
        return res.status(400).json({ ok: false, error: 'INVALID_RGBA_BUFFER' });
      }
      const rgba = new Uint8ClampedArray(body.rgba.length);
      for (let i = 0; i < body.rgba.length; i++) {
        rgba[i] = Math.max(0, Math.min(255, Math.round(Number(body.rgba[i]) || 0)));
      }

      const result = genotypicSwarm.acquireFieldAndCompileRule({ width, height, rgba, clusters, label });
      return res.json({
        ok: true,
        source: 'backend-genotypic-swarm',
        ruleId: result.rule.id,
        fieldMetrics: result.fieldMetrics,
        snapshot: result.snapshot,
      });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'ACQUIRE_FAILED' });
    }
  });

  app.post('/api/genotype/construct', (req, res) => {
    try {
      const body = parseBody(req);
      const initialSteps =
        typeof body.initialSteps === 'number' ? Math.max(0, Math.min(8, Math.floor(body.initialSteps))) : 2;
      const snapshot = genotypicSwarm.constructFromActiveRules({ initialSteps });
      res.json({ ok: true, source: 'backend-genotypic-swarm', snapshot });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'CONSTRUCT_FAILED' });
    }
  });

  app.post('/api/genotype/refine', (req, res) => {
    try {
      const body = parseBody(req);
      const steps = typeof body.steps === 'number' ? Math.max(1, Math.min(16, Math.floor(body.steps))) : 6;
      const result = genotypicSwarm.refineFormCooperatively({ steps });
      res.json({ ok: true, source: 'backend-genotypic-swarm', ...result });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'REFINE_FAILED' });
    }
  });

  app.post('/api/genotype/reproduce', (req, res) => {
    try {
      const body = parseBody(req);
      const offset =
        Array.isArray(body.offset) && body.offset.length === 3
          ? body.offset.map((n: number) => Math.max(-3, Math.min(3, Number(n) || 0)))
          : [1.55, 0, 0];
      const result = genotypicSwarm.reproduceActiveForm({ offset });
      res.json({ ...result, ok: true, source: 'backend-genotypic-swarm' });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'REPRODUCE_FAILED' });
    }
  });

  app.post('/api/genotype/transform', (req, res) => {
    try {
      const body = parseBody(req);
      const mode = ALLOWED_TRANSFORM_MODES.has(body.mode) ? body.mode : 'house';
      const sourceHouse = ALLOWED_HOUSES.has(body.sourceHouse) ? body.sourceHouse : 'creative';
      const targetHouse = ALLOWED_HOUSES.has(body.targetHouse) ? body.targetHouse : 'abysmal';
      const result = genotypicSwarm.transformActiveRules({ mode, sourceHouse, targetHouse });
      res.json({ ...result, ok: true, source: 'backend-genotypic-swarm' });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'TRANSFORM_FAILED' });
    }
  });

  app.post('/api/genotype/interact', (req, res) => {
    try {
      const body = parseBody(req);
      const entityId = typeof body.entityId === 'string' ? body.entityId.slice(0, 80) : '';
      const action = ALLOWED_ACTIONS.has(body.action) ? body.action : '';
      if (!entityId || !action) {
        return res.status(400).json({ ok: false, error: 'INVALID_INTERACTION_PARAMS' });
      }
      const bitIndex = typeof body.bitIndex === 'number' ? Math.max(0, Math.min(5, Math.floor(body.bitIndex))) : 0;
      const deltaPos =
        Array.isArray(body.deltaPos) && body.deltaPos.length === 3
          ? body.deltaPos.map((n: number) => Math.max(-1.5, Math.min(1.5, Number(n) || 0)))
          : null;
      const frameStep =
        body.frameStep && typeof body.frameStep === 'object'
          ? { dimension: String(body.frameStep.dimension || ''), quality: String(body.frameStep.quality || '') }
          : null;

      const snapshot = genotypicSwarm.interactEntity({
        entityId,
        action,
        bitIndex,
        deltaPos: deltaPos as any,
        frameStep: frameStep as any,
      });
      return res.json({ ok: true, source: 'backend-genotypic-swarm', snapshot });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'INTERACT_FAILED' });
    }
  });

  app.post('/api/genotype/reset', (req, res) => {
    try {
      const body = parseBody(req);
      const seedBits = typeof body.seedBits === 'number' ? Math.floor(body.seedBits) & 63 : 0b101110;
      const snapshot = genotypicSwarm.reset({ seedBits });
      res.json({ ok: true, source: 'backend-genotypic-swarm', snapshot });
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err?.message || 'RESET_FAILED' });
    }
  });

  // --- SWARM FACTORY, STORE, GITHUB PURE JS IMPORTER & A/B LAB API (/api/factory/*) ---

  app.get('/api/factory/store', (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      geminiConfigured,
      blueprints: storeBlueprints,
    });
  });

  app.post('/api/factory/store', (req, res) => {
    try {
      const body = parseBody(req);
      const candidate = validateBlueprint({ ...(body.blueprint ?? body), builtIn: false });
      const idx = storeBlueprints.findIndex((b) => b.id === candidate.id);
      if (idx >= 0) {
        if (storeBlueprints[idx].builtIn) {
          candidate.id = `${candidate.id}-fork-${Date.now().toString(36).slice(-4)}`;
          storeBlueprints.unshift(candidate);
        } else {
          storeBlueprints[idx] = candidate;
        }
      } else {
        if (storeBlueprints.length >= MAX_STORE_BLUEPRINTS) {
          const removable = storeBlueprints.findIndex((b) => !b.builtIn);
          if (removable >= 0) storeBlueprints.splice(removable, 1);
        }
        storeBlueprints.unshift(candidate);
      }
      return res.json({ ok: true, blueprint: candidate, blueprints: storeBlueprints });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'STORE_SAVE_FAILED' });
    }
  });

  app.delete('/api/factory/store/:id', (req, res) => {
    const id = String(req.params.id || '').slice(0, 80);
    const idx = storeBlueprints.findIndex((b) => b.id === id);
    if (idx < 0) return res.status(404).json({ ok: false, error: 'BLUEPRINT_NOT_FOUND' });
    if (storeBlueprints[idx].builtIn) {
      return res.status(400).json({ ok: false, error: 'CANNOT_DELETE_BUILTIN_BLUEPRINT' });
    }
    storeBlueprints.splice(idx, 1);
    return res.json({ ok: true, blueprints: storeBlueprints });
  });

  app.post('/api/factory/deploy', (req, res) => {
    try {
      const body = parseBody(req);
      const bp = validateBlueprint(body.blueprint ?? body);
      genotypicSwarm.reset({ seedBits: bp.seedBits });
      const activeId = genotypicSwarm.activeRuleIds?.[0];
      const germRule = activeId ? genotypicSwarm.rules?.get(activeId) : null;
      if (germRule) {
        germRule.label = bp.name;
        germRule.seedBits = bp.seedBits;
        germRule.atoMask = bp.atoMask;
        germRule.symmetryFold = bp.symmetryFold;
        germRule.branchAngleRad = bp.branchAngleRad;
        germRule.stepLength = bp.stepLength;
      }
      const snapshot = genotypicSwarm.stepGenotypeTick({
        steps: Math.max(3, Math.min(8, Math.round(bp.unitCount / 4))),
      });
      return res.json({ ok: true, deployedBlueprint: bp, snapshot });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'DEPLOY_FAILED' });
    }
  });

  app.post('/api/factory/experiment', (req, res) => {
    try {
      const body = parseBody(req);
      const blueprintA = validateBlueprint(body.blueprintA);
      const blueprintB = validateBlueprint(body.blueprintB);
      const ticks = typeof body.ticks === 'number' ? Math.max(20, Math.min(300, Math.floor(body.ticks))) : 120;
      const seeds = typeof body.seeds === 'number' ? Math.max(1, Math.min(5, Math.floor(body.seeds))) : 3;
      const experiment = runABExperiment(blueprintA, blueprintB, { ticks, seeds });
      return res.json({ ok: true, experiment });
    } catch (err: any) {
      return res.status(400).json({ ok: false, error: err?.message || 'EXPERIMENT_FAILED' });
    }
  });

  // SSRF-hardened GitHub public repository browser for Pure JS pieces
  app.get('/api/factory/github/repos', async (req, res) => {
    try {
      const owner = assertValidGithubSegment(req.query.owner || 'justappgrabbin', 'owner');
      const data = await safeGithubFetch(
        `https://api.github.com/users/${encodeURIComponent(owner)}/repos?sort=updated&per_page=24`,
        true
      );
      if (!Array.isArray(data)) {
        return res.status(502).json({ ok: false, error: 'UNEXPECTED_GITHUB_RESPONSE' });
      }
      const repos = data
        .filter((r: any) => r && !r.private)
        .map((r: any) => ({
          name: String(r.name || ''),
          fullName: String(r.full_name || ''),
          description: String(r.description || '').slice(0, 180),
          language: String(r.language || 'Unknown'),
          defaultBranch: String(r.default_branch || 'main'),
          updatedAt: String(r.updated_at || ''),
          htmlUrl: String(r.html_url || ''),
        }));
      return res.json({ ok: true, owner, repos });
    } catch (err: any) {
      return res.status(400).json({
        ok: false,
        error: `Could not load public repositories (${err?.message || 'GITHUB_ERROR'}). Ensure the owner name is valid and repos are public.`,
      });
    }
  });

  app.get('/api/factory/github/files', async (req, res) => {
    try {
      const owner = assertValidGithubSegment(req.query.owner, 'owner');
      const repo = assertValidGithubSegment(req.query.repo, 'repo');
      const branch = assertValidGithubSegment(req.query.branch || 'main', 'branch');
      const treeData = await safeGithubFetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        true
      );
      const entries = Array.isArray(treeData?.tree) ? treeData.tree : [];
      const CODE_EXT_RE = /\.(m?js|cjs|ts|tsx|json|html)$/i;
      const files = entries
        .filter((item: any) => item && item.type === 'blob' && CODE_EXT_RE.test(String(item.path || '')))
        .map((item: any) => ({
          path: String(item.path),
          size: Number(item.size || 0),
          isPureJs: /\.(m?js|cjs)$/i.test(String(item.path)),
        }))
        .sort((a: any, b: any) => Number(b.isPureJs) - Number(a.isPureJs) || a.path.localeCompare(b.path))
        .slice(0, 120);

      return res.json({ ok: true, owner, repo, branch, files });
    } catch (err: any) {
      return res.status(400).json({
        ok: false,
        error: `Could not list repository files (${err?.message || 'GITHUB_TREE_ERROR'}).`,
      });
    }
  });

  // Zero-eval Pure JS importer (from GitHub file OR pasted Pure JS snippet, with optional Gemini analysis)
  app.post('/api/factory/github/import', async (req, res) => {
    try {
      const body = parseBody(req);
      const useGemini = Boolean(body.useGemini);
      let sourceCode = '';
      let meta: Record<string, any> = {};

      if (typeof body.rawCode === 'string' && body.rawCode.trim().length > 0) {
        sourceCode = body.rawCode.slice(0, 120_000);
        meta = {
          name: typeof body.name === 'string' ? body.name.slice(0, 64) : undefined,
          path: typeof body.path === 'string' ? body.path.slice(0, 120) : 'pasted-piece.js',
        };
      } else {
        const owner = assertValidGithubSegment(body.owner, 'owner');
        const repo = assertValidGithubSegment(body.repo, 'repo');
        const branch = assertValidGithubSegment(body.branch || 'main', 'branch');
        const filePath = assertValidGithubPath(body.path);
        const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${filePath
          .split('/')
          .map(encodeURIComponent)
          .join('/')}`;
        sourceCode = await safeGithubFetch(rawUrl, false);
        meta = {
          owner,
          repo,
          path: filePath,
          url: `https://github.com/${owner}/${repo}/blob/${branch}/${filePath}`,
        };
      }

      const extracted = analyzePureJsSourceToBlueprint(sourceCode, meta);
      let finalBlueprint = extracted.blueprint;
      let rationale = `Static zero-eval analysis detected ${extracted.analysis.detectedSignals.join(', ')} (${extracted.analysis.lineCount} lines, ${extracted.analysis.symbols.length} symbols).`;
      let testHypothesis = `Test how ${finalBlueprint.selectionMechanic} + ${finalBlueprint.memoryMechanic} performs against the baseline swarm in the A/B Mechanic Lab.`;

      if (useGemini) {
        const { ai, error } = getGeminiClient();
        if (!ai) {
          return res.status(503).json({ ok: false, error });
        }
        const prompt = [
          'You are the HexaSwarm Rule Architect analyzing an imported Pure JavaScript piece from the user’s GitHub repository.',
          'Map the core algorithmic mechanics of this JS module into a runnable HexaSwarm blueprint without inventing external libraries.',
          `File: ${meta.owner ? `${meta.owner}/${meta.repo}/${meta.path}` : meta.path}`,
          `Detected static signals: ${extracted.analysis.detectedSignals.join(', ')}`,
          `Exported symbols: ${extracted.analysis.symbols.join(', ') || 'none'}`,
          'Source excerpt:',
          sourceCode.slice(0, 5500),
          'Return valid JSON matching the schema with runtimeMode "pure-js" or "hybrid", a 6-bit atoMask (only 0 and 1), seedBits (0..63), and a crisp rationale + A/B testHypothesis.',
        ].join('\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: BLUEPRINT_RESPONSE_SCHEMA,
          },
        });
        const parsed = JSON.parse(response.text || '{}');
        finalBlueprint = validateBlueprint({
          ...parsed,
          id: extracted.blueprint.id,
          builtIn: false,
          sourceMeta: extracted.blueprint.sourceMeta,
        });
        rationale = String(parsed.rationale || rationale).slice(0, 500);
        testHypothesis = String(parsed.testHypothesis || testHypothesis).slice(0, 400);
      }

      return res.json({
        ok: true,
        blueprint: finalBlueprint,
        analysis: extracted.analysis,
        rationale,
        testHypothesis,
      });
    } catch (err: any) {
      return res.status(400).json({
        ok: false,
        error: `Import failed: ${err?.message || 'IMPORT_ERROR'}`,
      });
    }
  });

  // Server-side Gemini 4 Rule Co-Designer
  app.post('/api/factory/gemini-design', async (req, res) => {
    try {
      const body = parseBody(req);
      const goal = typeof body.goal === 'string' ? body.goal.trim().slice(0, 600) : '';
      if (!goal) {
        return res.status(400).json({ ok: false, error: 'Please describe the swarm or unit improvement goal.' });
      }
      const { ai, error } = getGeminiClient();
      if (!ai) {
        return res.status(503).json({ ok: false, error });
      }

      const base = body.baseBlueprint ? validateBlueprint(body.baseBlueprint) : null;
      const prompt = [
        'You are the HexaSwarm Rule Architect. Design a modular swarm unit blueprint for HexaSwarm’s 5D genotype-phenotype system.',
        'Available runtimeModes: pure-js (deterministic offline JS), hybrid (JS physics + Gemini critique), gemini (Gemini-architected rules).',
        'Available modalities: boolean-vectors, video-synth, dual-swarm, 3d-morph, acoustic-tone.',
        'Available selectionMechanics: traceback-promise, klein-eight-house, weighted-tzolkin, bar-dot-hold, ternary-nuclear.',
        'Available memoryMechanics: dual-occupied-completed, messy-metacompiler, autoling-informant, diachronic-drift.',
        base ? `Current base blueprint: ${JSON.stringify(base)}` : 'No base blueprint selected.',
        `User goal: ${goal}`,
        'Return strictly valid JSON with atoMask as a 6-character binary string (e.g. "110101"), seedBits 0..63, unitCount 4..48, symmetryFold 1..6, coupling 0.05..1, mutationRate 0.02..1, dampingStrength 0..1.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: BLUEPRINT_RESPONSE_SCHEMA,
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const proposedBlueprint = validateBlueprint({
        ...parsed,
        id: `bp-gemini-${Date.now().toString(36)}`,
        builtIn: false,
      });

      return res.json({
        ok: true,
        model: 'gemini-4-hydrogen',
        proposedBlueprint,
        rationale: String(parsed.rationale || '').slice(0, 600),
        testHypothesis: String(parsed.testHypothesis || '').slice(0, 400),
      });
    } catch (err: any) {
      return res.status(502).json({
        ok: false,
        error: `Gemini Rule Architect request failed: ${err?.message || 'UPSTREAM_ERROR'}`,
      });
    }
  });

  // Server-side Gemini 4 A/B Lab Analyst
  app.post('/api/factory/gemini-critique', async (req, res) => {
    try {
      const body = parseBody(req);
      const experiment = body.experiment;
      if (!experiment || !experiment.trialA || !experiment.trialB) {
        return res.status(400).json({ ok: false, error: 'Run an A/B experiment before requesting critique.' });
      }
      const { ai, error } = getGeminiClient();
      if (!ai) {
        return res.status(503).json({ ok: false, error });
      }

      const compact = {
        unitA: {
          name: experiment.trialA.blueprintName,
          runtimeMode: experiment.trialA.runtimeMode,
          modality: experiment.trialA.modality,
          selection: experiment.trialA.selectionMechanic,
          memory: experiment.trialA.memoryMechanic,
          metrics: experiment.trialA.metrics,
        },
        unitB: {
          name: experiment.trialB.blueprintName,
          runtimeMode: experiment.trialB.runtimeMode,
          modality: experiment.trialB.modality,
          selection: experiment.trialB.selectionMechanic,
          memory: experiment.trialB.memoryMechanic,
          metrics: experiment.trialB.metrics,
        },
        deltas: experiment.deltas,
        summary: experiment.summary,
      };

      const prompt = [
        'You are the HexaSwarm A/B Lab Analyst evaluating measured empirical data from two swarm blueprints.',
        'Base every observation strictly on the numbers provided. Do not invent metrics.',
        `Measured Experiment Data: ${JSON.stringify(compact)}`,
        'Return JSON with diagnosis, winnerExplanation, nextAdjustmentRationale, and suggestedPatch for Unit B to improve coverage while keeping oscillation and structural strain low.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: CRITIQUE_RESPONSE_SCHEMA,
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json({
        ok: true,
        model: 'gemini-4-hydrogen',
        critique: {
          diagnosis: String(parsed.diagnosis || '').slice(0, 600),
          winnerExplanation: String(parsed.winnerExplanation || '').slice(0, 500),
          nextAdjustmentRationale: String(parsed.nextAdjustmentRationale || '').slice(0, 500),
          suggestedPatch: parsed.suggestedPatch && typeof parsed.suggestedPatch === 'object' ? parsed.suggestedPatch : {},
        },
      });
    } catch (err: any) {
      return res.status(502).json({
        ok: false,
        error: `Gemini Lab Analyst request failed: ${err?.message || 'UPSTREAM_ERROR'}`,
      });
    }
  });

  // --- OPEN WEIGHTS (TinyLlama, Qwen, Wan, Ditya/DiT, Chitra) & BYO AI SERVER ROUTES ---

  app.get('/api/factory/models/catalog', (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    const byoBaseUrl = (process.env.BYO_AI_BASE_URL || '').trim();
    const byoAiConfigured = /^https?:\/\/.+/.test(byoBaseUrl);
    const localMediaRunnerConfigured = /^https?:\/\/.+/.test((process.env.LOCAL_MEDIA_RUNNER_URL || '').trim());

    res.json({
      ok: true,
      models: OPEN_WEIGHT_MODELS,
      providers: {
        geminiConfigured,
        byoAiConfigured,
        byoAiModel: (process.env.BYO_AI_MODEL || 'qwen2.5:1.5b').slice(0, 80),
        localMediaRunnerConfigured,
      },
    });
  });

  // SSRF-hardened Hugging Face Hub file manifest lookup for downloading real open weights
  app.get('/api/factory/models/hf-files', async (req, res) => {
    try {
      const rawRepo = String(req.query.repo || '').trim();
      const parts = rawRepo.split('/');
      if (parts.length !== 2) {
        return res.status(400).json({ ok: false, error: 'Repository must use owner/model format (e.g. udgamlabs/Chitra-Tiny).' });
      }
      const owner = assertValidGithubSegment(parts[0], 'hf_owner');
      const modelName = assertValidGithubSegment(parts[1], 'hf_model');
      const hfApiUrl = new URL(
        `https://huggingface.co/api/models/${encodeURIComponent(owner)}/${encodeURIComponent(modelName)}?blobs=true`
      );
      if (hfApiUrl.protocol !== 'https:' || hfApiUrl.hostname !== 'huggingface.co') {
        return res.status(400).json({ ok: false, error: 'DISALLOWED_HF_HOST' });
      }

      const resp = await fetch(hfApiUrl.toString(), {
        headers: { 'User-Agent': 'HexaSwarm-Factory/1.0', Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) {
        return res.status(resp.status === 404 ? 404 : 502).json({
          ok: false,
          error: `Hugging Face returned HTTP ${resp.status} for ${owner}/${modelName}.`,
        });
      }
      const data: any = await resp.json();
      const siblings = Array.isArray(data?.siblings) ? data.siblings : [];
      const WEIGHT_RE = /\.(safetensors|gguf|onnx|bin|pt|ckpt|json)$/i;
      const files = siblings
        .filter((s: any) => s && typeof s.rfilename === 'string' && WEIGHT_RE.test(s.rfilename))
        .map((s: any) => {
          const filename = String(s.rfilename);
          const safePath = filename
            .split('/')
            .map(encodeURIComponent)
            .join('/');
          return {
            filename,
            sizeBytes: Number(s.size || s.lfs?.size || 0),
            isWeight: /\.(safetensors|gguf|onnx|bin|pt|ckpt)$/i.test(filename),
            downloadUrl: `https://huggingface.co/${encodeURIComponent(owner)}/${encodeURIComponent(modelName)}/resolve/main/${safePath}?download=true`,
          };
        })
        .sort((a: any, b: any) => Number(b.isWeight) - Number(a.isWeight) || a.filename.localeCompare(b.filename))
        .slice(0, 60);

      return res.json({
        ok: true,
        repo: `${owner}/${modelName}`,
        pipelineTag: String(data?.pipeline_tag || ''),
        downloads: Number(data?.downloads || 0),
        files,
      });
    } catch (err: any) {
      return res.status(400).json({
        ok: false,
        error: `Could not inspect Hugging Face weights: ${err?.message || 'HF_LOOKUP_FAILED'}`,
      });
    }
  });

  // Server-side Bring-Your-Own AI (OpenAI-compatible Ollama / LM Studio / vLLM) Rule Architect
  app.post('/api/factory/byo-design', async (req, res) => {
    try {
      const body = parseBody(req);
      const goal = typeof body.goal === 'string' ? body.goal.trim().slice(0, 600) : '';
      if (!goal) {
        return res.status(400).json({ ok: false, error: 'Please describe the swarm unit goal.' });
      }
      const baseUrlRaw = (process.env.BYO_AI_BASE_URL || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\/.+/.test(baseUrlRaw)) {
        return res.status(503).json({
          ok: false,
          error:
            'BYO_AI_BASE_URL is not configured on the server. Set BYO_AI_BASE_URL (e.g. http://localhost:11434/v1 for Ollama running TinyLlama/Qwen), BYO_AI_MODEL, and optional BYO_AI_API_KEY in server environment secrets.',
        });
      }
      const modelOverride =
        typeof body.model === 'string' && /^[A-Za-z0-9_.:/-]{1,80}$/.test(body.model.trim())
          ? body.model.trim()
          : (process.env.BYO_AI_MODEL || 'qwen2.5:1.5b').trim();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'HexaSwarm-Factory/1.0',
      };
      const byoKey = (process.env.BYO_AI_API_KEY || '').trim();
      if (byoKey) {
        headers.Authorization = `Bearer ${byoKey}`;
      }

      const systemMsg =
        'You are the HexaSwarm Rule Architect. Respond ONLY with a compact JSON object containing: name, tagline, runtimeMode ("byo-ai"|"local-weights"|"pure-js"), modality ("boolean-vectors"|"video-synth"|"photo-synth"|"dual-swarm"|"3d-morph"|"acoustic-tone"), selectionMechanic ("traceback-promise"|"klein-eight-house"|"weighted-tzolkin"|"bar-dot-hold"|"ternary-nuclear"), memoryMechanic ("dual-occupied-completed"|"messy-metacompiler"|"autoling-informant"|"diachronic-drift"), seedBits (0..63), atoMask (6 chars of 0/1), unitCount (4..48), symmetryFold (1..6), coupling (0.05..1), mutationRate (0.02..1), dampingStrength (0..1), rationale, testHypothesis.';

      const resp = await fetch(`${baseUrlRaw}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: modelOverride,
          messages: [
            { role: 'system', content: systemMsg },
            { role: 'user', content: `Design a HexaSwarm unit blueprint for: ${goal}` },
          ],
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!resp.ok) {
        return res.status(502).json({
          ok: false,
          error: `BYO AI server returned HTTP ${resp.status} for model "${modelOverride}".`,
        });
      }

      const data: any = await resp.json();
      const rawText = String(data?.choices?.[0]?.message?.content || '{}');
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
      const proposedBlueprint = validateBlueprint({
        ...parsed,
        id: `bp-byo-${Date.now().toString(36)}`,
        runtimeMode: 'byo-ai',
        localModelId: modelOverride,
        builtIn: false,
      });

      return res.json({
        ok: true,
        model: modelOverride,
        proposedBlueprint,
        rationale: String(parsed.rationale || 'Synthesized via server-side BYO AI endpoint.').slice(0, 600),
        testHypothesis: String(parsed.testHypothesis || 'Compare against baseline in A/B Mechanic Lab.').slice(0, 400),
      });
    } catch (err: any) {
      return res.status(502).json({
        ok: false,
        error: `BYO AI design failed: ${err?.message || 'BYO_UPSTREAM_ERROR'}`,
      });
    }
  });

  // --- VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD) ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HexaSwarm Genotypic Backend & Vite Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
