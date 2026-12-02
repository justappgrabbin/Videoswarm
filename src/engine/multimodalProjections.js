/**
 * Multimodal Perceptual Realization Engine (Sections 17 & 19)
 *
 * Projects the SAME addressed 6-bit semantic state into three interacting perceptual spaces
 * without creating separate exhaustive state spaces:
 *   1. Tone (proposed correspondence: Cognition <-> Tone):
 *      Frequency, phase, amplitude, 6-line rhythmic pulse, waveform, plus browser-native
 *      Web Audio API synthesis.
 *   2. Color (proposed correspondence: Response <-> Color):
 *      Explicitly separates Source Offered property (+b), Observer Reception (-b), and
 *      Realized Chromatic Condition (R), integrated with 3-tree GP RGB.
 *   3. Line (proposed correspondence: Activation <-> Line):
 *      Activated relationships as topological edges -> linked edge chains -> regenerable
 *      2D/3D geometric embedding with explicit embedding coordinates & constraints.
 *
 * Also provides Frame(t) = Render(State(t)) native-delta tracking so unchanged frame
 * properties persist across browser-generated audiovisual frames.
 */

import { getHexagramByBits } from './iching.js';
import { decodeHexagram3Plus2Plus1, decodeHexagram3Plus3 } from './calculator.js';
import { resolveTzolkin } from './maya.js';
import { createGPColorGenome, evaluateGPColor } from './gpColor.js';

export const MULTIMODAL_EPISTEMIC_NOTE =
  'Proposed correspondence (Cognition↔Tone, Response↔Color, Activation↔Line) implemented as interacting projections of one addressed state, not attributed to ancient source texts.';

// Just-intonation pentatonic/hexatonic frequency ratios anchored to A3 = 220 Hz
const HARMONIC_RATIOS = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8, 2];

/**
 * 1) TONE PROJECTION (Acoustic / Temporal)
 */
export function projectTone(bits, { tone = 1, tzolkinT = 0 } = {}) {
  const reg = bits & 63;
  const hex = getHexagramByBits(reg);
  const p33 = decodeHexagram3Plus3(reg);
  const p321 = decodeHexagram3Plus2Plus1(reg);
  const tz = resolveTzolkin(tzolkinT);

  const baseFreq = 220 * HARMONIC_RATIOS[p33.expressive3];
  const octaveMul = p321.field1 === 1 ? 1.5 : 1.0;
  const toneDetune = 1 + ((tone - 1) % 6) * 0.025;
  const frequencyHz = Number((baseFreq * octaveMul * toneDetune).toFixed(2));
  const phaseRad = Number((((tz.c13 / 13) * Math.PI * 2 + p33.receptive3 * 0.39) % (Math.PI * 2)).toFixed(3));
  const amplitude = Number((0.28 + hex.yangRatio * 0.52).toFixed(3));
  const rhythmPattern = [...hex.lines]; // 6-beat binary pulse from the 6 hexagram lines
  const waveforms = ['sine', 'triangle', 'sine', 'sawtooth'];
  const waveform = waveforms[p321.field2];
  const tempoBpm = Math.round(72 + p33.receptive3 * 8 + (tz.c13 % 5) * 3);

  return {
    modality: 'Tone',
    correspondence: 'Cognition ↔ Tone (proposed)',
    registerBits: reg,
    frequencyHz,
    harmonicHz: Number((frequencyHz * HARMONIC_RATIOS[(p33.receptive3 % 6) + 1]).toFixed(2)),
    phaseRad,
    amplitude,
    waveform,
    tempoBpm,
    rhythmPattern,
    rhythmString: rhythmPattern.map((v) => (v ? '●' : '○')).join(' '),
  };
}

/**
 * Real Browser-Native Web Audio Synthesizer (triggered by user interaction, zero external assets)
 */
let sharedAudioCtx = null;

export function playToneProjection(toneProj, durationSec = 0.85) {
  if (typeof window === 'undefined') return { played: false, reason: 'NO_BROWSER_WINDOW' };
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return { played: false, reason: 'WEBAUDIO_UNSUPPORTED' };

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc1 = sharedAudioCtx.createOscillator();
    const osc2 = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();

    osc1.type = toneProj.waveform || 'sine';
    osc1.frequency.setValueAtTime(toneProj.frequencyHz, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(toneProj.harmonicHz || toneProj.frequencyHz * 1.5, now);

    // Shape envelope according to the 6-bit rhythm pattern
    const stepDur = durationSec / 6;
    gain.gain.setValueAtTime(0.001, now);
    const pattern = toneProj.rhythmPattern || [1, 1, 1, 1, 1, 1];
    for (let i = 0; i < 6; i++) {
      const t = now + i * stepDur;
      const peak = pattern[i] ? Math.min(0.22, toneProj.amplitude * 0.25) : 0.03;
      gain.gain.linearRampToValueAtTime(peak, t + stepDur * 0.25);
      gain.gain.linearRampToValueAtTime(0.015, t + stepDur * 0.92);
    }
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(sharedAudioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.04);
    osc2.stop(now + durationSec + 0.04);

    return { played: true, frequencyHz: toneProj.frequencyHz, durationSec };
  } catch (err) {
    return { played: false, reason: err?.message || 'AUDIO_ERROR' };
  }
}

