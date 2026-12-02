/**
 * Pure JavaScript Real-Time Spacetime Video Synthesizer & Optical Renderer
 *
 * Synthesizes continuous real-time video frames from the 5D I Ching swarm without
 * any neural network, using coupled 2D spacetime wave interference, directional
 * dimensional advection, and 6-bit hexagram harmonic kernels.
 */

import { DIMENSIONS } from './swarmEngine.js';

export class SpacetimeVideoRenderer {
  constructor(fieldWidth = 192, fieldHeight = 108) {
    this.fw = fieldWidth;
    this.fh = fieldHeight;
    const size = fieldWidth * fieldHeight;

    // Coupled RGB luminance + 2D wave interference buffers
    this.r = new Float32Array(size);
    this.g = new Float32Array(size);
    this.b = new Float32Array(size);
    this.rNext = new Float32Array(size);
    this.gNext = new Float32Array(size);
    this.bNext = new Float32Array(size);

    // Real-time 2D wave-equation scalar field (u = height, v = velocity)
    this.waveU = new Float32Array(size);
    this.waveV = new Float32Array(size);

    // Offscreen canvas for hardware-accelerated bilinear upscaling of pixel video
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = fieldWidth;
    this.offscreen.height = fieldHeight;
    this.offCtx = this.offscreen.getContext('2d');
    this.imageData = this.offCtx.createImageData(fieldWidth, fieldHeight);
  }

  clearField() {
    this.r.fill(0);
    this.g.fill(0);
    this.b.fill(0);
    this.waveU.fill(0);
    this.waveV.fill(0);
  }

