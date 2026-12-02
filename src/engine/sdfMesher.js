/**
 * Pure JavaScript 3D Implicit SDF + CSG Evaluator & Adaptive-LOD Surface Nets Mesher
 *
 * Level 1 ATO compliant (zero neural networks, zero external libraries).
 * Extracts continuous, manifold 3D triangle meshes with analytical gradient normals
 * and per-vertex Compositional GP RGB colors from recursive MorphogenesisEngine nodes.
 */

import { evaluateGPColor } from './gpColor.js';
import { DIMENSIONS } from './swarmEngine.js';

export const LOD_RESOLUTIONS = {
  low: 20,
  medium: 28,
  high: 38,
};

/**
 * Prepare lightweight flat primitive structs from MorphNodes for tight inner-loop SDF evaluation.
 */
export function prepareSDFPrimitives(nodes) {
  const solids = [];
  const carvers = [];

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!n.alive) continue;
    const p = n.phenotype;
    const ax = p.worldStart[0];
    const ay = p.worldStart[1];
    const az = p.worldStart[2];
    const bx = p.worldEnd[0];
    const by = p.worldEnd[1];
    const bz = p.worldEnd[2];
    const cx = p.worldCenter[0];
    const cy = p.worldCenter[1];
    const cz = p.worldCenter[2];
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const segLenSq = dx * dx + dy * dy + dz * dz || 1e-6;
    const segLen = Math.sqrt(segLenSq);
    const ux = dx / segLen;
    const uy = dy / segLen;
    const uz = dz / segLen;

    const prim = {
      node: n,
      id: n.id,
      dimensionId: n.dimensionId,
      primitive: p.sdfPrimitive || 'capsule',
      csgOp: p.csgOp || 'smoothUnion',
      ax, ay, az,
      bx, by, bz,
      cx, cy, cz,
      dx, dy, dz,
      ux, uy, uz,
      segLen,
      segLenSq,
      halfLen: segLen * 0.5,
      r: Math.max(0.025, p.currentRadius),
      blendK: Math.max(0.03, p.blendK || 0.12),
    };

    if (prim.csgOp === 'smoothSubtract') {
      carvers.push(prim);
    } else {
      solids.push(prim);
    }
  }

  return { solids, carvers };
}

/**
 * Exact 3D Primitive Signed Distance Functions
 */
function evalPrimitiveSDF(px, py, pz, pr) {
  const kind = pr.primitive;

  if (kind === 'capsule') {
    const pax = px - pr.ax;
    const pay = py - pr.ay;
    const paz = pz - pr.az;
    let h = (pax * pr.dx + pay * pr.dy + paz * pr.dz) / pr.segLenSq;
    if (h < 0) h = 0;
    else if (h > 1) h = 1;
    const rx = pax - pr.dx * h;
    const ry = pay - pr.dy * h;
    const rz = paz - pr.dz * h;
    return Math.sqrt(rx * rx + ry * ry + rz * rz) - pr.r;
  }

  if (kind === 'ellipsoid') {
    // Oriented spheroid aligned with node axis (ux, uy, uz)
    const vx = px - pr.cx;
    const vy = py - pr.cy;
    const vz = pz - pr.cz;
    const axial = vx * pr.ux + vy * pr.uy + vz * pr.uz;
    const radSq = Math.max(0, vx * vx + vy * vy + vz * vz - axial * axial);
    const rx = Math.max(0.04, pr.r);
    const ry = Math.max(0.04, pr.halfLen + pr.r * 0.65);
    const nx = Math.sqrt(radSq) / rx;
    const ny = axial / ry;
    const k0 = Math.sqrt(nx * nx + ny * ny);
    if (k0 < 1e-6) return -Math.min(rx, ry);
    const k1 = Math.sqrt((nx / rx) * (nx / rx) + (ny / ry) * (ny / ry));
    return (k0 * (k0 - 1.0)) / (k1 || 1e-5);
  }

  if (kind === 'cylinder') {
    // Capped rounded cylinder aligned with node axis
    const vx = px - pr.cx;
    const vy = py - pr.cy;
    const vz = pz - pr.cz;
    const axial = vx * pr.ux + vy * pr.uy + vz * pr.uz;
    const rad = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - axial * axial));
    const bevel = Math.min(0.04, pr.r * 0.22);
    const dr = rad - (pr.r - bevel);
    const da = Math.abs(axial) - Math.max(0.02, pr.halfLen - bevel);
    const out = Math.hypot(Math.max(dr, 0), Math.max(da, 0));
    const inn = Math.min(Math.max(dr, da), 0);
    return out + inn - bevel;
  }

  if (kind === 'torus') {
    // Oriented torus around node axis (ux, uy, uz), major radius = pr.r, tube radius = max(0.045, pr.halfLen)
    const vx = px - pr.cx;
    const vy = py - pr.cy;
    const vz = pz - pr.cz;
    const axial = vx * pr.ux + vy * pr.uy + vz * pr.uz;
    const radial = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - axial * axial));
    const qx = radial - pr.r;
    const tubeR = Math.max(0.048, pr.halfLen * 0.95);
    return Math.sqrt(qx * qx + axial * axial) - tubeR;
  }

  // Fallback sphere at center
  const vx = px - pr.cx;
  const vy = py - pr.cy;
  const vz = pz - pr.cz;
  return Math.sqrt(vx * vx + vy * vy + vz * vz) - pr.r;
}