/**
 * 2) COLOR PROJECTION (Chromatic: Offered +b vs Observer Reception -b -> Realized R)
 */
export function projectColor(bits, { colorChannel = 1, observerBias = [1.0, 0.96, 0.92], seed = 42064 } = {}) {
  const reg = bits & 63;
  const hex = getHexagramByBits(reg);
  const p33 = decodeHexagram3Plus3(reg);

  // Source offered spectral emission (+b) evaluated via compositional 3-tree GP RGB
  const gpGenome = createGPColorGenome(reg, { base: (colorChannel % 5) + 1, tone: 3, color: colorChannel }, seed);
  const offeredRgb = evaluateGPColor(gpGenome, {
    x: p33.expressive3 / 7,
    y: p33.receptive3 / 7,
    z: hex.yangRatio,
    nx: 0,
    ny: 1,
    nz: 0,
    yangRatio: hex.yangRatio,
    symmetry: hex.symmetry,
    complexity: hex.complexity,
    depth: 0.5,
    morphA: 0.5,
    morphB: 0.5,
    strain: 0.1,
    dist: 0.4,
    baseNorm: 0.6,
    toneNorm: 0.5,
    colorNorm: colorChannel / 6,
  });

  // Observer reception filter (-b) modulated by active Color response channel (1..6)
  const channelShifts = [
    [1.04, 0.95, 0.88],
    [0.92, 1.04, 0.95],
    [0.88, 0.96, 1.06],
    [1.02, 1.02, 0.90],
    [0.96, 0.90, 1.04],
    [1.00, 1.00, 1.00],
  ];
  const chBias = channelShifts[(Math.max(1, colorChannel) - 1) % 6];
  const receptionRgb = [
    Math.min(1, Math.max(0.05, observerBias[0] * chBias[0])),
    Math.min(1, Math.max(0.05, observerBias[1] * chBias[1])),
    Math.min(1, Math.max(0.05, observerBias[2] * chBias[2])),
  ];

  // Realized chromatic condition (R = spectral product of source offer & observer reception)
  const realizedRgb = [
    Number(Math.min(1, offeredRgb[0] * receptionRgb[0]).toFixed(3)),
    Number(Math.min(1, offeredRgb[1] * receptionRgb[1]).toFixed(3)),
    Number(Math.min(1, offeredRgb[2] * receptionRgb[2]).toFixed(3)),
  ];

  const toHex = (rgb) =>
    '#' +
    rgb
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v * 255)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('');

  return {
    modality: 'Color',
    correspondence: 'Response ↔ Color (proposed)',
    registerBits: reg,
    sourceOffered: {
      polarity: '+b',
      rgb: offeredRgb.map((v) => Number(v.toFixed(3))),
      hex: toHex(offeredRgb),
    },
    observerReception: {
      polarity: '-b',
      colorChannel,
      rgb: receptionRgb.map((v) => Number(v.toFixed(3))),
      hex: toHex(receptionRgb),
    },
    realizedCondition: {
      kind: 'R',
      rgb: realizedRgb,
      hex: toHex(realizedRgb),
    },
  };
}

/**
 * 3) LINE PROJECTION (Topology -> Linked Edge Chains -> Regenerable Geometric Embedding)
 */