  /**
   * Step the continuous spacetime pixel video field one frame forward
   */
  updateVideoField(engine, lens = 'ALL') {
    const fw = this.fw;
    const fh = this.fh;
    const r = this.r;
    const g = this.g;
    const b = this.b;
    const rN = this.rNext;
    const gN = this.gNext;
    const bN = this.bNext;
    const waveU = this.waveU;
    const waveV = this.waveV;

    const persistence = Math.max(0.72, Math.min(0.955, engine.config.fieldPersistence));
    const dimWeights = engine.config.dimensionWeights;

    // 1. Directional advection offset guided by active perception lens or balanced 5D balance
    let advX = 0;
    let advY = 0;
    if (lens === 'D1') advY = 0.65; // Movement pulls waves upward (read from y + advY)
    else if (lens === 'D3') advY = -0.65; // Being pulls waves downward
    else if (lens === 'D2') advX = Math.sin(engine.time * 0.7) * 0.8;
    else if (lens === 'D4') {
      advX = 0;
      advY = 0;
    } else {
      // Subtle organic counter-drift from D1 vs D3 net energy
      advY = (engine.metrics.dimensionEnergy.D1 - engine.metrics.dimensionEnergy.D3) * 0.28;
    }

    // 2. Diffuse + advect luminance channels & step 2D wave interference equation
    for (let y = 1; y < fh - 1; y++) {
      const row = y * fw;
      const srcY = Math.max(1, Math.min(fh - 2, Math.round(y + advY)));
      const srcRow = srcY * fw;
      for (let x = 1; x < fw - 1; x++) {
        const idx = row + x;
        const srcX = Math.max(1, Math.min(fw - 2, Math.round(x + advX)));
        const sIdx = srcRow + srcX;

        // 5-point Laplacian diffusion + persistence decay
        const avgR = (r[sIdx] * 4 + r[sIdx - 1] + r[sIdx + 1] + r[sIdx - fw] + r[sIdx + fw]) * 0.125;
        const avgG = (g[sIdx] * 4 + g[sIdx - 1] + g[sIdx + 1] + g[sIdx - fw] + g[sIdx + fw]) * 0.125;
        const avgB = (b[sIdx] * 4 + b[sIdx - 1] + b[sIdx + 1] + b[sIdx - fw] + b[sIdx + fw]) * 0.125;

        rN[idx] = avgR * persistence;
        gN[idx] = avgG * persistence;
        bN[idx] = avgB * persistence;

        // 2D spacetime wave equation: laplacian drives vertical wave acceleration
        const lap =
          waveU[idx - 1] + waveU[idx + 1] + waveU[idx - fw] + waveU[idx + fw] - 4 * waveU[idx];
        waveV[idx] = (waveV[idx] + lap * 0.16) * 0.94;
      }
    }

    for (let i = 0; i < fw * fh; i++) {
      waveU[i] = Math.max(-2.5, Math.min(2.5, waveU[i] + waveV[i]));
    }

    // Swap ping-pong buffers
    this.r = rN;
    this.g = gN;
    this.b = bN;
    this.rNext = r;
    this.gNext = g;
    this.bNext = b;

    const curR = this.r;
    const curG = this.g;
    const curB = this.b;

    // 3. Deposit each Dual-Pair unit's 6-line I Ching wavelet into the live video buffer
    const units = engine.units;
    const lensMeta = lens !== 'ALL' ? DIMENSIONS[lens] : null;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const dim = DIMENSIONS[u.dimensionId];
      const wDim = dimWeights[u.dimensionId];
      if (wDim <= 0.02) continue;

      const p = u.phenotype;
      const gData = u.genotype;
      const hex = gData.hexagram;

      // Determine visibility/weight through active Perception Lens
      let lensScale = 1.0;
      if (lensMeta) {
        if (u.dimensionId === lens) {
          lensScale = 1.35;
        } else {
          // Every dimension perceives the other dimensions through its own inner matrix!
          const innerVal = p.innerDimensions[lens] || 0.25;
          lensScale = 0.25 + innerVal * 0.72;
        }
      }

      const gx = Math.floor(p.x * (fw - 2)) + 1;
      const gy = Math.floor(p.y * (fh - 2)) + 1;

      // Radii scaled by energy & coherence
      const rad = u.dimensionId === 'D5' ? 11 : Math.round(5 + p.energy * 3.5);
      const [cr, cg, cb] = dim.rgb;
      const intensity = (0.14 + p.luminance * 0.18) * wDim * lensScale;

      // Wavelet emission modulated by 6 I Ching lines (Yang = +crest, Yin = -trough)
      const waveDrive = (hex.yangRatio - 0.45) * 0.65 * wDim * lensScale * Math.sin(p.phase);

      const yMin = Math.max(1, gy - rad);
      const yMax = Math.min(fh - 2, gy + rad);
      const xMin = Math.max(1, gx - rad);
      const xMax = Math.min(fw - 2, gx + rad);

      for (let py = yMin; py <= yMax; py++) {
        const dy = (py - gy) / rad;
        const row = py * fw;
        // Map vertical offset inside kernel to one of the 6 I Ching hexagram lines!
        // Movement reads bottom-up; Being reads top-down
        let lineSlot = Math.floor(((1 - dy) * 0.5) * 6);
        lineSlot = Math.max(0, Math.min(5, lineSlot));
        if (u.dimensionId === 'D3') lineSlot = 5 - lineSlot;
        const isYang = gData.lines[lineSlot] === 1;

        for (let px = xMin; px <= xMax; px++) {
          const dx = (px - gx) / rad;
          const dist2 = dx * dx + dy * dy;
          if (dist2 > 1) continue;

          // Yin lines introduce a clean central break (symbolic slit interference!)
          let lineMod = 1.0;
          if (!isYang && Math.abs(dx) < 0.24) {
            lineMod = 0.35;
          }

          // Design dimension stamps subtle 4-fold lattice harmonics
          if (u.dimensionId === 'D4') {
            lineMod *= 0.65 + 0.45 * Math.cos(dx * Math.PI * 2) * Math.cos(dy * Math.PI * 2);
          }

          const fall = (1 - dist2) * (1 - dist2) * lineMod;
          const idx = row + px;

          curR[idx] = Math.min(255, curR[idx] + cr * fall * intensity);
          curG[idx] = Math.min(255, curG[idx] + cg * fall * intensity);
          curB[idx] = Math.min(255, curB[idx] + cb * fall * intensity);
          waveV[idx] += waveDrive * fall * 0.35;
        }
      }
    }

