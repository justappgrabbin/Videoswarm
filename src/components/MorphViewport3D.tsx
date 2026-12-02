import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { extractSDFSurface } from '../engine/sdfMesher.js';
import { DIMENSIONS } from '../engine/swarmEngine.js';
import type {
  MorphColorMode,
  MorphLOD,
  MorphMeshStats,
  MorphVisualStyle,
} from '../engine/types';

interface MorphViewport3DProps {
  engine: any;
  isPlaying: boolean;
  visualStyle: MorphVisualStyle;
  lod: MorphLOD;
  colorMode: MorphColorMode;
  showSkeleton: boolean;
  selectedNodeId: string | null;
  revision: number;
  onSelectNode: (nodeId: string) => void;
  onMeshStats: (stats: MorphMeshStats) => void;
  onTickSync: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

function createToonGradientTexture(): THREE.DataTexture {
  const data = new Uint8Array([
    56, 56, 56, 255,
    122, 122, 122, 255,
    196, 196, 196, 255,
    250, 250, 250, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createStudioFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#111520';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.48);
    radGrad.addColorStop(0, 'rgba(34, 42, 60, 0.55)');
    radGrad.addColorStop(0.6, 'rgba(18, 22, 33, 0.25)');
    radGrad.addColorStop(1, 'rgba(13, 16, 23, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric calibration rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let r = 48; r <= 220; r += 44) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle cardinal ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.beginPath();
    ctx.moveTo(cx - 220, cy);
    ctx.lineTo(cx + 220, cy);
    ctx.moveTo(cx, cy - 220);
    ctx.lineTo(cx, cy + 220);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMicroBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = 112 + ((seed >>> 24) & 31);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export const MorphViewport3D: React.FC<MorphViewport3DProps> = ({
  engine,
  isPlaying,
  visualStyle,
  lod,
  colorMode,
  showSkeleton,
  selectedNodeId,
  revision,
  onSelectNode,
  onMeshStats,
  onTickSync,
  onCanvasReady,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Live refs so React prop updates never tear down the WebGL context
  const propsRef = useRef({
    engine,
    isPlaying,
    visualStyle,
    lod,
    colorMode,
    showSkeleton,
    selectedNodeId,
    revision,
    onSelectNode,
    onMeshStats,
    onTickSync,
    onCanvasReady,
  });
  propsRef.current = {
    engine,
    isPlaying,
    visualStyle,
    lod,
    colorMode,
    showSkeleton,
    selectedNodeId,
    revision,
    onSelectNode,
    onMeshStats,
    onTickSync,
    onCanvasReady,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect software WebGL cleanly via WEBGL_debug_renderer_info
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const probeGl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rStr = String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rStr);
        }
      }
    } catch {
      isSoftwareGl = false;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    propsRef.current.onCanvasReady?.(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0f17);
    scene.fog = new THREE.FogExp2(0x0c0f17, 0.085);

    // 2. Studio PMREM RoomEnvironment (mandatory on all devices for realistic PBR & metalness)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    // 3. Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 45);
    camera.position.set(2.45, 1.85, 2.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.92, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.1;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // 4. Three-point studio lighting (warm key + cool sky/ground hemi + cyan-silver rim)
    const hemi = new THREE.HemisphereLight(0xb2ceff, 0x1a1e2b, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.15);
    keyLight.position.set(3.4, 5.2, 3.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      const d = 2.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7cd8ff, 1.15);
    rimLight.position.set(-3.8, 2.8, -3.2);
    scene.add(rimLight);

    // 5. Grounded Studio Floor Pedestal
    const floorTex = createStudioFloorTexture();
    const floorGeo = new THREE.CircleGeometry(4.4, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // 6. Materials for the 4 visual styles
    const bumpTex = createMicroBumpTexture();
    const toonTex = createToonGradientTexture();
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    bumpTex.anisotropy = maxAniso;
    floorTex.anisotropy = maxAniso;

    const materials = {
      pbr: new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.34,
        metalness: 0.14,
        clearcoat: 0.36,
        clearcoatRoughness: 0.24,
        bumpMap: bumpTex,
        bumpScale: 0.006,
      }),
      stylized: new THREE.MeshToonMaterial({
        vertexColors: true,
        gradientMap: toonTex,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.09,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        ior: 1.46,
        transmission: isSoftwareGl ? 0 : 0.62,
        thickness: 0.65,
        transparent: isSoftwareGl,
        opacity: isSoftwareGl ? 0.78 : 1.0,
      }),
      topologyBase: new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.75,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
      topologyWire: new THREE.MeshBasicMaterial({
        vertexColors: true,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      }),
    };

    // 7. Dynamic SDF Surface Mesh & Topology Wireframe
    const morphGeo = new THREE.BufferGeometry();
    const morphMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(morphGeo, materials.pbr);
    morphMesh.castShadow = !isSoftwareGl;
    morphMesh.receiveShadow = !isSoftwareGl;
    scene.add(morphMesh);

    const wireMesh = new THREE.Mesh(morphGeo, materials.topologyWire);
    wireMesh.visible = false;
    scene.add(wireMesh);

    // 8. Articulated Skeleton, Ontological Bonds & Pickable Node Markers
    const overlayGroup = new THREE.Group();
    scene.add(overlayGroup);

    const boneGeo = new THREE.BufferGeometry();
    const boneMat = new THREE.LineBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.72,
    });
    const boneLines = new THREE.LineSegments(boneGeo, boneMat);
    overlayGroup.add(boneLines);

    const bondGeo = new THREE.BufferGeometry();
    const bondMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
    });
    const bondLines = new THREE.LineSegments(bondGeo, bondMat);
    overlayGroup.add(bondLines);