export function projectLineGeometry(bits, { scale = 1.0, phaseRad = 0 } = {}) {
  const reg = bits & 63;
  const hex = getHexagramByBits(reg);
  const p321 = decodeHexagram3Plus2Plus1(reg);

  // Each of the 6 lines activates an edge in a structured chain; Yang = continuous bridge, Yin = bifurcated/offset joint
  const edges = [];
  const vertices2D = [[0, 0]];
  const vertices3D = [[0, 0, 0]];

  let x = 0;
  let y = 0;
  let z = 0;
  let angle = phaseRad;
  const baseTurn = ((p321.field3 + 1) / 8) * (Math.PI * 0.65);

  for (let i = 0; i < 6; i++) {
    const isYang = ((reg >> i) & 1) === 1;
    const segLen = (isYang ? 0.38 : 0.24) * scale;
    angle += isYang ? baseTurn * 0.55 : -baseTurn * 0.85;
    const elev = ((i - 2.5) / 3) * (p321.field2 * 0.14 + 0.12);

    const nx = x + Math.cos(angle) * segLen;
    const ny = y + Math.sin(angle) * segLen;
    const nz = z + Math.sin(angle * 0.5 + elev) * segLen * 0.6;

    edges.push({
      lineIndex: i + 1,
      fromVertex: i,
      toVertex: i + 1,
      activePolarity: isYang ? 'yang-continuous' : 'yin-hinged',
      length: Number(segLen.toFixed(3)),
      turnAngleRad: Number(angle.toFixed(3)),
    });

    x = nx;
    y = ny;
    z = nz;
    vertices2D.push([Number(x.toFixed(3)), Number(y.toFixed(3))]);
    vertices3D.push([Number(x.toFixed(3)), Number(y.toFixed(3)), Number(z.toFixed(3))]);
  }

  // Compute closure distance & boundary classification
  const endDist = Math.hypot(x, y);
  const closedBoundary = endDist < 0.45 * scale || hex.symmetry >= 0.83;

  return {
    modality: 'Line',
    correspondence: 'Activation ↔ Line (proposed)',
    registerBits: reg,
    edgeCount: edges.length,
    vertexCount: vertices2D.length,
    closedBoundary,
    embeddingRule: { scale, phaseRad, baseTurn: Number(baseTurn.toFixed(3)) },
    edges,
    vertices2D,
    vertices3D,
  };
}

/**
 * Unified Multimodal Bundle from ONE shared addressed state + Frame(t) Native Delta tracker
 */
export function projectAllModalities(bits, options = {}) {
  const tone = projectTone(bits, {
    tone: options.tone ?? 1,
    tzolkinT: options.tzolkinT ?? 0,
  });
  const color = projectColor(bits, {
    colorChannel: options.colorChannel ?? 1,
    observerBias: options.observerBias ?? [1.0, 0.96, 0.92],
    seed: options.seed ?? 42064,
  });
  const line = projectLineGeometry(bits, {
    scale: options.scale ?? 1.0,
    phaseRad: tone.phaseRad,
  });

  return {
    registerBits: bits & 63,
    epistemicNote: MULTIMODAL_EPISTEMIC_NOTE,
    tone,
    color,
    line,
  };
}

/**
 * Browser Video Native-Delta Frame Composer: Frame(t) = Render(State(t))
 * Computes exact changed vs persistent properties between consecutive frames so
 * unrelated identity, topology, or color state is NOT reconstructed!
 */
export function composeVideoDeltaFrame(prevFrame, nextState) {
  const proj = projectAllModalities(nextState.bits, {
    tone: nextState.tone ?? 1,
    colorChannel: nextState.colorChannel ?? 1,
    tzolkinT: nextState.tick ?? 0,
    seed: nextState.seed ?? 42064,
  });

  const frame = {
    tick: nextState.tick ?? 0,
    entityId: nextState.entityId || 'E001',
    bits: nextState.bits & 63,
    position: nextState.position ? [...nextState.position] : [0, 0, 0],
    orientationRad: nextState.orientationRad ?? 0,
    tone: proj.tone,
    color: proj.color,
    line: proj.line,
  };

  if (!prevFrame) {
    return {
      frame,
      changedKeys: ['entityId', 'bits', 'position', 'orientationRad', 'tone', 'color', 'line'],
      persistentKeys: [],
      regeneratedCount: 7,
      persistentCount: 0,
    };
  }

  const changedKeys = [];
  const persistentKeys = [];

  const samePos =
    prevFrame.position[0] === frame.position[0] &&
    prevFrame.position[1] === frame.position[1] &&
    prevFrame.position[2] === frame.position[2];

  if (prevFrame.entityId !== frame.entityId) changedKeys.push('entityId');
  else persistentKeys.push('entityId');

  if (prevFrame.bits !== frame.bits) changedKeys.push('bits');
  else persistentKeys.push('bits');

  if (!samePos) changedKeys.push('position');
  else persistentKeys.push('position');

  if (prevFrame.orientationRad !== frame.orientationRad) changedKeys.push('orientationRad');
  else persistentKeys.push('orientationRad');

  // If bits/register did NOT change, topology & color persist unchanged!
  if (prevFrame.bits === frame.bits) {
    frame.color = prevFrame.color;
    frame.line = prevFrame.line;
    persistentKeys.push('color', 'line');
  } else {
    changedKeys.push('color', 'line');
  }

  if (prevFrame.tone.frequencyHz !== frame.tone.frequencyHz || prevFrame.tone.phaseRad !== frame.tone.phaseRad) {
    changedKeys.push('tone');
  } else {
    frame.tone = prevFrame.tone;
    persistentKeys.push('tone');
  }

  return {
    frame,
    changedKeys,
    persistentKeys,
    regeneratedCount: changedKeys.length,
    persistentCount: persistentKeys.length,
  };
}