    // 4. Emergent 5th Dimension Interference Blooms at convergence zones
    for (let z = 0; z < engine.emergenceZones.length; z++) {
      const zone = engine.emergenceZones[z];
      const zx = Math.floor(zone.x * (fw - 2)) + 1;
      const zy = Math.floor(zone.y * (fh - 2)) + 1;
      const zRad = Math.round(9 + zone.strength * 9);
      const yMin = Math.max(1, zy - zRad);
      const yMax = Math.min(fh - 2, zy + zRad);
      const xMin = Math.max(1, zx - zRad);
      const xMax = Math.min(fw - 2, zx + zRad);

      for (let py = yMin; py <= yMax; py++) {
        const dy = (py - zy) / zRad;
        const row = py * fw;
        for (let px = xMin; px <= xMax; px++) {
          const dx = (px - zx) / zRad;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > 1) continue;
          // Concentric harmonic interference ring
          const ring = Math.pow(Math.cos(d * Math.PI * 2.5 - engine.time * 3.2), 2);
          const env = (1 - d) * zone.strength * 0.22 * ring;
          const idx = row + px;
          curR[idx] = Math.min(255, curR[idx] + 254 * env);
          curG[idx] = Math.min(255, curG[idx] + 232 * env);
          curB[idx] = Math.min(255, curB[idx] + 178 * env);
          waveV[idx] += Math.sin(d * 6 - engine.time * 4) * env * 0.4;
        }
      }
    }

    // 5. Interactive pointer ripple directly in the spacetime video field
    if (engine.pointer.active && engine.pointer.down && engine.pointer.tool !== 'probe') {
      const px0 = Math.floor(engine.pointer.x * (fw - 2)) + 1;
      const py0 = Math.floor(engine.pointer.y * (fh - 2)) + 1;
      const pr = 9;
      for (let py = Math.max(1, py0 - pr); py <= Math.min(fh - 2, py0 + pr); py++) {
        for (let px = Math.max(1, px0 - pr); px <= Math.min(fw - 2, px0 + pr); px++) {
          const d2 = ((px - px0) * (px - px0) + (py - py0) * (py - py0)) / (pr * pr);
          if (d2 < 1) {
            const idx = py * fw + px;
            const f = (1 - d2) * 0.55;
            waveV[idx] += f * 0.9;
            curR[idx] = Math.min(255, curR[idx] + 229 * f * 0.25);
            curG[idx] = Math.min(255, curG[idx] + 169 * f * 0.25);
            curB[idx] = Math.min(255, curB[idx] + 60 * f * 0.25);
          }
        }
      }
    }

    // 6. Tone-map coupled luminance + wave caustic interference into ImageData RGBA
    const data = this.imageData.data;
    for (let i = 0; i < fw * fh; i++) {
      const w = waveU[i];
      // Caustic shimmer where wave slope / amplitude peaks
      const caustic = Math.max(0, Math.abs(w) * 34);
      const baseR = 7 + curR[i] * 1.18 + caustic * 0.95;
      const baseG = 9 + curG[i] * 1.18 + caustic * 0.85;
      const baseB = 14 + curB[i] * 1.22 + caustic * 0.7;

      // Soft filmic shoulder compression (prevents harsh clipping, keeps rich cinematic tonal range)
      const p4 = i * 4;
      data[p4] = Math.min(255, Math.floor((baseR / (1 + baseR / 360)) * 1.45));
      data[p4 + 1] = Math.min(255, Math.floor((baseG / (1 + baseG / 360)) * 1.45));
      data[p4 + 2] = Math.min(255, Math.floor((baseB / (1 + baseB / 360)) * 1.45));
      data[p4 + 3] = 255;
    }

    this.offCtx.putImageData(this.imageData, 0, 0);
  }

  /**
   * Render complete interactive video frame onto target HTMLCanvasElement
   */
  render(ctx, width, height, engine, options = {}) {
    const mode = options.mode || 'composite';
    const lens = options.lens || 'ALL';
    const showMarkers = options.showMarkers !== false;
    const showLinks = options.showLinks !== false;
    const showGrid = options.showGrid === true || mode === 'blueprint';

    // Step pixel video field
    this.updateVideoField(engine, lens);

    ctx.save();
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, width, height);

    if (mode === 'dual-split') {
      this.renderDualSplit(ctx, width, height, engine, lens);
      ctx.restore();
      return;
    }

    // Layer 1: Upscaled Real-Time Spacetime Optical Video Field
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = mode === 'blueprint' ? 0.42 : 1.0;
    ctx.drawImage(this.offscreen, 0, 0, width, height);
    ctx.globalAlpha = 1.0;

    // Subtle filmic scanline / optical grain vignette for grounded cinema depth
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.32,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vignette.addColorStop(0, 'rgba(7, 9, 14, 0)');
    vignette.addColorStop(1, 'rgba(7, 9, 14, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Pure video mode returns right after the synthesized optical pixel stream
    if (mode === 'pure-video') {
      ctx.restore();
      return;
    }

    // Layer 2: Optional 16x16 State Space Address Coordinate Grid
    if (showGrid) {
      this.drawStateSpaceGrid(ctx, width, height);
    }

    // Layer 3: Harmonic Resonant Links between Dual-Pair Units
    if (showLinks) {
      ctx.lineWidth = 1;
      for (let i = 0; i < engine.links.length; i++) {
        const lk = engine.links[i];
        if (lens !== 'ALL' && lk.dimA !== lens && lk.dimB !== lens) continue;
        const alpha = Math.min(0.45, lk.resonance * (mode === 'blueprint' ? 0.52 : 0.34));
        ctx.strokeStyle = lk.isCrossDim
          ? `rgba(254, 243, 199, ${alpha})`
          : `rgba(148, 163, 184, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.moveTo(lk.x1 * width, lk.y1 * height);
        ctx.lineTo(lk.x2 * width, lk.y2 * height);
        ctx.stroke();
      }
    }

    // Layer 4: Emergence Convergence Rings (5th Dimension)
    for (let z = 0; z < engine.emergenceZones.length; z++) {
      const zone = engine.emergenceZones[z];
      const zx = zone.x * width;
      const zy = zone.y * height;
      const r = 18 + zone.strength * 34 + Math.sin(engine.time * 3 + z) * 4;
      ctx.strokeStyle = `rgba(254, 243, 199, ${0.18 + zone.strength * 0.32})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(zx, zy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Layer 5: Dual-Pair Phenotype Units & Dimensional Signifiers
    const units = engine.units;
    const selectedId = engine.selectedUnitId;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const dim = DIMENSIONS[u.dimensionId];
      const p = u.phenotype;
      const ux = p.x * width;
      const uy = p.y * height;
      const isSelected = u.id === selectedId;

      const lensFocus = lens === 'ALL' || lens === u.dimensionId || isSelected;
      const alpha = lensFocus ? 0.94 : 0.24;

      // Trajectory ribbon trail
      if (p.trail.length > 2) {
        ctx.beginPath();
        ctx.moveTo(p.trail[0][0] * width, p.trail[0][1] * height);
        for (let t = 1; t < p.trail.length; t++) {
          ctx.lineTo(p.trail[t][0] * width, p.trail[t][1] * height);
        }
        ctx.lineTo(ux, uy);
        ctx.strokeStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha * 0.34})`;
        ctx.lineWidth = isSelected ? 2 : 1.15;
        ctx.stroke();
      }

      // Dimension-distinct Phenotype Geometry
      ctx.save();
      ctx.translate(ux, uy);

      if (u.dimensionId === 'D1') {
        // Movement (Bottom -> Top): Upward chevron / ascending vector glyph
        ctx.strokeStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha})`;
        ctx.fillStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha * 0.25})`;
        ctx.lineWidth = isSelected ? 2 : 1.3;
        const s = isSelected ? 8 : 5.5;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.25);
        ctx.lineTo(s, s * 0.85);
        ctx.lineTo(0, s * 0.3);
        ctx.lineTo(-s, s * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (u.dimensionId === 'D2') {
        // Evolution (Lateral / Branching): Dual paired orbital rings
        ctx.strokeStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha})`;
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        const r = isSelected ? 5.2 : 3.8;
        ctx.beginPath();
        ctx.arc(-r * 0.72, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 0.72, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (u.dimensionId === 'D3') {
        // Being (Top -> Bottom): Downward weighted anchor triangle + core point
        ctx.strokeStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha})`;
        ctx.fillStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha * 0.25})`;
        ctx.lineWidth = isSelected ? 2 : 1.3;
        const s = isSelected ? 8 : 5.5;
        ctx.beginPath();
        ctx.moveTo(0, s * 1.25);
        ctx.lineTo(s, -s * 0.85);
        ctx.lineTo(-s, -s * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (u.dimensionId === 'D4') {
        // Design (4th Dimension Lattice): Rotated square / structural diamond frame
        ctx.strokeStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha})`;
        ctx.lineWidth = isSelected ? 2 : 1.25;
        const s = isSelected ? 8.5 : 5.8;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${alpha * 0.85})`;
        ctx.fillRect(-1.5, -1.5, 3, 3);
      } else {
        // D5 Emergence: Luminous 8-point harmonic star / convergence core
        ctx.strokeStyle = `rgba(254, 243, 199, ${alpha})`;
        ctx.fillStyle = `rgba(254, 243, 199, ${alpha * 0.35})`;
        ctx.lineWidth = 1.5;
        const s = isSelected ? 10 : 7.5;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-s * 1.4, 0);
        ctx.lineTo(s * 1.4, 0);
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(0, s * 1.4);
        ctx.stroke();
      }

      // Draw mini 6-line I Ching genotype bar next to selected unit or in blueprint mode
      if (isSelected || (mode === 'blueprint' && i % 2 === 0 && lensFocus)) {
        this.drawMiniHexagram(ctx, 13, -11, u.genotype.lines, u.genotype.changingMask, dim.colorHex, alpha);
      }

      // Draw Dimensional Identifying Labels:
      // Movement = 1 Title | Evolution = 2 Titles | Being = Numbers | Design = Structural Form | Emergence = Unified
      const shouldLabel =
        showMarkers &&
        lensFocus &&
        (isSelected ||
          mode === 'blueprint' ||
          u.dimensionId === 'D5' ||
          i % 3 === 0);

      if (shouldLabel && p.identifier) {
        ctx.font =
          u.dimensionId === 'D3'
            ? '500 10.5px "IBM Plex Mono", monospace'
            : '500 10.5px "DM Sans", sans-serif';
        ctx.textBaseline = 'middle';
        const labelX = isSelected || mode === 'blueprint' ? 29 : 11;
        const labelText = p.identifier.badge;

        // Subtle legibility scrim behind text
        const textW = ctx.measureText(labelText).width;
        ctx.fillStyle = 'rgba(7, 9, 14, 0.68)';
        ctx.fillRect(labelX - 3, -7, textW + 6, 14);

        ctx.fillStyle = isSelected
          ? '#FEF3C7'
          : `rgba(${dim.rgb[0]}, ${dim.rgb[1]}, ${dim.rgb[2]}, ${Math.min(1, alpha + 0.05)})`;
        ctx.fillText(labelText, labelX, 0);
      }

      // Selected crosshair reticle
      if (isSelected) {
        ctx.strokeStyle = '#E5A93C';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-21, 0);
        ctx.lineTo(-13, 0);
        ctx.moveTo(13, 0);
        ctx.lineTo(21, 0);
        ctx.moveTo(0, -21);
        ctx.lineTo(0, -13);
        ctx.moveTo(0, 13);
        ctx.lineTo(0, 21);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Subtle directional margin cues (Bottom-Up Movement axis vs Top-Down Being axis) in blueprint mode
    if (mode === 'blueprint') {
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.fillText('D1 MOVEMENT ↑ (BOTTOM → TOP · 1 TITLE)', 14, height - 14);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.fillText('D3 BEING ↓ (TOP → BOTTOM · NUMBERS)', 14, 20);
    }

    ctx.restore();
  }

  /**
   * Dual-Split Mode: Left = Genotype Symbolic Expression Space, Right = Phenotype Live Video
   */
  renderDualSplit(ctx, width, height, engine, lens) {
    const midX = Math.floor(width * 0.5);

    // RIGHT HALF: Live Phenotype Video Synthesis
    ctx.save();
    ctx.beginPath();
    ctx.rect(midX, 0, width - midX, height);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.offscreen, midX, 0, width - midX, height);

    for (const u of engine.units) {
      const dim = DIMENSIONS[u.dimensionId];
      const ux = midX + u.phenotype.x * (width - midX);
      const uy = u.phenotype.y * height;
      const isSel = u.id === engine.selectedUnitId;
      ctx.fillStyle = isSel ? '#FEF3C7' : dim.colorHex;
      ctx.beginPath();
      ctx.arc(ux, uy, isSel ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (isSel) {
        ctx.strokeStyle = '#E5A93C';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ux, uy, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // LEFT HALF: Genotype Space (Live 6-bit I Ching Matrix & Action Rules)
    ctx.fillStyle = '#090D15';
    ctx.fillRect(0, 0, midX, height);

    const cols = 8;
    const rows = 8;
    const padX = 24;
    const padY = 48;
    const cellW = (midX - padX * 2) / cols;
    const cellH = (height - padY * 2) / rows;

    // Count units occupying each of the 64 I Ching hexagram states
    const occupants = new Array(64);
    for (let i = 0; i < 64; i++) occupants[i] = [];
    for (const u of engine.units) {
      if (lens === 'ALL' || u.dimensionId === lens) {
        occupants[u.genotype.bits].push(u);
      }
    }

    const selected = engine.getSelectedUnit();
    let selGenoX = null;
    let selGenoY = null;

    for (let bits = 0; bits < 64; bits++) {
      const col = bits % 8;
      const row = Math.floor(bits / 8);
      const cx = padX + col * cellW;
      const cy = padY + row * cellH;
      const list = occupants[bits];
      const hasSelected = selected && selected.genotype.bits === bits;

      ctx.strokeStyle = hasSelected ? '#E5A93C' : 'rgba(30, 41, 59, 0.85)';
      ctx.lineWidth = hasSelected ? 1.5 : 1;
      ctx.fillStyle =
        list.length > 0
          ? `rgba(${DIMENSIONS[list[0].dimensionId].rgb[0]}, ${DIMENSIONS[list[0].dimensionId].rgb[1]}, ${DIMENSIONS[list[0].dimensionId].rgb[2]}, ${Math.min(0.28, 0.08 + list.length * 0.06)})`
          : 'rgba(13, 17, 26, 0.7)';

      ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
      ctx.strokeRect(cx + 2, cy + 2, cellW - 4, cellH - 4);

      // Draw tiny 6-line hexagram inside occupied cells
      const lines = [
        (bits >> 0) & 1,
        (bits >> 1) & 1,
        (bits >> 2) & 1,
        (bits >> 3) & 1,
        (bits >> 4) & 1,
        (bits >> 5) & 1,
      ];
      const barColor =
        list.length > 0 ? DIMENSIONS[list[0].dimensionId].colorHex : 'rgba(100, 116, 139, 0.35)';
      this.drawMiniHexagram(
        ctx,
        cx + cellW * 0.5 - 6,
        cy + cellH * 0.5 - 9,
        lines,
        list[0]?.genotype.changingMask || 0,
        barColor,
        list.length > 0 ? 0.95 : 0.45
      );

      if (list.length > 0) {
        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(String(list.length), cx + 6, cy + 13);
      }

      if (hasSelected) {
        selGenoX = cx + cellW * 0.5;
        selGenoY = cy + cellH * 0.5;
      }
    }

    // Center divider & correspondence bridge between selected Genotype & Phenotype
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, height);
    ctx.stroke();

    if (selected && selGenoX !== null && selGenoY !== null) {
      const phenoX = midX + selected.phenotype.x * (width - midX);
      const phenoY = selected.phenotype.y * height;
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(selGenoX, selGenoY);
      ctx.bezierCurveTo(midX, selGenoY, midX, phenoY, phenoX, phenoY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Split panel captions
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText('GENOTYPE · 64-STATE I CHING EXPRESSION MATRIX', 24, 26);
    ctx.fillText('PHENOTYPE · REAL-TIME SPACETIME VIDEO', midX + 20, 26);
  }

  drawStateSpaceGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.lineWidth = 1;
    const cols = 16;
    const rows = 16;
    for (let c = 1; c < cols; c++) {
      const x = (c / cols) * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const y = (r / rows) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMiniHexagram(ctx, x, y, lines, changingMask, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const w = 12;
    const h = 1.6;
    const gap = 3.2;
    // Draw line 5 at top down to line 0 at bottom
    for (let i = 0; i < 6; i++) {
      const lineIdx = 5 - i;
      const ly = y + i * gap;
      const isChanging = ((changingMask >> lineIdx) & 1) === 1;
      ctx.fillStyle = isChanging ? '#FEF3C7' : color;
      if (lines[lineIdx] === 1) {
        ctx.fillRect(x, ly, w, h);
      } else {
        ctx.fillRect(x, ly, w * 0.4, h);
        ctx.fillRect(x + w * 0.6, ly, w * 0.4, h);
      }
    }
    ctx.restore();
  }
}