/**
 * Polynomial smooth minimum (CSG Smooth Union)
 */
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/**
 * Polynomial smooth subtraction (CSG Smooth Difference: solid minus carver)
 */
function smaxSubtract(dSolid, dCarve, k) {
  const negCarve = -dCarve;
  const h = Math.max(k - Math.abs(dSolid - negCarve), 0.0) / k;
  return Math.max(dSolid, negCarve) + h * h * k * 0.25;
}

/**
 * Evaluate the complete scene SDF (all smooth-unioned solids minus all CSG smooth subtractions).
 * Exported so acceptance tests can directly verify hollow cavities and surface continuity.
 */
export function evaluateSceneSDF(px, py, pz, prepared) {
  const { solids, carvers } = prepared;
  if (solids.length === 0) return 10.0;

  let d = evalPrimitiveSDF(px, py, pz, solids[0]);
  for (let i = 1; i < solids.length; i++) {
    const pr = solids[i];
    const di = evalPrimitiveSDF(px, py, pz, pr);
    d = smin(d, di, pr.blendK);
  }

  for (let j = 0; j < carvers.length; j++) {
    const c = carvers[j];
    const dc = evalPrimitiveSDF(px, py, pz, c);
    d = smaxSubtract(d, dc, c.blendK);
  }

  return d;
}

/**
 * Evaluate central-difference analytical gradient normal at (px, py, pz)
 */
function evaluateSDFNormal(px, py, pz, prepared, eps) {
  const dx = evaluateSceneSDF(px + eps, py, pz, prepared) - evaluateSceneSDF(px - eps, py, pz, prepared);
  const dy = evaluateSceneSDF(px, py + eps, pz, prepared) - evaluateSceneSDF(px, py - eps, pz, prepared);
  const dz = evaluateSceneSDF(px, py, pz + eps, prepared) - evaluateSceneSDF(px, py, pz - eps, prepared);
  const len = Math.hypot(dx, dy, dz) || 1;
  return [dx / len, dy / len, dz / len];
}

/**
 * Compute adaptive world bounding box around active solid primitives
 */
