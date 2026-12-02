/**
 * Executable Acceptance Test Suite (Section 10 Verification)
 *
 * Runs real deterministic assertions against MorphogenesisEngine, extractSDFSurface,
 * ontologyAddress (DMSA validation & Klein Tool), GP RGB trees, and existing 2D SwarmEngine.
 * Callable both from Node CLI and inside the live browser UI.
 */

import { MorphogenesisEngine } from './morphogenesis.js';
import { evaluateSceneSDF, extractSDFSurface, prepareSDFPrimitives } from './sdfMesher.js';
import { evaluateKleinTool, validateDMSA } from './ontologyAddress.js';
import { SwarmEngine } from './swarmEngine.js';

export function runAcceptanceTestSuite() {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const results = [];

  const runCase = (id, name, fn) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const outcome = fn();
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      results.push({
        id,
        name,
        passed: Boolean(outcome.passed),
        durationMs: Number((t1 - t0).toFixed(2)),
        metrics: outcome.metrics || {},
        detail: outcome.detail || '',
      });
    } catch (err) {
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      results.push({
        id,
        name,
        passed: false,
        durationMs: Number((t1 - t0).toFixed(2)),
        metrics: {},
        detail: `Exception: ${err?.message || String(err)}`,
      });
    }
  };

  // TEST 1: Coherent 3D form develops from primitive rules across all 3 target archetypes + CSG hollow cavity
  runCase('T1', 'Coherent 3D forms develop from primitives (3 targets + CSG cavity)', () => {
    const summaries = {};
    let vesselHollowVerified = false;

    for (const targetId of ['branching-organism', 'articulated-figure', 'sculpted-vessel']) {
      const eng = new MorphogenesisEngine({ targetId, seed: 42064 });
      const initialCount = eng.nodes.length;
      eng.develop(56);
      const mesh = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });
      summaries[targetId] = {
        initialNodes: initialCount,
        developedNodes: eng.nodes.length,
        vertices: mesh.vertexCount,
        triangles: mesh.triangleCount,
        volume: mesh.volumeEstimate,
      };

      if (targetId === 'sculpted-vessel') {
        const prepared = prepareSDFPrimitives(eng.nodes);
        const cavity = eng.nodes.find((n) => n.role === 'csg-interior-cavity');
        const body = eng.nodes.find((n) => n.role === 'vessel-body');
        if (cavity && body) {
          // Interior center of carved cavity must evaluate OUTSIDE solid (SDF > 0)
          const dInsideCavity = evaluateSceneSDF(
            cavity.phenotype.worldCenter[0],
            cavity.phenotype.worldCenter[1],
            cavity.phenotype.worldCenter[2],
            prepared
          );
          // Outer wall of vessel must evaluate INSIDE solid (SDF < 0)
          const dOuterWall = evaluateSceneSDF(
            body.phenotype.worldCenter[0] + body.phenotype.currentRadius * 0.86,
            body.phenotype.worldCenter[1] - 0.08,
            body.phenotype.worldCenter[2],
            prepared
          );
          vesselHollowVerified = dInsideCavity > 0.04 && dOuterWall < 0;
          summaries.vesselCSG = {
            dInsideCavity: Number(dInsideCavity.toFixed(3)),
            dOuterWall: Number(dOuterWall.toFixed(3)),
          };
        }
      }
    }

    const allBuilt = Object.entries(summaries)
      .filter(([k]) => k !== 'vesselCSG')
      .every(([, s]) => s.initialNodes === 1 && s.developedNodes >= 10 && s.triangles >= 180);

    return {
      passed: allBuilt && vesselHollowVerified,
      metrics: summaries,
      detail: vesselHollowVerified
        ? 'All 3 targets grew from 1 seed node to manifold 3D meshes; CSG cavity verified positive interior / negative wall.'
        : 'Form generation or CSG hollow verification failed.',
    };
  });

  // TEST 2: Recursive substructures & context-dependent Klein Tool across Depth 0 -> 3
  runCase('T2', 'Recursive substructures (Depth 0→3) & Klein context coupling', () => {
    const eng = new MorphogenesisEngine({ targetId: 'branching-organism', seed: 42064 });
    eng.develop(60);
    const depths = new Set(eng.nodes.map((n) => n.depth));
    const maxDepth = Math.max(...depths);

    // Verify Klein Tool is strictly context-dependent (unwitnessed when empty, distinct across contexts)
    const unwitnessed = evaluateKleinTool(46, 0, []);
    const ctxA = evaluateKleinTool(46, 0, [{ bits: 11, dimIndex: 1, dir: [0, 1, 0] }]);
    const ctxB = evaluateKleinTool(46, 0, [{ bits: 50, dimIndex: 3, dir: [1, 0, 0] }]);
    const deterministic = evaluateKleinTool(46, 0, [{ bits: 11, dimIndex: 1, dir: [0, 1, 0] }]);

    const passed =
      maxDepth >= 3 &&
      depths.has(0) && depths.has(1) && depths.has(2) && depths.has(3) &&
      unwitnessed.relation === 'unwitnessed' &&
      ctxA.relation === deterministic.relation &&
      ctxA.contextSignature !== ctxB.contextSignature &&
      (ctxA.relation !== ctxB.relation || ctxA.intensity !== ctxB.intensity);

    return {
      passed,
      metrics: {
        nodeCount: eng.nodes.length,
        depthsReached: Array.from(depths).sort(),
        kleinCtxA: `${ctxA.relation}@${ctxA.intensity}`,
        kleinCtxB: `${ctxB.relation}@${ctxB.intensity}`,
      },
      detail: `Depths 0..${maxDepth} active (${eng.nodes.length} nodes); Klein Tool collapsed deterministically per context.`,
    };
  });

  // TEST 3: Genotype -> Phenotype Causality
  runCase('T3', 'Genotype → Phenotype causal change on I Ching line flip', () => {
    const eng = new MorphogenesisEngine({ targetId: 'articulated-figure', seed: 42064 });
    eng.develop(52);
    const torso = eng.nodes.find((n) => n.role === 'torso-chest') || eng.nodes[1];
    const beforeLen = torso.phenotype.currentLength;
    const beforeRad = torso.phenotype.currentRadius;
    const beforeMesh = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });

    // Flip Line 1 (basal radius) and Line 2 (elongation)
    eng.flipNodeLine(torso.id, 0);
    eng.flipNodeLine(torso.id, 1);

    const afterLen = torso.phenotype.currentLength;
    const afterRad = torso.phenotype.currentRadius;
    const afterMesh = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });

    const geomDelta = Math.abs(afterLen - beforeLen) + Math.abs(afterRad - beforeRad);
    const volDelta = Math.abs(afterMesh.volumeEstimate - beforeMesh.volumeEstimate);
    const passed = geomDelta > 0.03 && (volDelta > 0.001 || afterMesh.vertexCount !== beforeMesh.vertexCount);

    return {
      passed,
      metrics: {
        nodeId: torso.id,
        geomDelta: Number(geomDelta.toFixed(4)),
        volumeBefore: beforeMesh.volumeEstimate,
        volumeAfter: afterMesh.volumeEstimate,
      },
      detail: `Flipping lines 1 & 2 on ${torso.role} shifted geometry by Δ=${geomDelta.toFixed(3)} and mesh volume ${beforeMesh.volumeEstimate}→${afterMesh.volumeEstimate}.`,
    };
  });

  // TEST 4: Phenotype -> Genotype Feedback & Autonomous Structural Repair
  runCase('T4', 'Phenotype → Genotype strain feedback & autonomous repair', () => {
    const eng = new MorphogenesisEngine({ targetId: 'branching-organism', seed: 42064 });
    eng.develop(52);
    const damagedNode = eng.applyStructuralDamage();
    const bitsBefore = damagedNode.genotype.bits;
    const feedbackBefore = eng.metrics.phenotypeFeedbackEvents;
    const repairsBefore = eng.metrics.repairsCompleted;

    // Run simulation steps so phenotypic damage/strain feeds back into genotype & completes repair
    eng.develop(64);

    const feedbackDelta = eng.metrics.phenotypeFeedbackEvents - feedbackBefore;
    const repairsDelta = eng.metrics.repairsCompleted - repairsBefore;
    const bitsChanged = damagedNode.genotype.bits !== bitsBefore;
    const repaired = !damagedNode.damaged && damagedNode.repairProgress >= 1.0;

    return {
      passed: feedbackDelta > 0 && bitsChanged && repairsDelta > 0 && repaired,
      metrics: {
        targetNode: damagedNode.id,
        feedbackEvents: feedbackDelta,
        bitsBefore,
        bitsAfter: damagedNode.genotype.bits,
        repairsCompleted: repairsDelta,
      },
      detail: `Damage on ${damagedNode.id} triggered ${feedbackDelta} phenotype→genotype mutation(s) (bits ${bitsBefore}→${damagedNode.genotype.bits}) and completed structural repair.`,
    };
  });

  // TEST 5: Compositional 3-Tree GP RGB & Optional Reference-Guided Evolution
  runCase('T5', 'Compositional 3-tree GP RGB diversity & optional reference evolution', () => {
    const eng = new MorphogenesisEngine({ targetId: 'sculpted-vessel', seed: 42064 });
    eng.develop(52);
    const gpMesh = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });

    // Reference-guided evolution toward deep cobalt sapphire [0.16, 0.34, 0.78]
    const targetRgb = [0.16, 0.34, 0.78];
    const distBefore = Math.hypot(
      gpMesh.colorStats.avgRgb[0] - targetRgb[0],
      gpMesh.colorStats.avgRgb[1] - targetRgb[1],
      gpMesh.colorStats.avgRgb[2] - targetRgb[2]
    );
    eng.evolveReferenceColor(targetRgb, 'Cobalt Sapphire');
    const refMesh = extractSDFSurface(eng.nodes, {
      lod: 'low',
      colorMode: 'reference',
      referenceColor: eng.config.referenceColor,
    });
    const distAfter = Math.hypot(
      refMesh.colorStats.avgRgb[0] - targetRgb[0],
      refMesh.colorStats.avgRgb[1] - targetRgb[1],
      refMesh.colorStats.avgRgb[2] - targetRgb[2]
    );

    const passed =
      gpMesh.colorStats.uniqueBuckets >= 8 &&
      gpMesh.colorStats.avgDistToFixedDim > 0.14 &&
      distAfter < distBefore;

    return {
      passed,
      metrics: {
        gpUniqueColorBuckets: gpMesh.colorStats.uniqueBuckets,
        avgDistFromFixedDims: gpMesh.colorStats.avgDistToFixedDim,
        refDistBefore: Number(distBefore.toFixed(3)),
        refDistAfter: Number(distAfter.toFixed(3)),
      },
      detail: `GP trees produced ${gpMesh.colorStats.uniqueBuckets} surface color buckets (dist ${gpMesh.colorStats.avgDistToFixedDim} from fixed dims); reference guidance reduced error ${distBefore.toFixed(3)}→${distAfter.toFixed(3)}.`,
    };
  });

  // TEST 6: Persistent Canonical Identity & Strict DMSA Boundary Validation
  runCase('T6', 'Persistent canonical identity & strict DMSA range rejection', () => {
    const eng = new MorphogenesisEngine({ targetId: 'articulated-figure', seed: 42064 });
    eng.develop(40);
    const root = eng.nodes[0];
    const idBefore = root.id;
    const lineageBefore = root.genotype.lineageHistory.length;

    eng.flipNodeLine(root.id, 3);
    eng.develop(12);

    const validCheck = validateDMSA(root.canonicalAddress, 'test_valid');
    const invalidCheck = validateDMSA({ degree: 12, minute: 30, second: 67, arc: 10 }, 'test_invalid');

    const passed =
      root.id === idBefore &&
      root.genotype.lineageHistory.length > lineageBefore &&
      validCheck.valid === true &&
      invalidCheck.valid === false &&
      String(invalidCheck.error).includes('DMSA_RANGE_ERROR');

    return {
      passed,
      metrics: {
        persistentId: root.id,
        lineageEntries: root.genotype.lineageHistory.length,
        invalidDmsaRejected: !invalidCheck.valid,
      },
      detail: `Entity ${root.id} retained identity across transition (${root.genotype.lineageHistory.length} lineage records); invalid DMSA second=67 explicitly rejected.`,
    };
  });

  // TEST 7: Deterministic State Snapshot & Reconstruction
  runCase('T7', 'Deterministic snapshot capture & full reconstruction', () => {
    const eng = new MorphogenesisEngine({ targetId: 'sculpted-vessel', seed: 777 });
    eng.develop(48);
    const snap = eng.captureSnapshot('Acceptance Verification Vessel');
    const meshOriginal = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });
    const addressesOriginal = eng.nodes.map((n) => `${n.id}:${n.addressString}`).join(';');

    // Overwrite engine completely with a different target & seed
    eng.reset('branching-organism', 9999);
    eng.develop(20);

    // Reconstruct saved vessel snapshot
    eng.reconstructFromSnapshot(snap);
    const meshRestored = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });
    const addressesRestored = eng.nodes.map((n) => `${n.id}:${n.addressString}`).join(';');

    const passed =
      eng.targetId === 'sculpted-vessel' &&
      addressesOriginal === addressesRestored &&
      meshOriginal.vertexCount === meshRestored.vertexCount &&
      meshOriginal.triangleCount === meshRestored.triangleCount;

    return {
      passed,
      metrics: {
        nodesRestored: eng.nodes.length,
        verticesOriginal: meshOriginal.vertexCount,
        verticesRestored: meshRestored.vertexCount,
      },
      detail: `Reconstructed ${eng.nodes.length} nodes with 100% identical canonical addresses and mesh topology (${meshRestored.vertexCount} verts, ${meshRestored.triangleCount} tris).`,
    };
  });

  // TEST 8: Adaptive Multi-LOD Coherence (Low vs High resolution)
  runCase('T8', 'Adaptive multi-LOD extraction preserves coherent form', () => {
    const eng = new MorphogenesisEngine({ targetId: 'articulated-figure', seed: 42064 });
    eng.develop(52);
    const lowMesh = extractSDFSurface(eng.nodes, { lod: 'low', colorMode: 'gp' });
    const highMesh = extractSDFSurface(eng.nodes, { lod: 'high', colorMode: 'gp' });

    const volRatio = lowMesh.volumeEstimate > 0 ? highMesh.volumeEstimate / lowMesh.volumeEstimate : 0;
    const passed =
      highMesh.vertexCount > lowMesh.vertexCount * 2.2 &&
      highMesh.triangleCount > lowMesh.triangleCount * 2.2 &&
      volRatio > 0.72 && volRatio < 1.38;

    return {
      passed,
      metrics: {
        lowTris: lowMesh.triangleCount,
        highTris: highMesh.triangleCount,
        lowMs: lowMesh.extractMs,
        highMs: highMesh.extractMs,
        volumeRatio: Number(volRatio.toFixed(3)),
      },
      detail: `LOD scaled ${lowMesh.triangleCount}→${highMesh.triangleCount} tris (${lowMesh.extractMs}ms→${highMesh.extractMs}ms) with volume ratio ${volRatio.toFixed(2)}.`,
    };
  });

  // TEST 9: Existing 2D HexaSwarm Continuity (No Regression)
  runCase('T9', 'Existing 2D 5D I Ching SwarmEngine continuity', () => {
    const swarm2d = new SwarmEngine({ seed: 42064, unitsPerDimension: 14 });
    for (let i = 0; i < 20; i++) {
      swarm2d.step(0.016);
    }
    const unit = swarm2d.units[0];
    const bitsBefore = unit.genotype.bits;
    swarm2d.flipUnitLine(unit.id, 2);

    const passed =
      swarm2d.units.length >= 56 &&
      unit.genotype.bits !== bitsBefore &&
      typeof unit.address === 'string' &&
      unit.address.includes('·H') &&
      unit.address.includes('·S(');

    return {
      passed,
      metrics: {
        unitCount2D: swarm2d.units.length,
        emergent2D: swarm2d.metrics.emergentUnitCount,
        coherence: Number(swarm2d.metrics.globalEmergence.toFixed(3)),
      },
      detail: `Existing 2D SwarmEngine active (${swarm2d.units.length} units, ${swarm2d.metrics.emergentUnitCount} emergent D5, hexagram flip verified).`,
    };
  });

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const passedCount = results.filter((r) => r.passed).length;

  return {
    passedCount,
    totalCount: results.length,
    allPassed: passedCount === results.length,
    durationMs: Number((end - start).toFixed(2)),
    executedAt: new Date().toISOString(),
    results,
  };
}