    const markerGroup = new THREE.Group();
    overlayGroup.add(markerGroup);
    const sharedJointGeo = new THREE.SphereGeometry(0.038, 12, 10);

    // Selected node subtle halo ring
    const ringGeo = new THREE.RingGeometry(0.085, 0.108, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Reusable objects outside render loop
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const downPos = { x: 0, y: 0 };
    const jointMeshes: THREE.Mesh[] = [];

    let lastBuildSignature = '';
    let lastTargetId = '';
    let lastSyncTime = 0;

    const rebuildMorphSurface = () => {
      const { engine: eng, lod: curLod, colorMode: curColor, visualStyle: curStyle, selectedNodeId: selId, showSkeleton: skel } =
        propsRef.current;

      const meshData = extractSDFSurface(eng.nodes, {
        lod: curLod,
        colorMode: curColor,
        referenceColor: eng.config.referenceColor,
        selectedNodeId: selId,
        highlightSelected: skel,
      });

      morphGeo.setAttribute('position', new THREE.BufferAttribute(meshData.positions, 3));
      morphGeo.setAttribute('normal', new THREE.BufferAttribute(meshData.normals, 3));
      morphGeo.setAttribute('color', new THREE.BufferAttribute(meshData.colors, 3));
      morphGeo.setIndex(new THREE.BufferAttribute(meshData.indices, 1));
      morphGeo.computeBoundingSphere();

      // Update material for active visual style
      if (curStyle === 'topology') {
        morphMesh.material = materials.topologyBase;
        wireMesh.visible = true;
      } else {
        wireMesh.visible = false;
        morphMesh.material =
          curStyle === 'stylized'
            ? materials.stylized
            : curStyle === 'glass'
            ? materials.glass
            : materials.pbr;
      }

      // Smoothly adjust camera target Y when switching developmental archetype
      if (lastTargetId !== eng.targetId && meshData.bounds) {
        lastTargetId = eng.targetId;
        controls.target.set(0, Math.max(0.55, meshData.bounds.center[1]), 0);
      }

      // Update Skeleton & Ontological Bond overlay geometry
      overlayGroup.visible = skel;
      const boneVerts: number[] = [];
      for (let i = 0; i < eng.nodes.length; i++) {
        const n = eng.nodes[i];
        boneVerts.push(
          n.phenotype.worldStart[0], n.phenotype.worldStart[1], n.phenotype.worldStart[2],
          n.phenotype.worldEnd[0], n.phenotype.worldEnd[1], n.phenotype.worldEnd[2]
        );
      }
      boneGeo.setAttribute('position', new THREE.Float32BufferAttribute(boneVerts, 3));

      const bondVerts: number[] = [];
      for (let i = 0; i < eng.bonds.length; i++) {
        const b = eng.bonds[i];
        bondVerts.push(b.start[0], b.start[1], b.start[2], b.end[0], b.end[1], b.end[2]);
      }
      bondGeo.setAttribute('position', new THREE.Float32BufferAttribute(bondVerts, 3));

      // Sync pickable joint spheres
      while (jointMeshes.length < eng.nodes.length) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const sphere = new THREE.Mesh(sharedJointGeo, mat);
        markerGroup.add(sphere);
        jointMeshes.push(sphere);
      }
      for (let i = 0; i < jointMeshes.length; i++) {
        const m = jointMeshes[i];
        if (i < eng.nodes.length) {
          const n = eng.nodes[i];
          m.visible = true;
          m.position.set(n.phenotype.worldCenter[0], n.phenotype.worldCenter[1], n.phenotype.worldCenter[2]);
          m.userData.nodeId = n.id;
          const dimMap = DIMENSIONS as Record<string, typeof DIMENSIONS.D1>;
          const dim = dimMap[n.dimensionId] || DIMENSIONS.D1;
          const isSel = n.id === selId;
          const isCsg = n.phenotype.csgOp === 'smoothSubtract';
          (m.material as THREE.MeshBasicMaterial).color.set(
            n.damaged ? '#f87171' : isSel ? '#ffffff' : isCsg ? '#fbbf24' : dim.colorHex
          );
          const s = isSel ? 1.55 : isCsg ? 1.2 : 0.9;
          m.scale.set(s, s, s);
        } else {
          m.visible = false;
        }
      }

      // Position selection halo ring at active node
      const selNode = eng.getSelectedNode();
      if (selNode && skel) {
        selectionRing.visible = true;
        selectionRing.position.set(
          selNode.phenotype.worldCenter[0],
          selNode.phenotype.worldCenter[1],
          selNode.phenotype.worldCenter[2]
        );
      } else {
        selectionRing.visible = false;
      }

      propsRef.current.onMeshStats({
        vertexCount: meshData.vertexCount,
        triangleCount: meshData.triangleCount,
        volumeEstimate: meshData.volumeEstimate,
        extractMs: meshData.extractMs,
        lod: meshData.lod,
        uniqueColorBuckets: meshData.colorStats.uniqueBuckets,
      });
    };