function computeBounds(solids) {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < solids.length; i++) {
    const pr = solids[i];
    const pad = pr.r + pr.blendK + (pr.primitive === 'torus' ? pr.halfLen + 0.14 : 0.18);
    minX = Math.min(minX, pr.ax - pad, pr.bx - pad, pr.cx - pad);
    minY = Math.min(minY, pr.ay - pad, pr.by - pad, pr.cz - pad);
    minZ = Math.min(minZ, pr.az - pad, pr.bz - pad, pr.cz - pad);
    maxX = Math.max(maxX, pr.ax + pad, pr.bx + pad, pr.cx + pad);
    maxY = Math.max(maxY, pr.ay + pad, pr.by + pad, pr.cz + pad);
    maxZ = Math.max(maxZ, pr.az + pad, pr.bz + pad, pr.cz + pad);
  }

  if (!Number.isFinite(minX)) {
    return { min: [-1, 0, -1], max: [1, 2, 1], size: [2, 2, 2], center: [0, 1, 0] };
  }

  // Keep cubic-ish voxels by expanding smaller axes slightly around center
  const sx = maxX - minX;
  const sy = maxY - minY;
  const sz = maxZ - minZ;
  const maxSpan = Math.max(sx, sy, sz, 0.8);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const halfX = Math.max(sx * 0.52, maxSpan * 0.34);
  const halfY = Math.max(sy * 0.52, maxSpan * 0.34);
  const halfZ = Math.max(sz * 0.52, maxSpan * 0.34);

  return {
    min: [cx - halfX, cy - halfY, cz - halfZ],
    max: [cx + halfX, cy + halfY, cz + halfZ],
    size: [halfX * 2, halfY * 2, halfZ * 2],
    center: [cx, cy, cz],
  };
}

/**
 * Evaluate blended surface color at vertex (px, py, pz) with normal (nx, ny, nz).
 * Supports:
 *   - 'gp': 3-tree Compositional Genetic Programming RGB (primary generative color)
 *   - 'reference': Reference-guided GP RGB
 *   - 'dimension': Optional fixed dimension inspection colors
 */
function evaluateSurfaceColor(px, py, pz, nx, ny, nz, prepared, options) {
  const { solids, carvers } = prepared;
  const colorMode = options.colorMode || 'gp';
  const refTarget = colorMode === 'reference' ? options.referenceColor : null;
  const selectedId = options.selectedNodeId || null;

  let wSum = 0;
  let rAcc = 0;
  let gAcc = 0;
  let bAcc = 0;

  // Find dominant nearest solids and soft-blend their GP RGB expressions across smooth CSG junctions
  let bestDist = Infinity;
  let bestSolid = solids[0];
  const dists = new Float32Array(solids.length);
  for (let i = 0; i < solids.length; i++) {
    const d = evalPrimitiveSDF(px, py, pz, solids[i]);
    dists[i] = d;
    if (d < bestDist) {
      bestDist = d;
      bestSolid = solids[i];
    }
  }

  const distOrigin = Math.hypot(px, py, pz);
  for (let i = 0; i < solids.length; i++) {
    const delta = dists[i] - bestDist;
    if (delta > 0.28) continue;
    const pr = solids[i];
    const w = Math.exp(-delta * 13.5);
    const n = pr.node;

    let rgb;
    if (colorMode === 'dimension') {
      const dim = DIMENSIONS[n.dimensionId] || DIMENSIONS.D1;
      rgb = [dim.rgb[0] / 255, dim.rgb[1] / 255, dim.rgb[2] / 255];
    } else {
      const ctx = {
        x: px,
        y: py,
        z: pz,
        nx,
        ny,
        nz,
        yangRatio: n.genotype.hexagram.yangRatio,
        symmetry: n.genotype.hexagram.symmetry,
        complexity: n.genotype.hexagram.complexity,
        depth: n.depth / 3,
        morphA: n.genotype.internalState.D2_morphogenA,
        morphB: n.genotype.internalState.D2_morphogenB,
        strain: n.phenotype.strain,
        dist: Math.min(2.0, distOrigin),
        baseNorm: n.canonicalAddress.base / 5,
        toneNorm: n.canonicalAddress.tone / 6,
        colorNorm: n.canonicalAddress.color / 6,
      };
      rgb = evaluateGPColor(n.genotype.colorGenome, ctx, refTarget);
    }

    // Visual strain / repair indicator integrated organically into vertex pigment
    if (n.damaged) {
      const pulse = 0.42;
      rgb = [
        Math.min(1, rgb[0] * (1 - pulse) + 0.96 * pulse),
        rgb[1] * (1 - pulse) + 0.28 * pulse,
        rgb[2] * (1 - pulse) + 0.22 * pulse,
      ];
    } else if (selectedId && n.id === selectedId && options.highlightSelected) {
      rgb = [
        Math.min(1, rgb[0] * 0.82 + 0.24),
        Math.min(1, rgb[1] * 0.82 + 0.24),
        Math.min(1, rgb[2] * 0.82 + 0.22),
      ];
    }

    rAcc += rgb[0] * w;
    gAcc += rgb[1] * w;
    bAcc += rgb[2] * w;
    wSum += w;
  }

  let r = wSum > 0 ? rAcc / wSum : 0.6;
  let g = wSum > 0 ? gAcc / wSum : 0.6;
  let b = wSum > 0 ? bAcc / wSum : 0.6;

  // Subtle carved-cavity interior ambient darkening for CSG smoothSubtract faces
  if (carvers.length > 0 && colorMode !== 'dimension') {
    for (let c = 0; c < carvers.length; c++) {
      const dc = Math.abs(evalPrimitiveSDF(px, py, pz, carvers[c]));
      if (dc < 0.08) {
        const innerTint = 1.0 - (1.0 - dc / 0.08) * 0.32;
        r *= innerTint;
        g *= innerTint;
        b *= innerTint;
      }
    }
  }

  return [r, g, b, bestSolid ? bestSolid.id : null];
}

