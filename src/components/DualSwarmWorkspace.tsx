import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Brush,
  Copy,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  DIMENSION_COLORS,
  DIMENSION_NAMES,
  GenotypicSwarmRuntime,
} from '../engine/dualSwarmCore.js';
import { KLEIN_EIGHT_HOUSES } from '../engine/kleinPrimitives.js';
import { playToneProjection } from '../engine/multimodalProjections.js';
import { HelpTip } from './HelpTip';

interface DualSwarmWorkspaceProps {
  onSelectBits?: (bits: number) => void;
}

const SKETCH_SWATCHES = ['#f59e0b', '#38bdf8', '#34d399', '#f472b6', '#e2e8f0'];

export const DualSwarmWorkspace: React.FC<DualSwarmWorkspaceProps> = ({ onSelectBits }) => {
  // Isomorphic fallback runtime if the Express backend is unavailable (e.g. static preview)
  const localRuntimeRef = useRef<any>(null);
  if (!localRuntimeRef.current) {
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    rt.stepGenotypeTick({ steps: 4 });
    localRuntimeRef.current = rt;
  }

  const [snapshot, setSnapshot] = useState<any>(() => localRuntimeRef.current.getSnapshot());
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [interactionMode, setInteractionMode] = useState<'inspect' | 'sculpt'>('inspect');
  const [transformMode, setTransformMode] = useState<'house' | 'composite'>('house');
  const [targetHouse, setTargetHouse] = useState<string>('abysmal');
  const [statusNote, setStatusNote] = useState<string>(
    'Active germ constructing form from reusable structural rules.'
  );
  const [showSketchPad, setShowSketchPad] = useState<boolean>(false);
  const [sketchColor, setSketchColor] = useState<string>(SKETCH_SWATCHES[0]);
  const [webglLost, setWebglLost] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stage3DRef = useRef<HTMLDivElement | null>(null);
  const mesh2DCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const meshNodesRef = useRef<Array<{ id: string; x: number; y: number; r: number }>>([]);
  const snapshotRef = useRef<any>(snapshot);
  snapshotRef.current = snapshot;
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const interactionModeRef = useRef<'inspect' | 'sculpt'>(interactionMode);
  interactionModeRef.current = interactionMode;

  // Unified Backend-First API Helper (gracefully falls back to isomorphic local runtime)
  const callBackend = useCallback(async (endpoint: string, payload?: Record<string, any>) => {
    try {
      const res = await fetch(`/api/genotype/${endpoint}`, {
        method: payload ? 'POST' : 'GET',
        headers: payload ? { 'Content-Type': 'application/json' } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
      });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const data = await res.json();
      if (data?.ok && data.snapshot) {
        setBackendConnected(true);
        setSnapshot(data.snapshot);
        return data;
      }
      throw new Error(data?.error || 'BACKEND_ERROR');
    } catch {
      setBackendConnected(false);
      const rt = localRuntimeRef.current!;
      let out: any = null;
      if (endpoint === 'state') out = { snapshot: rt.getSnapshot() };
      else if (endpoint === 'tick') out = { snapshot: rt.stepGenotypeTick(payload || { steps: 1 }) };
      else if (endpoint === 'acquire' && payload) {
        const rgba = new Uint8ClampedArray(payload.rgba);
        out = rt.acquireFieldAndCompileRule({ ...payload, rgba });
      } else if (endpoint === 'construct') out = { snapshot: rt.constructFromActiveRules(payload || {}) };
      else if (endpoint === 'refine') out = rt.refineFormCooperatively(payload || { steps: 6 });
      else if (endpoint === 'reproduce') out = rt.reproduceActiveForm(payload || {});
      else if (endpoint === 'transform') out = rt.transformActiveRules(payload || {});
      else if (endpoint === 'interact' && payload) out = { snapshot: rt.interactEntity(payload) };
      else if (endpoint === 'reset') out = { snapshot: rt.reset(payload || {}) };
      if (out?.snapshot) setSnapshot(out.snapshot);
      return out;
    }
  }, []);

  // Initial sync with live backend genotypic swarm
  useEffect(() => {
    callBackend('state');
  }, [callBackend]);

  // Continuous closed-loop Backend <-> Frontend ticking while playing
  useEffect(() => {
    if (!isPlaying) return;
    let active = true;
    const timer = window.setInterval(async () => {
      if (!active) return;
      await callBackend('tick', { steps: 1 });
    }, 650);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isPlaying, callBackend]);

  // Ensure a valid selected entity exists
  const selectedEntity = useMemo(() => {
    const list = snapshot?.automata || [];
    if (selectedId) {
      const found = list.find((a: any) => a.id === selectedId);
      if (found) return found;
    }
    return snapshot?.cells?.[0] || list[0] || null;
  }, [snapshot, selectedId]);

  useEffect(() => {
    if (selectedEntity && onSelectBits) {
      onSelectBits(selectedEntity.bits);
    }
  }, [selectedEntity?.id, selectedEntity?.bits, onSelectBits]);

  // --- ACTION HANDLERS ---
  const handleStep = async () => {
    const res = await callBackend('tick', { steps: 1 });
    if (res?.snapshot) {
      setStatusNote(`Tick ${res.snapshot.tick}: ${res.snapshot.cells.length} coupled cells, ${res.snapshot.packets.length} packets exchanged.`);
    }
  };

  const handleConstruct = async () => {
    const res = await callBackend('construct', { initialSteps: 1 });
    if (res?.snapshot) {
      setIsPlaying(true);
      setStatusNote(`Constructing from minimal germ using active structural rule(s).`);
    }
  };

  const handleRefine = async () => {
    const res = await callBackend('refine', { steps: 6 });
    if (res) {
      setStatusNote(
        `Refined active rules over 6 ticks: coverage error ${res.beforeError} → ${res.afterError}.`
      );
    }
  };

  const handleReproduce = async () => {
    const res = await callBackend('reproduce', { offset: [1.55, 0, 0] });
    if (res?.ok) {
      setStatusNote(
        `Reproduced ${res.reproducedCount} cells via Identity ATO (${res.atoBits}, SAIDO line changes: ${res.lineChanges}).`
      );
    }
  };

  const handleTransform = async () => {
    const res = await callBackend('transform', {
      mode: transformMode,
      sourceHouse: 'creative',
      targetHouse,
    });
    if (res?.ok) {
      setStatusNote(
        `Transformed ${res.transformedCount} automata with Klein ATO ${res.atoBits} (${res.hammingShift} moving lines).`
      );
    }
  };

  const handleReset = async () => {
    await callBackend('reset', { seedBits: 0b101110 });
    setSelectedId(null);
    setStatusNote('Reset to minimal 1-cell germ and 5D perspective automata.');
  };

  const handleFlipBit = async (bitIndex: number) => {
    if (!selectedEntity) return;
    await callBackend('interact', {
      entityId: selectedEntity.id,
      action: 'flip-bit',
      bitIndex,
    });
    setStatusNote(`Flipped bit b${bitIndex} on ${selectedEntity.id} and propagated local Klein ATO.`);
  };

  const handleSculptCell = useCallback(
    async (entityId: string, deltaPos: [number, number, number]) => {
      await callBackend('interact', {
        entityId,
        action: 'sculpt',
        deltaPos,
      });
      setStatusNote(`Phenotypic sculpt feedback sent from ${entityId} into backend structural rule.`);
    },
    [callBackend]
  );

  const handleDrillFrame = async (dimension: string, quality: string) => {
    if (!selectedEntity) return;
    await callBackend('interact', {
      entityId: selectedEntity.id,
      action: 'drill-frame',
      frameStep: { dimension, quality },
    });
  };

  const handleResetFrame = async () => {
    if (!selectedEntity) return;
    await callBackend('interact', {
      entityId: selectedEntity.id,
      action: 'reset-frame',
    });
  };

  // --- VISUAL FIELD ACQUISITION (Image Upload OR Sketch Pad -> RGB+XY Clustering) ---
  const acquireFromCanvas = async (canvas: HTMLCanvasElement, label: string) => {
    const sampleW = 36;
    const sampleH = 36;
    const off = document.createElement('canvas');
    off.width = sampleW;
    off.height = sampleH;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(canvas, 0, 0, sampleW, sampleH);
    const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
    const res = await callBackend('acquire', {
      width: sampleW,
      height: sampleH,
      rgba: Array.from(imgData.data),
      clusters: 8,
      label,
    });
    if (res?.fieldMetrics) {
      setIsPlaying(true);
      setStatusNote(
        `Acquired "${label}" (${res.fieldMetrics.clusters} clusters, loss ${res.fieldMetrics.beforeLoss} → ${res.fieldMetrics.afterLoss}) into reusable rule ${res.ruleId}.`
      );
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 96, 96);
        await acquireFromCanvas(c, file.name.replace(/\.[^.]+$/, ''));
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  // Sketch pad initialization & drawing
  useEffect(() => {
    if (!showSketchPad || !sketchCanvasRef.current) return;
    const ctx = sketchCanvasRef.current.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, sketchCanvasRef.current.width, sketchCanvasRef.current.height);
  }, [showSketchPad]);

  const drawSketchDot = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    ctx.fillStyle = sketchColor;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  };

  // -------------------------------------------------------------------------
  // THREE.JS PHENOTYPIC COLLECTIVE SWARM GENERATIVE RENDERER
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = stage3DRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07090E');
    scene.fog = new THREE.FogExp2('#07090E', 0.09);

    const camera = new THREE.PerspectiveCamera(44, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), 0.1, 60);
    const orbit = { theta: 0.42, phi: 1.18, radius: 5.4, dragging: false, lastX: 0, lastY: 0, moved: false };
    const updateCamera = () => {
      camera.position.set(
        orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta),
        orbit.radius * Math.cos(orbit.phi),
        orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta)
      );
      camera.lookAt(0, 0, 0);
    };
    updateCamera();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Three-point studio lighting + subtle ground reference grid
    const keyLight = new THREE.DirectionalLight('#fff4e0', 1.8);
    keyLight.position.set(4.5, 6.5, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight('#94b8e8', '#151c2c', 0.75);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 1.15);
    rimLight.position.set(-5.0, 2.8, -4.5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(10, 20, '#1e293b', '#111827');
    grid.position.y = -1.65;
    scene.add(grid);

    // Dynamic phenotypic swarm groups
    const cellGroup = new THREE.Group();
    const linkGroup = new THREE.Group();
    const packetGroup = new THREE.Group();
    scene.add(linkGroup, cellGroup, packetGroup);

    const sphereGeo = new THREE.IcosahedronGeometry(1, 3);
    const torusGeo = new THREE.TorusGeometry(0.78, 0.28, 16, 36);
    const capsuleGeo = new THREE.CapsuleGeometry(0.62, 0.85, 8, 20);
    const packetGeo = new THREE.SphereGeometry(0.06, 10, 10);

    const meshById = new Map<string, THREE.Mesh>();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      orbit.dragging = true;
      orbit.moved = false;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!orbit.dragging) return;
      const dx = e.clientX - orbit.lastX;
      const dy = e.clientY - orbit.lastY;
      if (Math.hypot(dx, dy) > 3) orbit.moved = true;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.theta -= dx * 0.007;
      orbit.phi = Math.max(0.28, Math.min(Math.PI - 0.28, orbit.phi - dy * 0.007));
      updateCamera();
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = !orbit.moved;
      orbit.dragging = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([...meshById.values()], false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.entityId;
        if (hitId) {
          setSelectedId(hitId);
          if (interactionModeRef.current === 'sculpt') {
            // Direct phenotypic sculpt pulse pushes the clicked cell slightly outward along surface normal
            const n = hits[0].face?.normal || new THREE.Vector3(0, 1, 0);
            handleSculptCell(hitId, [
              Number((n.x * 0.24).toFixed(3)),
              Number((n.y * 0.24).toFixed(3)),
              Number((n.z * 0.24).toFixed(3)),
            ]);
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbit.radius = Math.max(2.4, Math.min(11, orbit.radius + e.deltaY * 0.004));
      updateCamera();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const snap = snapshotRef.current;
      const cells = snap?.cells || [];
      const activeIds = new Set<string>();

      // Synchronize phenotypic 3D cells 1-to-1 with genotypic automata
      for (const cell of cells) {
        activeIds.add(cell.id);
        let mesh = meshById.get(cell.id);
        const geo =
          cell.phenotype.primitive === 'torus'
            ? torusGeo
            : cell.phenotype.primitive === 'capsule'
              ? capsuleGeo
              : sphereGeo;

        if (!mesh) {
          const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(cell.phenotype.hexColor || '#38bdf8'),
            roughness: 0.34,
            metalness: 0.14,
            clearcoat: 0.35,
            clearcoatRoughness: 0.25,
          });
          mesh = new THREE.Mesh(geo, mat);
          mesh.userData = { entityId: cell.id };
          mesh.position.set(cell.phenotype.position[0], cell.phenotype.position[1], cell.phenotype.position[2]);
          cellGroup.add(mesh);
          meshById.set(cell.id, mesh);
        }

        // Smooth interpolation toward live backend phenotypic coordinates & GP RGB color
        const targetPos = new THREE.Vector3(
          cell.phenotype.position[0],
          cell.phenotype.position[1],
          cell.phenotype.position[2]
        );
        mesh.position.lerp(targetPos, 0.14);

        const breathe = 1 + Math.sin(elapsed * 2.2 + cell.bits * 0.35) * 0.035;
        const rad = Math.max(0.1, cell.phenotype.radius * breathe);
        mesh.scale.lerp(new THREE.Vector3(rad, rad, rad), 0.18);
        mesh.rotation.y = elapsed * 0.35 + cell.depth * 0.5;
        mesh.rotation.x = Math.sin(elapsed * 0.4 + cell.bits) * 0.2;

        const mat = mesh.material as THREE.MeshPhysicalMaterial;
        mat.color.lerp(new THREE.Color(cell.phenotype.hexColor || '#38bdf8'), 0.14);
        const isSel = selectedIdRef.current === cell.id;
        mat.emissive.set(isSel ? '#f59e0b' : cell.dimensionColor || '#000000');
        mat.emissiveIntensity = isSel ? 0.42 : 0.08;
      }

      // Remove pruned cells
      for (const [id, mesh] of [...meshById.entries()]) {
        if (!activeIds.has(id)) {
          cellGroup.remove(mesh);
          (mesh.material as THREE.Material).dispose();
          meshById.delete(id);
        }
      }

      // Rebuild Promise filament links & live packet spheres between phenotypic cells
      while (linkGroup.children.length > 0) {
        const ch = linkGroup.children.pop() as THREE.Line;
        ch.geometry.dispose();
        (ch.material as THREE.Material).dispose();
      }
      while (packetGroup.children.length > 0) {
        const ch = packetGroup.children.pop() as THREE.Mesh;
        (ch.material as THREE.Material).dispose();
      }

      for (const rel of snap?.relations || []) {
        const mA = meshById.get(rel.source);
        const mB = meshById.get(rel.target);
        if (!mA || !mB) continue;
        const pts = [mA.position.clone(), mB.position.clone()];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({
          color: rel.body === 'field-contact' ? '#34d399' : '#64748b',
          transparent: true,
          opacity: 0.55,
        });
        linkGroup.add(new THREE.Line(lineGeo, lineMat));

        // Animated StatePacket pulse traveling along active Promise bond
        const t = (elapsed * 0.65 + (rel.crossings % 7) * 0.14) % 1;
        const pMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
        const pMesh = new THREE.Mesh(packetGeo, pMat);
        pMesh.position.lerpVectors(mA.position, mB.position, t);
        packetGroup.add(pMesh);
      }

      // Gentle ambient orbit when not dragging
      if (!orbit.dragging) {
        orbit.theta += 0.0018;
        updateCamera();
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      sphereGeo.dispose();
      torusGeo.dispose();
      capsuleGeo.dispose();
      packetGeo.dispose();
      renderer.dispose();
    };
  }, [handleSculptCell]);

  // -------------------------------------------------------------------------
  // 2D GENOTYPIC AUTOMATA MESH RENDERER (Adapted from Codex3 function-view.js)
  // -------------------------------------------------------------------------
  useEffect(() => {
    const canvas = mesh2DCanvasRef.current;
    if (!canvas || !snapshot) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, canvas.clientWidth);
    const h = Math.max(180, canvas.clientHeight);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const innerR = Math.min(w, h) * 0.24;
    const outerR = Math.min(w, h) * 0.4;

    const nodes: Array<{ id: string; x: number; y: number; r: number; label: string; color: string; bits: string }> = [];
    const perspIds = ['PERSP-D1', 'PERSP-D2', 'PERSP-D3', 'PERSP-D4'];
    perspIds.forEach((pid, idx) => {
      const a = snapshot.automata.find((x: any) => x.id === pid);
      if (!a) return;
      const ang = -Math.PI / 2 + idx * (Math.PI / 2);
      nodes.push({
        id: a.id,
        x: cx + Math.cos(ang) * innerR,
        y: cy + Math.sin(ang) * innerR,
        r: 15,
        label: a.label,
        color: a.dimensionColor,
        bits: a.bitString,
      });
    });

    const spaceNode = snapshot.automata.find((x: any) => x.id === 'PERSP-D5');
    if (spaceNode) {
      nodes.push({
        id: spaceNode.id,
        x: cx,
        y: cy,
        r: 18,
        label: 'Space',
        color: spaceNode.dimensionColor,
        bits: spaceNode.bitString,
      });
    }

    const cells = snapshot.cells || [];
    cells.forEach((cell: any, i: number) => {
      const ang = (i / Math.max(1, cells.length)) * Math.PI * 2 - Math.PI / 2 + 0.25;
      nodes.push({
        id: cell.id,
        x: cx + Math.cos(ang) * outerR,
        y: cy + Math.sin(ang) * outerR,
        r: cell.depth === 0 ? 10 : 7,
        label: cell.hexagram.unicode,
        color: cell.phenotype.hexColor || cell.dimensionColor,
        bits: cell.bitString,
      });
    });

    meshNodesRef.current = nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, r: n.r }));
    const byId = new Map(nodes.map((n) => [n.id, n]));

    // Draw structural cross between the 4 contributing perspectives through Space
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const nA = byId.get(perspIds[i]);
      const nB = byId.get(perspIds[(i + 1) % 4]);
      if (nA && nB) {
        ctx.beginPath();
        ctx.moveTo(nA.x, nA.y);
        ctx.lineTo(nB.x, nB.y);
        ctx.stroke();
      }
    }

    // Draw Promise +b/-b -> R relations
    for (const rel of snapshot.relations || []) {
      const nA = byId.get(rel.source);
      const nB = byId.get(rel.target);
      if (!nA || !nB) continue;
      ctx.strokeStyle = rel.crossings > 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = Math.min(2.5, 0.9 + rel.weight * 1.4);
      ctx.beginPath();
      ctx.moveTo(nA.x, nA.y);
      ctx.lineTo(nB.x, nB.y);
      ctx.stroke();
    }

    // Draw automata nodes
    for (const n of nodes) {
      const isSel = selectedEntity?.id === n.id;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSel ? '#f8fafc' : '#090D16';
      ctx.lineWidth = isSel ? 2.5 : 2;
      ctx.stroke();

      ctx.fillStyle = isSel ? '#fde68a' : '#cbd5e1';
      ctx.font = n.r >= 14 ? '600 10px ui-sans-serif, system-ui' : '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + n.r + 12);
    }
  }, [snapshot, selectedEntity]);

  const handleMeshClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = mesh2DCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = meshNodesRef.current.find((n) => Math.hypot(x - n.x, y - n.y) <= n.r + 8);
    if (hit) setSelectedId(hit.id);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#07090E] text-slate-200 overflow-hidden">
      {/* Unified Lifecycle Toolbar (Mobile-friendly wrapping + plain-language ? tips) */}
      <div className="shrink-0 border-b border-slate-800/90 bg-[#090C13] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleStep}
            className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Acquire Image</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSketchPad((s) => !s)}
            className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              showSketchPad
                ? 'border-amber-500/70 bg-slate-800 text-amber-300'
                : 'border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Brush className="w-3.5 h-3.5" />
            <span>Draw Field</span>
          </button>

          <HelpTip
            title="Acquire Image & Draw Field"
            body="Upload any photo or sketch a quick doodle — the swarm clusters the colors and positions into a reusable growth rule so the 3D swarm actually tries to build what you showed it!"
            tryThis="Tap Draw Field, scribble two colors, and tap Compile Rule."
          />

          <button
            type="button"
            onClick={handleConstruct}
            className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Construct</span>
          </button>

          <button
            type="button"
            onClick={handleRefine}
            className="px-2.5 py-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Refine</span>
          </button>

          <button
            type="button"
            onClick={handleReproduce}
            className="px-2.5 py-1.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Reproduce</span>
          </button>

          <HelpTip
            title="Construct, Refine & Reproduce"
            body="Construct grows new cells from the active rule. Refine nudges cells together to tighten the shape and reduce error. Reproduce clones a fresh swarm instance using the same learned rule."
          />

          <div className="flex flex-wrap items-center gap-1">
            <select
              value={transformMode}
              onChange={(e) => setTransformMode(e.target.value as 'house' | 'composite')}
              className="rounded border border-slate-700 bg-[#07090E] px-2 py-1.5 text-xs text-slate-200"
            >
              <option value="house">Eight-House ATO</option>
              <option value="composite">Composite ATO</option>
            </select>
            <select
              value={targetHouse}
              onChange={(e) => setTargetHouse(e.target.value)}
              className="rounded border border-slate-700 bg-[#07090E] px-2 py-1.5 text-xs text-slate-200"
            >
              {KLEIN_EIGHT_HOUSES.map((h: any) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleTransform}
              className="px-2.5 py-1.5 rounded border border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Transform</span>
            </button>
            <HelpTip
              title="Eight-House ATO Transform"
              body="Applies a pure bitwise analogy across the entire swarm at once, shifting every unit's 6-bit state into a new harmonic family (House) without breaking their relationships."
            />
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Clean Unboxed Metadata */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-mono text-[11px] tabular-nums text-slate-400">
          <span>{backendConnected ? 'Backend Swarm API' : 'Local Swarm'}</span>
          <span aria-hidden="true">·</span>
          <span>Tick {snapshot.tick}</span>
          <span aria-hidden="true">·</span>
          <span>{snapshot.metrics.cellCount} cells</span>
          <span aria-hidden="true">·</span>
          <span>Err {snapshot.metrics.meanCoverageError}</span>
        </div>
      </div>

      {/* Main Split Stage: Mobile-scrollable vertical stack -> Desktop 12-col split */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-y-auto lg:overflow-hidden lab-scroll">
        {/* LEFT (7 cols): Phenotypic Collective Swarm Generative Canvas */}
        <div className="lg:col-span-7 relative h-[46vh] min-h-[280px] lg:h-full shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/90 bg-[#07090E] overflow-hidden">
          <div ref={stage3DRef} className="w-full h-full touch-none" />

          {webglLost && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#07090E]/90 text-xs text-slate-300">
              WebGL context paused — restoring phenotypic canvas...
            </div>
          )}

          {/* Discreet Semantic Overlay Header */}
          <div className="absolute top-2.5 left-2.5 z-10 pointer-events-auto max-w-[calc(100%-1.25rem)] flex flex-wrap items-center gap-2 bg-black/60 backdrop-blur-sm border border-white/10 rounded px-2.5 py-1.5 text-xs">
            <span className="font-medium text-slate-100 flex items-center gap-1">
              <span>3D Swarm Stage</span>
              <HelpTip
                title="3D Phenotypic Stage"
                body="This is the visible 3D body grown by your swarm. Drag with one finger or mouse to spin the camera. Switch between Select Cell (tap any glowing orb to inspect its bits) and Sculpt Feedback (drag an orb to teach the rule a new shape)."
              />
            </span>
            <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInteractionMode('inspect')}
                className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                  interactionMode === 'inspect' ? 'bg-slate-700 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Select Cell
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('sculpt')}
                className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                  interactionMode === 'sculpt' ? 'bg-slate-700 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sculpt
              </button>
            </div>
          </div>

          {/* Discreet Bottom Feedback Bar */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 pointer-events-none flex items-center justify-between gap-2 bg-black/60 backdrop-blur-sm border border-white/10 rounded px-2.5 py-1.5 text-[11px] text-slate-300">
            <span className="truncate">{statusNote}</span>
            <span className="hidden sm:inline font-mono text-slate-400 shrink-0 tabular-nums">
              Drag orbit · Tap cell to {interactionMode === 'sculpt' ? 'sculpt' : 'inspect'}
            </span>
          </div>

          {/* Inline Draw Field Acquisition Pad */}
          {showSketchPad && (
            <div className="absolute top-14 left-2.5 z-20 w-[min(16rem,calc(100%-1.25rem))] rounded border border-slate-700 bg-[#0B0F17]/95 backdrop-blur-sm p-3 space-y-2.5 shadow-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-100">Draw Visual Field</span>
                <button
                  type="button"
                  onClick={() => setShowSketchPad(false)}
                  className="text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label="Close draw pad"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <canvas
                ref={sketchCanvasRef}
                width={200}
                height={160}
                onPointerDown={(e) => {
                  isDrawingRef.current = true;
                  drawSketchDot(e);
                }}
                onPointerMove={(e) => {
                  if (isDrawingRef.current) drawSketchDot(e);
                }}
                onPointerUp={() => {
                  isDrawingRef.current = false;
                }}
                onPointerLeave={() => {
                  isDrawingRef.current = false;
                }}
                className="w-full h-40 rounded border border-slate-700 cursor-crosshair touch-none"
              />
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  {SKETCH_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSketchColor(hex)}
                      className={`w-5 h-5 rounded-sm border cursor-pointer ${
                        sketchColor === hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (sketchCanvasRef.current) {
                      await acquireFromCanvas(sketchCanvasRef.current, 'Sketched Field');
                      setShowSketchPad(false);
                    }
                  }}
                  className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-medium cursor-pointer"
                >
                  Compile Rule
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (5 cols): Coupled Genotypic Automata Mesh + Unified 5D Entity Inspector */}
        <div className="lg:col-span-5 min-h-0 flex flex-col bg-[#090C13] lg:overflow-hidden">
          {/* Top: Genotypic Backend Automata Mesh */}
          <div className="shrink-0 h-[230px] lg:h-[44%] lg:min-h-[210px] border-b border-slate-800/90 flex flex-col">
            <div className="px-3 sm:px-3.5 py-2 border-b border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-100 flex items-center gap-1">
                <span>Genotypic Automata Mesh</span>
                <HelpTip
                  title="Genotypic Automata Mesh"
                  body="This map shows the hidden brain behind the 3D swarm: the 5 dimension hubs in the center and every individual cell around the ring. Tap any dot to inspect or flip its 6 bits."
                />
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {snapshot.metrics.automatonCount} automata · {snapshot.metrics.totalPromiseCrossings} crossings
              </span>
            </div>
            <div className="flex-1 min-h-0 relative">
              <canvas
                ref={mesh2DCanvasRef}
                onClick={handleMeshClick}
                className="w-full h-full cursor-pointer block"
              />
            </div>
          </div>

          {/* Bottom: Unified Genotype <-> Phenotype Inspector & Recursive Qualitative Frame */}
          <div className="flex-1 min-h-0 lg:overflow-y-auto lab-scroll p-3 sm:p-3.5 space-y-3.5 text-xs">
            {selectedEntity && (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">
                      {selectedEntity.hexagram.unicode} {selectedEntity.label}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5 break-all">
                      {selectedEntity.dimensionName} ({selectedEntity.dimensionId}) · {selectedEntity.addressString}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => playToneProjection(selectedEntity.tone, 0.7)}
                    className="px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{selectedEntity.tone.frequencyHz} Hz</span>
                  </button>
                </div>

                {/* Clickable 6-Bit Hexagram Register -> Flips Backend Automaton & Reshapes 3D Cell */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <span>6-Bit Hexagram Register</span>
                      <HelpTip
                        title="6-Bit Hexagram Register"
                        body="Each unit's DNA is just 6 switches (0 or 1). Tap any switch below to flip it on/off and immediately watch the 3D cell reshape and change color!"
                      />
                    </span>
                    <span className="font-mono text-slate-300">
                      House: {selectedEntity.houseId} · Row {selectedEntity.houseRow}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1 font-mono">
                    {[5, 4, 3, 2, 1, 0].map((bitIdx) => {
                      const val = (selectedEntity.bits >> bitIdx) & 1;
                      return (
                        <button
                          key={bitIdx}
                          type="button"
                          onClick={() => handleFlipBit(bitIdx)}
                          className={`rounded border py-1.5 text-center transition-colors cursor-pointer ${
                            val === 1
                              ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                              : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-[9px] text-slate-500">b{bitIdx}</div>
                          <div className="text-xs font-semibold">{val}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Klein ATO & Coupled Phenotypic Telemetry */}
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums border-t border-slate-800/70 pt-2.5">
                  <div>
                    <div className="text-[10px] text-slate-500">Modified Klein Tool</div>
                    <div className="text-amber-300">{selectedEntity.kleinState?.relation || 'unwitnessed'}</div>
                    <div className="text-[10px] text-slate-400">
                      ATO {selectedEntity.kleinState?.atoBits || 'none'} · Δ{selectedEntity.kleinState?.movingLineCount ?? 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Phenotypic Coupling</div>
                    <div className="text-slate-200 flex items-center gap-1.5">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm border border-slate-600"
                        style={{ backgroundColor: selectedEntity.phenotype.hexColor }}
                      />
                      <span>{selectedEntity.phenotype.hexColor}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Err {selectedEntity.phenotype.coverageError} · Strain {selectedEntity.phenotype.strain}
                    </div>
                  </div>
                </div>

                {/* Active Reusable Structural Rules */}
                <div className="border-t border-slate-800/70 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                    <span>Reusable Structural Rules ({snapshot.rules.length})</span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      Triples {snapshot.tripleSummary.activeCount} active / {snapshot.tripleSummary.completedCount} ended
                    </span>
                  </div>
                  <div className="space-y-1 font-mono text-[10px]">
                    {snapshot.rules.slice(-3).map((r: any) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 text-slate-400">
                        <span className="text-slate-200 truncate">{r.name}</span>
                        <span className="shrink-0 tabular-nums">
                          ATO {r.atoMask} · conf {(r.confidence * 100).toFixed(0)}% · ref {r.refinementCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recursive 5D Qualitative Frame Explorer (Black Book D1..D5) */}
                <div className="border-t border-slate-800/70 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">
                      Recursive 5D Qualitative Frame (Depth {selectedEntity.qualitativeFrame.depth})
                    </span>
                    {selectedEntity.qualitativeFrame.depth > 0 && (
                      <button
                        type="button"
                        onClick={handleResetFrame}
                        className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                      >
                        Reset Path
                      </button>
                    )}
                  </div>
                  {selectedEntity.qualitativeFrame.path.length > 0 && (
                    <div className="font-mono text-[10px] text-slate-400 break-all">
                      {selectedEntity.qualitativeFrame.path.join(' > ')}
                    </div>
                  )}
                  <div className="grid grid-cols-5 gap-1">
                    {DIMENSION_NAMES.map((dimName) => {
                      const view = selectedEntity.qualitativeFrame.views[dimName];
                      const dimId = view.dimensionId;
                      return (
                        <button
                          key={dimName}
                          type="button"
                          onClick={() => handleDrillFrame(dimName, view.activeQuality)}
                          className="rounded border border-slate-800 hover:border-slate-600 bg-[#07090E] p-1.5 text-left cursor-pointer transition-colors"
                          title={`Drill into ${dimName}/${view.activeQuality}`}
                        >
                          <div
                            className="text-[9px] font-medium truncate"
                            style={{ color: DIMENSION_COLORS[dimId as keyof typeof DIMENSION_COLORS] }}
                          >
                            {dimName}
                          </div>
                          <div className="text-[10px] text-slate-200 truncate mt-0.5">
                            {view.activeQuality}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