    // Click picking for both 3D surface and skeleton joint markers
    const onPointerDown = (e: PointerEvent) => {
      downPos.x = e.clientX;
      downPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const eng = propsRef.current.engine;
      if (propsRef.current.showSkeleton) {
        const visibleJoints = jointMeshes.filter((m) => m.visible);
        const hits = raycaster.intersectObjects(visibleJoints, false);
        if (hits.length > 0 && hits[0].object.userData.nodeId) {
          propsRef.current.onSelectNode(hits[0].object.userData.nodeId);
          return;
        }
      }

      // Fallback: pick nearest MorphNode to 3D raycast intersection point on the SDF mesh
      const meshHits = raycaster.intersectObject(morphMesh, false);
      if (meshHits.length > 0) {
        const pt = meshHits[0].point;
        let bestId = eng.nodes[0]?.id;
        let bestD = Infinity;
        for (let i = 0; i < eng.nodes.length; i++) {
          const n = eng.nodes[i];
          const c = n.phenotype.worldCenter;
          const d = Math.hypot(pt.x - c[0], pt.y - c[1], pt.z - c[2]);
          if (d < bestD) {
            bestD = d;
            bestId = n.id;
          }
        }
        if (bestId) {
          propsRef.current.onSelectNode(bestId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL context loss guard
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      lastBuildSignature = '';
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for clean container resizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(240, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    ro.observe(container);

    // Software-WebGL-safe frame pacing via WebGL2 fenceSync
    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    const afterDraw = (nextFn: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(nextFn);
        return;
      }
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          if (!sync || gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(nextFn, 80);
          } else {
            timerId = window.setTimeout(poll, 16);
          }
        };
        poll();
      } else {
        timerId = window.setTimeout(nextFn, 80);
      }
    };

    let lastFrameTime = performance.now();

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      const cur = propsRef.current;
      if (cur.isPlaying) {
        cur.engine.step(dt);
        if (now - lastSyncTime > 160) {
          lastSyncTime = now;
          cur.onTickSync();
        }
      }

      const sig = `${cur.engine.geometryVersion}|${cur.lod}|${cur.colorMode}|${cur.visualStyle}|${cur.selectedNodeId}|${cur.showSkeleton}|${cur.revision}`;
      if (sig !== lastBuildSignature) {
        lastBuildSignature = sig;
        rebuildMorphSurface();
      }

      if (selectionRing.visible) {
        selectionRing.quaternion.copy(camera.quaternion);
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(animate);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      propsRef.current.onCanvasReady?.(null);

      controls.dispose();
      morphGeo.dispose();
      boneGeo.dispose();
      bondGeo.dispose();
      floorGeo.dispose();
      sharedJointGeo.dispose();
      ringGeo.dispose();
      floorTex.dispose();
      bumpTex.dispose();
      toonTex.dispose();
      envTarget.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      boneMat.dispose();
      bondMat.dispose();
      floorMat.dispose();
      ringMat.dispose();
      jointMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c0f17]">
      <div ref={mountRef} className="absolute inset-0" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0c0f17] text-xs font-mono text-slate-300">
          WebGL context paused — restoring 3D surface…
        </div>
      )}
    </div>
  );
};