// 12 edges of a unit voxel cube (corner indices 0..7 where index = (x) | (y<<1) | (z<<2))
const CUBE_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7], // X edges
  [0, 2], [1, 3], [4, 6], [5, 7], // Y edges
  [0, 4], [1, 5], [2, 6], [3, 7], // Z edges
];

const CORNER_OFFSETS = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

/**
 * Extract a continuous 3D surface mesh via Pure JS Surface Nets at the chosen LOD.
 */
export function extractSDFSurface(nodes, options = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const lod = options.lod && LOD_RESOLUTIONS[options.lod] ? options.lod : 'medium';
  const N = options.resolution || LOD_RESOLUTIONS[lod];
  const prepared = prepareSDFPrimitives(nodes);
  const bounds = computeBounds(prepared.solids);

  if (prepared.solids.length === 0) {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      colors: new Float32Array(0),
      indices: new Uint32Array(0),
      vertexCount: 0,
      triangleCount: 0,
      bounds,
      volumeEstimate: 0,
      lod,
      resolution: N,
      extractMs: 0,
      colorStats: { uniqueBuckets: 0, minDistToFixedDim: 0, avgRgb: [0, 0, 0] },
    };
  }

  const nx = N;
  const ny = N;
  const nz = N;
  const dx = bounds.size[0] / (nx - 1);
  const dy = bounds.size[1] / (ny - 1);
  const dz = bounds.size[2] / (nz - 1);
  const voxelVol = dx * dy * dz;

  // 1. Sample 3D scalar SDF grid
  const totalSamples = nx * ny * nz;
  const field = new Float32Array(totalSamples);
  let insideCount = 0;

  let idx = 0;
  for (let z = 0; z < nz; z++) {
    const wz = bounds.min[2] + z * dz;
    for (let y = 0; y < ny; y++) {
      const wy = bounds.min[1] + y * dy;
      for (let x = 0; x < nx; x++) {
        const wx = bounds.min[0] + x * dx;
        const val = evaluateSceneSDF(wx, wy, wz, prepared);
        field[idx++] = val;
        if (val < 0) insideCount++;
      }
    }
  }

  const cellX = nx - 1;
  const cellY = ny - 1;
  const cellZ = nz - 1;
  const cellVertIndex = new Int32Array(cellX * cellY * cellZ);
  cellVertIndex.fill(-1);

  const posList = [];
  const normList = [];
  const colList = [];
  const gradEps = Math.min(dx, dy, dz) * 0.45;
  const strideY = nx;
  const strideZ = nx * ny;

  // 2. Place one smooth vertex inside every active sign-change voxel cell (Surface Nets)
  const cornerVals = new Float32Array(8);
  let vertCount = 0;

  for (let z = 0; z < cellZ; z++) {
    const zBase = z * strideZ;
    const cellZBase = z * cellX * cellY;
    for (let y = 0; y < cellY; y++) {
      const yzBase = zBase + y * strideY;
      const cellYZBase = cellZBase + y * cellX;
      for (let x = 0; x < cellX; x++) {
        const i000 = yzBase + x;
        let mask = 0;
        const v0 = field[i000];
        const v1 = field[i000 + 1];
        const v2 = field[i000 + strideY];
        const v3 = field[i000 + strideY + 1];
        const v4 = field[i000 + strideZ];
        const v5 = field[i000 + strideZ + 1];
        const v6 = field[i000 + strideZ + strideY];
        const v7 = field[i000 + strideZ + strideY + 1];

        if (v0 < 0) mask |= 1;
        if (v1 < 0) mask |= 2;
        if (v2 < 0) mask |= 4;
        if (v3 < 0) mask |= 8;
        if (v4 < 0) mask |= 16;
        if (v5 < 0) mask |= 32;
        if (v6 < 0) mask |= 64;
        if (v7 < 0) mask |= 128;

        if (mask === 0 || mask === 255) continue;

        cornerVals[0] = v0; cornerVals[1] = v1; cornerVals[2] = v2; cornerVals[3] = v3;
        cornerVals[4] = v4; cornerVals[5] = v5; cornerVals[6] = v6; cornerVals[7] = v7;

        let cx = 0;
        let cy = 0;
        let cz = 0;
        let crossings = 0;

        for (let e = 0; e < 12; e++) {
          const a = CUBE_EDGES[e][0];
          const b = CUBE_EDGES[e][1];
          const va = cornerVals[a];
          const vb = cornerVals[b];
          if ((va < 0) === (vb < 0)) continue;
          const denom = va - vb;
          const t = Math.abs(denom) > 1e-6 ? va / denom : 0.5;
          const ca = CORNER_OFFSETS[a];
          const cb = CORNER_OFFSETS[b];
          cx += ca[0] + (cb[0] - ca[0]) * t;
          cy += ca[1] + (cb[1] - ca[1]) * t;
          cz += ca[2] + (cb[2] - ca[2]) * t;
          crossings++;
        }

        const invC = crossings > 0 ? 1 / crossings : 0.5;
        let wx = bounds.min[0] + (x + cx * invC) * dx;
        let wy = bounds.min[1] + (y + cy * invC) * dy;
        let wz = bounds.min[2] + (z + cz * invC) * dz;

        // One Newton-Raphson projection onto the exact SDF=0 isosurface for ultra-crisp geometry
        const nrm = evaluateSDFNormal(wx, wy, wz, prepared, gradEps);
        const fVal = evaluateSceneSDF(wx, wy, wz, prepared);
        const maxShift = Math.min(dx, dy, dz) * 0.48;
        const shift = Math.max(-maxShift, Math.min(maxShift, fVal));
        wx -= nrm[0] * shift;
        wy -= nrm[1] * shift;
        wz -= nrm[2] * shift;

        const rgb = evaluateSurfaceColor(wx, wy, wz, nrm[0], nrm[1], nrm[2], prepared, options);

        posList.push(wx, wy, wz);
        normList.push(nrm[0], nrm[1], nrm[2]);
        colList.push(rgb[0], rgb[1], rgb[2]);

        cellVertIndex[cellYZBase + x] = vertCount++;
      }
    }
  }

  // 3. Emit outward-oriented quads for every interior grid edge with a sign change
  const indices = [];
  const getCellVert = (x, y, z) => cellVertIndex[(z * cellY + y) * cellX + x];

  const emitQuad = (i0, i1, i2, i3) => {
    if (i0 < 0 || i1 < 0 || i2 < 0 || i3 < 0) return;

    // Verify triangle normal matches average outward analytical SDF gradient normal
    const p0x = posList[i0 * 3], p0y = posList[i0 * 3 + 1], p0z = posList[i0 * 3 + 2];
    const p1x = posList[i1 * 3], p1y = posList[i1 * 3 + 1], p1z = posList[i1 * 3 + 2];
    const p2x = posList[i2 * 3], p2y = posList[i2 * 3 + 1], p2z = posList[i2 * 3 + 2];

    const e1x = p1x - p0x, e1y = p1y - p0y, e1z = p1z - p0z;
    const e2x = p2x - p0x, e2y = p2y - p0y, e2z = p2z - p0z;
    const fnx = e1y * e2z - e1z * e2y;
    const fny = e1z * e2x - e1x * e2z;
    const fnz = e1x * e2y - e1y * e2x;

    const gnx = normList[i0 * 3] + normList[i1 * 3] + normList[i2 * 3] + normList[i3 * 3];
    const gny = normList[i0 * 3 + 1] + normList[i1 * 3 + 1] + normList[i2 * 3 + 1] + normList[i3 * 3 + 1];
    const gnz = normList[i0 * 3 + 2] + normList[i1 * 3 + 2] + normList[i2 * 3 + 2] + normList[i3 * 3 + 2];

    if (fnx * gnx + fny * gny + fnz * gnz >= 0) {
      indices.push(i0, i1, i2, i0, i2, i3);
    } else {
      indices.push(i0, i3, i2, i0, i2, i1);
    }
  };

  for (let z = 1; z < nz - 1; z++) {
    const zBase = z * strideZ;
    for (let y = 1; y < ny - 1; y++) {
      const yzBase = zBase + y * strideY;
      for (let x = 1; x < nx - 1; x++) {
        const i = yzBase + x;
        const v0 = field[i];

        // Edge along +X (shared by 4 cells around (x, y-1..y, z-1..z))
        if (x < cellX) {
          const vx = field[i + 1];
          if ((v0 < 0) !== (vx < 0)) {
            emitQuad(
              getCellVert(x, y - 1, z - 1),
              getCellVert(x, y, z - 1),
              getCellVert(x, y, z),
              getCellVert(x, y - 1, z)
            );
          }
        }

        // Edge along +Y (shared by 4 cells around (x-1..x, y, z-1..z))
        if (y < cellY) {
          const vy = field[i + strideY];
          if ((v0 < 0) !== (vy < 0)) {
            emitQuad(
              getCellVert(x - 1, y, z - 1),
              getCellVert(x - 1, y, z),
              getCellVert(x, y, z),
              getCellVert(x, y, z - 1)
            );
          }
        }

        // Edge along +Z (shared by 4 cells around (x-1..x, y-1..y, z))
        if (z < cellZ) {
          const vz = field[i + strideZ];
          if ((v0 < 0) !== (vz < 0)) {
            emitQuad(
              getCellVert(x - 1, y - 1, z),
              getCellVert(x, y - 1, z),
              getCellVert(x, y, z),
              getCellVert(x - 1, y, z)
            );
          }
        }
      }
    }
  }

  // 4. Compute real GP RGB diversity statistics for diagnostics & acceptance testing
  const colorBuckets = new Set();
  const fixedDims = Object.values(DIMENSIONS).map((d) => [d.rgb[0] / 255, d.rgb[1] / 255, d.rgb[2] / 255]);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let totalMinFixedDist = 0;

  for (let i = 0; i < vertCount; i++) {
    const r = colList[i * 3];
    const g = colList[i * 3 + 1];
    const b = colList[i * 3 + 2];
    rSum += r;
    gSum += g;
    bSum += b;
    const key = `${Math.round(r * 16)},${Math.round(g * 16)},${Math.round(b * 16)}`;
    colorBuckets.add(key);

    let minD = Infinity;
    for (let f = 0; f < fixedDims.length; f++) {
      const d = Math.hypot(r - fixedDims[f][0], g - fixedDims[f][1], b - fixedDims[f][2]);
      if (d < minD) minD = d;
    }
    totalMinFixedDist += minD;
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    positions: new Float32Array(posList),
    normals: new Float32Array(normList),
    colors: new Float32Array(colList),
    indices: new Uint32Array(indices),
    vertexCount: vertCount,
    triangleCount: Math.floor(indices.length / 3),
    bounds,
    volumeEstimate: Number((insideCount * voxelVol).toFixed(4)),
    lod,
    resolution: N,
    extractMs: Number((t1 - t0).toFixed(2)),
    colorStats: {
      uniqueBuckets: colorBuckets.size,
      avgDistToFixedDim: vertCount > 0 ? Number((totalMinFixedDist / vertCount).toFixed(3)) : 0,
      avgRgb: vertCount > 0 ? [rSum / vertCount, gSum / vertCount, bSum / vertCount] : [0, 0, 0],
    },
  };
}
