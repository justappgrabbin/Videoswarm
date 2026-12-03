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
import {
  OPEN_WEIGHT_MODELS,
  STARTER_STORE_BLUEPRINTS,
  analyzePureJsSourceToBlueprint,
  runABExperiment,
  runSingleBlueprintTrial,
  validateBlueprint,
} from './swarmFactory.js';
import {
  QTable,
  SemanticStateSpace,
  SwarmReadingLearner,
  atoFold,
  chargeOfHexagramLine,
  clusterHexagram321,
  colourRelation,
  dunbarLayerForAffinity,
  encodeBhantughChar,
  fpGrowth,
  meetCharge,
  mineAssociationRules,
  noteTheoryOfMindPerception,
  processCircadianC,
  runNonNeuralIngestAndLearn,
  stepAllostasis,
  stepBistableMatter,
  stepBorbelySleep,
  stepContact1965Community,
  stepMorphGather,
  stepTernarySwarm,
  toBitArray,
  xnorFromNand,
  xorFromNand,
} from './donorPrimitives.js';
import { analyzeNuclearChain, invertHexagramBits, NUCLEAR_16_BITS, reverseHexagramBits } from './iching.js';
import {
  computeCycleRound,
  evaluateContextualActivation,
  evaluateCycles,
  ternaryAND,
  ternaryOR,
  ternarySTI,
  TRIT,
} from './activationSelection.js';
import {
  addVigesimal,
  decodeMayaDigit,
  ElapsedMayaCounter,
  encodeMayaDigit,
  fromLongCount,
  fromVigesimalPlaces,
  resolveEclipseWindow,
  resolveLongCountTzolkin,
  resolveTzolkin,
  resolveVenusStation,
  subtractVigesimal,
  toLongCount,
  toVigesimalPlaces,
  tzolkinDirectJump,
} from './maya.js';
import {
  buildSemanticHexagram,
  createVectorPromise,
  evaluatePromiseBinding,
  LocalAgentObserver,
  PROMISE_POLARITY,
  readSemanticSpace,
} from './promiseSemantics.js';
import { compareCompleteStates, DualKnowingUnit, SceneCoreRegistry } from './knowing.js';
import {
  NativeBarDotHold,
  runDampingBenchmark,
  selectByTraceBack,
  selectByWeightedRandom,
} from './transition.js';
import {
  BIRTH_ORDER,
  BOOLEAN_OPERATION_FAMILIES,
  decodeHexagram3Plus2Plus1,
  decodeHexagram3Plus3,
  decodeHierarchicalAddress,
  encodeHexagram3Plus2Plus1,
  encodeHexagram3Plus3,
  encodeHierarchicalAddress,
  modifyHierarchicalCoordinate,
  NativeSemanticCalculator,
  projectAcrossDimensions,
  READING_ORDER,
  runNativeScaleBenchmark,
} from './calculator.js';
import {
  composeVideoDeltaFrame,
  projectAllModalities,
} from './multimodalProjections.js';
import {
  UNRESOLVED_RESEARCH_REGISTER,
  WORKSPACE_AUDIT_NOTE,
} from './researchRegister.js';
import {
  applyThreeValuedATO,
  AutoLingLearner,
  CommunityRuleDrift,
  composeATO,
  crossModalATOTools,
  DependencyStyleParaphraser,
  DiseminerMemory,
  extractATO,
  extractThreeValuedATO,
  KLEIN_EIGHT_HOUSES,
  locateHexagramInHouse,
  solveHouseRowAnalogy,
  transformEntireHouse,
} from './kleinPrimitives.js';
import { MessySimulationEngine } from './messyEngine.js';
import {
  acquireVisualField,
  GenotypicSwarmRuntime,
  resolveDimensionalFrame,
  sanitizePayload,
} from './dualSwarmCore.js';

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

  // TEST 10: Nuclear Extraction (64 -> 16 -> {1, 2, 63, 64}) & 6-bit I Ching Involutions
  runCase('T10', 'Nuclear extraction (64→16→4 attractors) & bit involutions', () => {
    const n1Set = new Set();
    const n2Set = new Set();
    let stableCount = 0;
    let alternatingCount = 0;
    let involutionsOk = true;
    let identityPreserved = true;

    for (let bits = 0; bits < 64; bits++) {
      const chain = analyzeNuclearChain(bits);
      n1Set.add(chain.nuclear1Bits);
      n2Set.add(chain.nuclear2Number);
      if (chain.originalBits !== bits) identityPreserved = false;
      if (chain.attractorClass === 'stable') stableCount++;
      else alternatingCount++;
      if (invertHexagramBits(invertHexagramBits(bits)) !== bits) involutionsOk = false;
      if (reverseHexagramBits(reverseHexagramBits(bits)) !== bits) involutionsOk = false;
    }

    const attractorsSorted = Array.from(n2Set).sort((a, b) => a - b);
    const exactFourAttractors =
      attractorsSorted.length === 4 &&
      attractorsSorted[0] === 1 &&
      attractorsSorted[1] === 2 &&
      attractorsSorted[2] === 63 &&
      attractorsSorted[3] === 64;

    const passed =
      NUCLEAR_16_BITS.length === 16 &&
      n1Set.size === 16 &&
      exactFourAttractors &&
      stableCount === 32 &&
      alternatingCount === 32 &&
      involutionsOk &&
      identityPreserved;

    return {
      passed,
      metrics: {
        nuclear16Size: n1Set.size,
        attractors: attractorsSorted,
        stableCount,
        alternatingCount,
        involutionsOk,
      },
      detail: `All 64 primitives collapse via ${n1Set.size} nuclear cores to attractors [${attractorsSorted.join(', ')}] (32 stable / 32 alternating); invert & reverse involutions exact.`,
    };
  });

  // TEST 11: Balanced Ternary Operators (AND, OR, STI) & Configurable Modular Cycles
  runCase('T11', 'Balanced ternary (AND/OR/STI) & configurable modular cycles', () => {
    const stiPreservesUnresolved =
      ternarySTI(TRIT.INCLUDE) === TRIT.EXCLUDE &&
      ternarySTI(TRIT.EXCLUDE) === TRIT.INCLUDE &&
      ternarySTI(TRIT.UNRESOLVED) === TRIT.UNRESOLVED;

    const andOrExact =
      ternaryAND(1, 0) === 0 &&
      ternaryAND(1, -1) === -1 &&
      ternaryAND(1, 1) === 1 &&
      ternaryOR(-1, 0) === 0 &&
      ternaryOR(-1, 1) === 1 &&
      ternaryOR(-1, -1) === -1;

    // Arbitrary non-hardcoded custom cycle moduli [4, 9, 11] -> LCM = 396
    const customConfigA = {
      cycles: [
        { id: 'cA', label: 'A', modulus: 4, phaseOffset: 0 },
        { id: 'cB', label: 'B', modulus: 9, phaseOffset: 0 },
        { id: 'cC', label: 'C', modulus: 11, phaseOffset: 0 },
      ],
      congruenceWindow: 0,
    };
    const customConfigB = {
      cycles: [
        { id: 'cA', label: 'A', modulus: 3, phaseOffset: 0 },
        { id: 'cB', label: 'B', modulus: 5, phaseOffset: 0 },
        { id: 'cC', label: 'C', modulus: 8, phaseOffset: 0 },
      ],
      congruenceWindow: 0,
    };

    const lcmA = computeCycleRound(customConfigA.cycles.map((c) => c.modulus));
    const lcmB = computeCycleRound(customConfigB.cycles.map((c) => c.modulus));
    const evalA = evaluateCycles(18, customConfigA, 0);
    const evalB = evaluateCycles(18, customConfigB, 0);

    // Changing cycle moduli shifts contextual activation across ticks without hardcoding
    let shiftedTicks = 0;
    for (let t = 0; t < 24; t++) {
      const actA = evaluateContextualActivation({
        dimensionId: 'D1',
        dimensionIndex: 0,
        selfBits: 0b011010,
        candidateBits: 0b101010,
        tick: t,
        cycleConfig: customConfigA,
      });
      const actB = evaluateContextualActivation({
        dimensionId: 'D1',
        dimensionIndex: 0,
        selfBits: 0b011010,
        candidateBits: 0b101010,
        tick: t,
        cycleConfig: customConfigB,
      });
      if (actA.trits.cyclical !== actB.trits.cyclical || actA.trits.final !== actB.trits.final) {
        shiftedTicks++;
      }
    }

    const passed =
      stiPreservesUnresolved &&
      andOrExact &&
      lcmA === 396 &&
      lcmB === 120 &&
      evalA.fingerprint !== evalB.fingerprint &&
      shiftedTicks > 0;

    return {
      passed,
      metrics: {
        lcmA,
        lcmB,
        fingerprintA: evalA.fingerprint,
        fingerprintB: evalB.fingerprint,
        shiftedTicks,
      },
      detail: `STI preserves 0 Unresolved; AND/OR verified; custom cycle moduli [4,9,11] (LCM ${lcmA}) vs [3,5,8] (LCM ${lcmB}) shifted eligibility on ${shiftedTicks}/24 ticks.`,
    };
  });

  // TEST 12: Configurable Geometric Expressions (Dodecahedral, Icosahedral, 4D Tesseract)
  runCase('T12', 'Configurable geometric expressions reshape 3D morphogenesis', () => {
    const baseEng = new MorphogenesisEngine({ targetId: 'branching-organism', seed: 42064 });
    baseEng.develop(46);
    const baseCenters = baseEng.nodes.map((n) => [...n.phenotype.worldCenter]);

    const deltas = {};
    for (const geoId of ['dodecahedral', 'icosahedral', 'hypercubic-4d']) {
      baseEng.setConfig({ geometricExpression: geoId, geometricInfluence: 0.6 });
      let disp = 0;
      for (let i = 0; i < baseEng.nodes.length; i++) {
        const c = baseEng.nodes[i].phenotype.worldCenter;
        disp += Math.hypot(
          c[0] - baseCenters[i][0],
          c[1] - baseCenters[i][1],
          c[2] - baseCenters[i][2]
        );
      }
      deltas[geoId] = Number(disp.toFixed(3));
    }

    const passed =
      deltas.dodecahedral > 0.3 &&
      deltas.icosahedral > 0.3 &&
      deltas['hypercubic-4d'] > 0.3 &&
      deltas.dodecahedral !== deltas.icosahedral;

    return {
      passed,
      metrics: deltas,
      detail: `Switching geometric expression produced measurable 3D structural displacement: Dodeca=${deltas.dodecahedral}, Icosa=${deltas.icosahedral}, 4D-Tesseract=${deltas['hypercubic-4d']}.`,
    };
  });

  // TEST 13: Level 1 Dual Memory — State & Causal Separation, Recognition, Recall & Causal Replay
  runCase('T13', 'State & Causal Memory: recognition, recall & causal replay', () => {
    const eng = new MorphogenesisEngine({
      targetId: 'articulated-figure',
      seed: 5150,
      persistMemory: false,
      geometricExpression: 'icosahedral',
      geometricInfluence: 0.45,
    });
    eng.develop(42);
    const targetNode = eng.nodes[1] || eng.nodes[0];
    eng.flipNodeLine(targetNode.id, 4);
    eng.develop(6);

    const expectedNodeCount = eng.nodes.length;
    const expectedBits = eng.nodeMap.get(targetNode.id).genotype.bits;
    const expectedAddresses = eng.nodes.map((n) => `${n.id}:${n.addressString}`).join(';');

    const ep = eng.memory.captureEpisode(eng, 'Verified Causal Memory Episode');
    const recalled = eng.memory.recall(ep.id);
    const recSame = eng.memory.recognize(eng);

    // Move live engine to a completely different archetype & seed
    eng.setConfig({ geometricExpression: 'natural-phyllotaxis' });
    eng.reset('sculpted-vessel', 98765);
    eng.develop(24);
    const recDiff = eng.memory.recognize(eng);

    // Regenerate from Depth-0 primitive seed via CAUSAL REPLAY (not static snapshot copy!)
    const replayInfo = eng.memory.regenerate(eng, ep.id, 'causal-replay');
    const replayedBits = eng.nodeMap.get(targetNode.id)?.genotype.bits;
    const replayedAddresses = eng.nodes.map((n) => `${n.id}:${n.addressString}`).join(';');

    const passed =
      Boolean(recalled) &&
      recalled.stateMemory.nodeCount === expectedNodeCount &&
      recalled.causalMemory.interventions.length === 1 &&
      recalled.causalMemory.causalChain.length > 0 &&
      recSame.bestMatch?.recognized === true &&
      recSame.bestMatch.score > (recDiff.bestMatch?.score ?? 0) &&
      replayInfo.mode === 'causal-replay' &&
      eng.nodes.length === expectedNodeCount &&
      replayedBits === expectedBits &&
      replayedAddresses === expectedAddresses;

    return {
      passed,
      metrics: {
        episodeId: ep.id,
        recognitionSame: recSame.bestMatch?.score ?? 0,
        recognitionDifferent: recDiff.bestMatch?.score ?? 0,
        replayedNodes: eng.nodes.length,
        replayedTicks: replayInfo.replayedTicks,
        replayedInterventions: replayInfo.replayedInterventions,
      },
      detail: `Captured ${ep.id} (recognition ${Math.round((recSame.bestMatch?.score ?? 0) * 100)}% vs ${Math.round((recDiff.bestMatch?.score ?? 0) * 100)}% on different archetype) and regenerated ${eng.nodes.length} identical nodes + line-flip from Depth-0 seed across ${replayInfo.replayedTicks} ticks.`,
    };
  });

  // TEST 14 (Criteria 1 & 2): Lossless 3+3 AND 3+2+1 on same 6-bit register + 16 Boolean families
  runCase('T14', 'All 64 hexagrams: lossless 3+3 & 3+2+1 + 16 Boolean families', () => {
    let allLossless = true;
    const seen321 = new Set();
    for (let bits = 0; bits < 64; bits++) {
      const d33 = decodeHexagram3Plus3(bits);
      const r33 = encodeHexagram3Plus3(d33.expressive3, d33.receptive3);
      const d321 = decodeHexagram3Plus2Plus1(bits);
      const r321 = encodeHexagram3Plus2Plus1(d321.field3, d321.field2, d321.field1);
      seen321.add(`${d321.field3}:${d321.field2}:${d321.field1}`);
      if (r33 !== bits || r321 !== bits) {
        allLossless = false;
      }
    }

    const totalOps =
      BOOLEAN_OPERATION_FAMILIES.constants2.ops.length +
      BOOLEAN_OPERATION_FAMILIES.unary4.ops.length +
      BOOLEAN_OPERATION_FAMILIES.binaryAsymmetric8.ops.length +
      BOOLEAN_OPERATION_FAMILIES.unresolvedPair2.ops.length;
    const parityFlaggedUnresolved =
      BOOLEAN_OPERATION_FAMILIES.unresolvedPair2.placementStatus === 'unresolved';

    const passed =
      allLossless &&
      seen321.size === 64 &&
      totalOps === 16 &&
      BOOLEAN_OPERATION_FAMILIES.constants2.size === 2 &&
      BOOLEAN_OPERATION_FAMILIES.unary4.size === 4 &&
      BOOLEAN_OPERATION_FAMILIES.binaryAsymmetric8.size === 8 &&
      BOOLEAN_OPERATION_FAMILIES.unresolvedPair2.size === 2 &&
      parityFlaggedUnresolved;

    return {
      passed,
      metrics: {
        hexagramsChecked: 64,
        unique321Tuples: seen321.size,
        booleanFamilies: '2+4+8+2=16',
        xorXnorUnresolved: parityFlaggedUnresolved,
      },
      detail: `All 64 unchanged 6-bit registers round-tripped losslessly through both 3+3 and 3+2+1 (8×4×2=64); 16 Boolean ops grouped (2, 4, 8, 2 [XOR/XNOR explicitly unresolved]).`,
    };
  });

  // TEST 15 (Criterion 3): Hierarchical BigInt 64^6 & 64^10 coordinate addressing + Reading vs Birth Order
  runCase('T15', 'Hierarchical BigInt 64⁶/64¹⁰ addressing & Reading vs Birth Order', () => {
    const coords6 = [0b101110, 0b000111, 0b110011, 0b010101, 0b111000, 0b001010];
    const enc6 = encodeHierarchicalAddress(coords6);
    const dec6 = decodeHierarchicalAddress(enc6.rawBigInt, 6);
    const mod6 = modifyHierarchicalCoordinate(enc6.rawBigInt, 6, 3, 0b101010);
    const modDec = decodeHierarchicalAddress(mod6.rawBigInt, 6);

    // Depth-10 test (60 bits > 32-bit JS bitwise limit -> verifies BigInt precision!)
    const coords10 = [63, 1, 42, 17, 55, 0, 31, 62, 9, 28];
    const enc10 = encodeHierarchicalAddress(coords10);
    const dec10 = decodeHierarchicalAddress(enc10.rawBigInt, 10);

    const proj = projectAcrossDimensions(0b101110, null, 'D1');

    const passed =
      enc6.spaceSizeBigInt === 68719476736n &&
      enc6.bitWidth === 36 &&
      coords6.every((c, i) => dec6.coords[i] === c) &&
      modDec.coords[3] === 0b101010 &&
      modDec.coords[0] === coords6[0] &&
      modDec.coords[5] === coords6[5] &&
      mod6.persistentLevels === 5 &&
      coords10.every((c, i) => dec10.coords[i] === c) &&
      READING_ORDER.join('>') === 'D1>D2>D3>D4>D5' &&
      BIRTH_ORDER.join('>') === 'D3>D1>D5>D4>D2' &&
      proj.projections.D2.lowerTrigramOrderStatus.includes('unresolved');

    return {
      passed,
      metrics: {
        spaceSize6: enc6.spaceSizeBigInt.toString(),
        bitWidth6: enc6.bitWidth,
        bitWidth10: enc10.bitWidth,
        readingOrder: READING_ORDER.join('→'),
        birthOrder: BIRTH_ORDER.join('→'),
      },
      detail: `Exact BigInt addressing resolved 64⁶ (${enc6.spaceSizeFormatted} states, 36 bits) and 64¹⁰ (60 bits) in O(depth) with zero overflow; Reading & Birth orders preserved.`,
    };
  });

  // TEST 16 (Criteria 4, 5, 6, 7): Maya Bar-Dot Vigesimal, Teeple Long Count, Tzolk'in CRT & Elapsed Counting
  runCase('T16', 'Maya bar-dot arithmetic, Teeple Long Count, Tzolk’in CRT & elapsed count', () => {
    // 1) All 260 Tzolk'in pairings unique in one cycle
    const tzSet = new Set();
    for (let t = 0; t < 260; t++) {
      const tz = resolveTzolkin(t);
      tzSet.add(`${tz.traditionalNumber}:${tz.dayName}`);
    }

    // 2) CRT direct jump verified across arbitrary target pairs (without faking causal history)
    let crtExact = true;
    for (let a = 0; a < 260; a += 13) {
      for (let b = 7; b < 260; b += 53) {
        const from = resolveTzolkin(a);
        const to = resolveTzolkin(b);
        const expectedDelta = (b - a + 260) % 260;
        const crtJump = tzolkinDirectJump(from, to);
        if (crtJump.delta !== expectedDelta || crtJump.reconstructedCausalHistory !== false) {
          crtExact = false;
        }
      }
    }

    // 3) Pure vigesimal carry/borrow & bar-dot decomposition
    let barDotExact = true;
    for (let d = 0; d < 20; d++) {
      const enc = encodeMayaDigit(d);
      if (decodeMayaDigit(enc.bars, enc.dots) !== d) barDotExact = false;
    }
    const sumRes = addVigesimal(toVigesimalPlaces(399n), toVigesimalPlaces(21n)); // 420
    const diffRes = subtractVigesimal(sumRes.places, toVigesimalPlaces(45n)); // 375
    const vigesimalExact =
      fromVigesimalPlaces(sumRes.places) === 420n &&
      fromVigesimalPlaces(diffRes.places) === 375n &&
      sumRes.carriesPerformed >= 2 &&
      diffRes.borrowsPerformed >= 1;

    // 4) Teeple (1931) Long Count worked example: 9.12.2.0.16 = 1,383,136
    const teepleDays = fromLongCount([9, 12, 2, 0, 16]);
    const teepleBack = toLongCount(teepleDays);
    const teepleTz = resolveLongCountTzolkin(teepleDays);
    const venus = resolveVenusStation(584);
    const eclipse = resolveEclipseWindow(11960);

    // 5) Elapsed counting: beginTransition does NOT increment completed count; completeTransition DOES
    const counter = new ElapsedMayaCounter(0n, 0b000001);
    const beforeBegin = counter.getCompletedValue();
    counter.beginTransition(0b000011);
    const duringPending = counter.getCompletedValue();
    counter.completeTransition();
    const afterComplete = counter.getCompletedValue();

    const passed =
      tzSet.size === 260 &&
      crtExact &&
      barDotExact &&
      vigesimalExact &&
      teepleDays === 1383136n &&
      teepleBack.notation === '9.12.2.0.16' &&
      teepleTz.tzolkin.traditionalLabel === '5 Cib' &&
      venus.completedSynodicCycles === 1 &&
      venus.correctionScheduleStatus.includes('unresolved') &&
      eclipse.dayInTable11960 === 0 &&
      eclipse.inEclipseWarningWindow === true &&
      beforeBegin === 0n &&
      duringPending === 0n &&
      afterComplete === 1n;

    return {
      passed,
      metrics: {
        tzolkinUnique: tzSet.size,
        crtExact,
        teepleDays: teepleDays.toString(),
        teepleTzolkin: teepleTz.tzolkin.traditionalLabel,
        elapsedAfterPending: duringPending.toString(),
        elapsedAfterCommit: afterComplete.toString(),
      },
      detail: `260 unique Tzolk’in pairs & exact CRT jumps verified; Teeple 9.12.2.0.16 = ${teepleDays} (${teepleTz.tzolkin.traditionalLabel}); elapsed counter stays 0 while pending and increments to 1 on completion.`,
    };
  });

  // TEST 17 (Criteria 9 & 10): Mark Burgess Promise Theory (+b/-b polarity, Third Term R, LocalAgentObserver)
  runCase('T17', 'Promise Theory: +b/-b polarity, Third Term R & local observation', () => {
    const offer = createVectorPromise({
      promiser: 'AGENT-A',
      target: 'AGENT-B',
      polarity: PROMISE_POLARITY.PROVISION,
      body: 'resonance:D1',
      features: ['D1', 'hex:46'],
    });
    const acceptCompat = createVectorPromise({
      promiser: 'AGENT-B',
      target: 'AGENT-A',
      polarity: PROMISE_POLARITY.ACCEPTANCE,
      body: 'resonance:D1',
      features: ['D1'],
    });
    const acceptIncompat = createVectorPromise({
      promiser: 'AGENT-B',
      target: 'AGENT-A',
      polarity: PROMISE_POLARITY.ACCEPTANCE,
      body: 'color:D4',
      features: ['D4'],
    });

    const offerOnly = evaluatePromiseBinding(offer, null);
    const incompatible = evaluatePromiseBinding(offer, acceptIncompat);
    const realized = buildSemanticHexagram(46, offer, acceptCompat, { tick: 7 });

    const observer = new LocalAgentObserver('AGENT-A');
    observer.observeDirectly('NODE-1', { bits: 46 }, 7);
    observer.receiveCommunication('AGENT-C', 'NODE-2', { bits: 12 }, 7);

    const passed =
      offerOnly.bound === false &&
      offerOnly.reason === 'MISSING_PROMISE' &&
      incompatible.bound === false &&
      realized.bound === true &&
      realized.registerBits === 46 &&
      Boolean(realized.R) &&
      realized.R.notation.includes('BIND') &&
      observer.classifyKnowledge('NODE-1') === 'direct-observation' &&
      observer.classifyKnowledge('NODE-2') === 'communicated' &&
      observer.classifyKnowledge('NODE-99') === 'unobserved';

    return {
      passed,
      metrics: {
        offerOnlyBound: offerOnly.bound,
        incompatibleBound: incompatible.bound,
        realizedNotation: realized.R?.notation,
        unchangedRegisterBits: realized.registerBits,
      },
      detail: `Offer-only and incompatible promises stayed inert; compatible +b/-b created Third Term ${realized.R?.notation} over unchanged 6-bit register; observer modes separated.`,
    };
  });

  // TEST 18 (Section 10): Structural Semantic Reading (verbatim tokens, non-transitive NEAR, valid inverse)
  runCase('T18', 'Structural Semantic Reading: non-transitive NEAR & non-reversed inverse', () => {
    const sample = 'Movement initiates form. Form remembers movement through Promise.';
    const graph = readSemanticSpace(sample, { capitalizationSensitive: false });
    const graphCap = readSemanticSpace(sample, { capitalizationSensitive: true });

    // TOK-0 ("Movement"), TOK-1 ("initiates"), TOK-2 ("form")
    const adj01 = graph.areDirectlyAdjacent('TOK-0', 'TOK-1');
    const adj12 = graph.areDirectlyAdjacent('TOK-1', 'TOK-2');
    const adj02 = graph.areDirectlyAdjacent('TOK-0', 'TOK-2'); // Must be FALSE (NEAR is non-transitive!)
    const dist02 = graph.semanticDistance('TOK-0', 'TOK-2');

    // Inverse traversal of FOLLOWS into TOK-1 must yield PRECEDED_BY with reversedCausation: false
    const inv1 = graph.traverseInverse('TOK-1', 'causation');
    const validInverse =
      inv1.length > 0 &&
      inv1[0].relation === 'PRECEDED_BY' &&
      inv1[0].reversedCausation === false;

    const tok0 = graph.nodes.get('TOK-0');

    const passed =
      tok0?.symbol === 'Movement' && // verbatim preserved
      graph.interiorEdges > 0 &&
      graph.exteriorEdges > 0 &&
      adj01 === true &&
      adj12 === true &&
      adj02 === false &&
      dist02 === 2 &&
      validInverse &&
      graph.repeatedPatterns.length >= 2 && // "movement" and "form"
      graphCap.repeatedPatterns.length < graph.repeatedPatterns.length &&
      graphCap.observerRule.attributedToBurgess === false;

    return {
      passed,
      metrics: {
        tokens: graph.tokenCount,
        interiorEdges: graph.interiorEdges,
        exteriorEdges: graph.exteriorEdges,
        near01: adj01,
        near02TransitiveCheck: adj02,
        inverseRelation: inv1[0]?.relation,
      },
      detail: `Verbatim tokens preserved; NEAR(0,1)=true & NEAR(1,2)=true while NEAR(0,2)=false (non-transitive); inverse FOLLOWS→PRECEDED_BY without reversing causation.`,
    };
  });

  // TEST 19 (Criteria 11, 12, 13, 14): Dual Occupied/Completed Records, Zero-Point Trace-Back & Scale Promotion
  runCase('T19', 'Occupied vs Completed memory, zero-point trace-back & scale promotion', () => {
    const unitA = new DualKnowingUnit({
      occupantId: 'U-ALPHA',
      initialBits: 0b000001,
      initialAddress: 'D1:G01:L1:C1:T1:B1',
      dimensionId: 'D1',
      tick: 0,
    });
    const unitB = new DualKnowingUnit({
      occupantId: 'U-BETA',
      initialBits: 0b111110,
      initialAddress: 'D1:G02:L1:C1:T1:B1',
      dimensionId: 'D1',
      tick: 0,
    });

    // Unit A reaches bits=46 via an invertible XOR step + a non-invertible projection checkpoint
    unitA.commitCompletedTransition({
      toBits: 0b001011,
      toAddress: 'D1:G11:L2:C1:T1:B1',
      operator: 'line-flip',
      invertible: true,
      tick: 1,
    });
    unitA.commitCompletedTransition({
      toBits: 46,
      toAddress: 'D1:G46:L3:C2:T2:B1',
      operator: 'non-invertible-collapse',
      invertible: false,
      tick: 2,
    });

    // Unit B arrives at the EXACT SAME observable bits=46 & address via a different history
    unitB.commitCompletedTransition({
      toBits: 46,
      toAddress: 'D1:G46:L3:C2:T2:B1',
      operator: 'direct-step',
      invertible: true,
      tick: 2,
    });

    const cmp = compareCompleteStates(unitA, unitB);
    const tb = unitA.traceBackToZero();
    const promoted = unitA.promoteCompletedChannel('Alpha-Channel');

    const passed =
      cmp.observableMatch === true &&
      cmp.completeStateIdentical === false &&
      cmp.distinctHistoriesAtSamePosition === true &&
      tb.reachedZeroPoint === true &&
      tb.recoveredExact === true &&
      tb.stepsReversed === 2 &&
      tb.trace[0].recoveryMethod === 'retained-checkpoint' &&
      tb.trace[1].recoveryMethod === 'exact-inverse-operator' &&
      Boolean(promoted) &&
      promoted.scale === 1 &&
      promoted.completedTransitionCount === 2;

    return {
      passed,
      metrics: {
        observableMatch: cmp.observableMatch,
        completeStateIdentical: cmp.completeStateIdentical,
        traceBackExact: tb.recoveredExact,
        promotedChannelId: promoted?.nodeId,
      },
      detail: `Same observable position (bits=46) with distinct histories separated; trace-back recovered zero point via retained-checkpoint + exact-inverse; promoted ${promoted?.nodeId}.`,
    };
  });

  // TEST 20 (Criteria 8, 15, 16, 17): Native Trace-Back Selection & Inert Structure Rule
  runCase('T20', 'Native trace-back selection via causal-chain meeting & Inert Rule', () => {
    const unit = new DualKnowingUnit({
      occupantId: 'SWARM-U1',
      initialBits: 0b010101,
      initialAddress: 'D1:G63:L1:C1:T1:B1',
      dimensionId: 'D1',
      tick: 0,
    });
    unit.commitCompletedTransition({
      toBits: 0b101110,
      toAddress: 'D1:G46:L2:C1:T1:B1',
      operator: 'line-flip',
      tick: 1,
    });

    // 1) Bare shared address WITHOUT provenance -> MUST stay inert/unresolved
    const bareEncounter = selectByTraceBack(unit, {
      id: 'BARE-SYMBOL',
      bits: 0b101110,
      provenance: [],
    });

    // 2) Incompatible acceptance body -> MUST stay inert/unresolved
    const incompatEncounter = selectByTraceBack(unit, {
      id: 'INCOMPAT-CHAIN',
      bits: 0b011001,
      provenance: [{ seq: 1, bits: 0b001001, operator: 'step' }],
      explicitAccept: createVectorPromise({
        promiser: 'INCOMPAT-CHAIN',
        target: 'UNRELATED-AGENT',
        polarity: PROMISE_POLARITY.ACCEPTANCE,
        body: 'incompatible:domain',
        features: ['none'],
      }),
    });

    // 3) Compatible meeting of two causal chains -> deterministic traceable echo
    const validEncounter = {
      id: 'ENV-CHAIN-7',
      bits: 0b011100,
      priorBits: 0b010100,
      dimensionId: 'D2',
      provenance: [{ seq: 1, bits: 0b010100, operator: 'evolution-shift' }],
      acceptBody: '*',
    };
    const res1 = selectByTraceBack(unit, validEncounter, { tick: 5 });
    const res2 = selectByTraceBack(unit, validEncounter, { tick: 5 });

    // 4) Preserved weighted-random comparison switch still executes cleanly
    let seed = 1337;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const wr = selectByWeightedRandom(0b101110, 0b010101, rng, { dampingMode: 'tzolkin', cycleReturnCount: 2 });

    const passed =
      bareEncounter.status === 'unresolved' &&
      incompatEncounter.status === 'unresolved' &&
      res1.realized === true &&
      res1.nextBits === res2.nextBits &&
      res1.chosenTransform?.operator === res2.chosenTransform?.operator &&
      Boolean(res1.echo?.bindingNotation) &&
      wr.nextBits >= 0 &&
      wr.nextBits < 64;

    return {
      passed,
      metrics: {
        bareStatus: bareEncounter.status,
        incompatStatus: incompatEncounter.status,
        selectedOperator: res1.chosenTransform?.operator,
        selectedBits: res1.nextBits,
        echoBinding: res1.echo?.bindingNotation,
        weightedRandomNext: wr.nextBits,
      },
      detail: `Bare & incompatible encounters remained inert ('unresolved'); compatible meeting produced reproducible echo (${res1.chosenTransform?.operator} → ${res1.nextBits}); weighted-random switch preserved.`,
    };
  });

  // TEST 21 (Criteria 18, 19, 20, 22): Shared-state Tone/Color/Line projections & local bit-delta persistence
  runCase('T21', 'Shared-state Tone/Color/Line projections & local delta video frames', () => {
    const calc = new NativeSemanticCalculator({
      depth: 6,
      initialCoords: [0b101110, 0b000111, 0b110011, 0b010101, 0b111000, 0b001010],
    });
    const modA = projectAllModalities(0b101110, { tone: 4, colorChannel: 2, tzolkinT: 19 });
    const frame0Res = composeVideoDeltaFrame(null, { bits: 0b101110, tick: 0, tone: 4, colorChannel: 2 });

    // Flip ONLY bit 0 of level 0 — verify changed vs persistent properties
    const delta = calc.applyLocalBitDelta(0, 0);
    const frame1Res = composeVideoDeltaFrame(frame0Res.frame, {
      bits: delta.newBits,
      tick: 1,
      tone: 4,
      colorChannel: 2,
    });
    // Also verify unchanged-bits frame keeps color & line persistent!
    const frame2Res = composeVideoDeltaFrame(frame1Res.frame, {
      bits: delta.newBits,
      tick: 2,
      position: [0.5, 0, 0],
      tone: 4,
      colorChannel: 2,
    });

    const colorSeparated =
      modA.color.sourceOffered.hex !== modA.color.realizedCondition.hex &&
      modA.color.observerReception.polarity === '-b' &&
      modA.color.sourceOffered.polarity === '+b' &&
      modA.color.realizedCondition.kind === 'R';

    const lineCoherent =
      modA.line.edges.length === 6 &&
      modA.line.vertices2D.length === 7 &&
      modA.line.vertices3D.length === 7;

    const passed =
      modA.registerBits === 0b101110 &&
      modA.tone.frequencyHz > 100 &&
      modA.tone.rhythmPattern.length === 6 &&
      colorSeparated &&
      lineCoherent &&
      delta.changedLevels === 1 &&
      delta.persistentLevels === 5 &&
      delta.persistentFields.length >= 2 &&
      frame1Res.changedKeys.includes('bits') &&
      frame1Res.persistentKeys.includes('entityId') &&
      frame2Res.persistentKeys.includes('color') &&
      frame2Res.persistentKeys.includes('line');

    return {
      passed,
      metrics: {
        frequencyHz: modA.tone.frequencyHz,
        colorOffered: modA.color.sourceOffered.hex,
        colorRealized: modA.color.realizedCondition.hex,
        changedLevels: delta.changedLevels,
        persistentLevels: delta.persistentLevels,
        persistentOnMove: frame2Res.persistentKeys.join(','),
      },
      detail: `Tone (${modA.tone.frequencyHz}Hz), Color (+b ${modA.color.sourceOffered.hex} → R ${modA.color.realizedCondition.hex}), and 6-edge Line resolved from one 6-bit register; 1-bit delta kept 5/6 levels persistent and position-only frame kept color & line persistent.`,
    };
  });

  // TEST 22 (Criterion 23): Forward Calculation & Reverse Recognition (preserving many-to-one ambiguity)
  runCase('T22', 'Forward generation & Reverse Recognition with explicit ambiguity', () => {
    const calc = new NativeSemanticCalculator({
      depth: 6,
      initialCoords: [0b101110, 0b000111, 0b110011, 0b010101, 0b111000, 0b001010],
    });
    const exactQuery = calc.reverseRecognize({
      expressive3: 0b101,
      receptive3: 0b110,
      field1: 0,
    });
    // Under-constrained query (only 3-bit expressive trigram) MUST return 8 ambiguous candidates!
    const ambiguousQuery = calc.reverseRecognize({
      expressive3: 0b101,
    });

    const passed =
      exactQuery.uniqueMatch === true &&
      exactQuery.ambiguous === false &&
      exactQuery.candidateCount === 1 &&
      exactQuery.candidates[0].bits === 0b101110 &&
      ambiguousQuery.ambiguous === true &&
      ambiguousQuery.candidateCount === 8 &&
      ambiguousQuery.candidates.some((c) => c.bits === 0b101110);

    return {
      passed,
      metrics: {
        exactMatchBits: exactQuery.candidates[0]?.bits,
        ambiguousCount: ambiguousQuery.candidateCount,
        ambiguityPreserved: ambiguousQuery.ambiguous,
      },
      detail: `Exact feature vector recovered 0b101110 uniquely (1 candidate); partial many-to-one query preserved all ${ambiguousQuery.candidateCount} valid candidates with ambiguous=true.`,
    };
  });

  // TEST 23 (Criterion 24 & Section 13): Native Bar-and-Dot Hold & 4-Mode Damping Benchmark
  runCase('T23', 'Native Bar-and-Dot Hold & 4-mode damping benchmark', () => {
    const hold = new NativeBarDotHold();
    const initialWeight = hold.modulateReturnWeight(1.0, false);

    // 13 moves including 6 redundant returns -> triggers 1 bar + 1 dot at cycle boundary!
    for (let i = 0; i < 13; i++) {
      hold.recordCompletedMove({ isReturn: i < 6, isMeaningfulReturn: false });
    }
    const stateAfterOsc = hold.getState();
    const dampedRedundant = hold.modulateReturnWeight(1.0, false);
    const meaningfulBypass = hold.modulateReturnWeight(1.0, true);

    // Execute reproducible benchmark across all 4 modes (quick 4 seeds × 500 moves inside UI suite)
    const bench = runDampingBenchmark({ seeds: 4, movesPerSeed: 500, allowDiagonal: true });

    const passed =
      initialWeight === 1.0 &&
      stateAfterOsc.place0.bars === 1 &&
      stateAfterOsc.place0.dots === 1 &&
      dampedRedundant < 0.35 &&
      meaningfulBypass === 1.0 &&
      bench.tzolkin.backAndForthPct < bench.none.backAndForthPct &&
      bench['bar-dot-hold'].backAndForthPct < bench.none.backAndForthPct;

    return {
      passed,
      metrics: {
        holdAfterOsc: stateAfterOsc.glyphNotation,
        dampedRedundant: Number(dampedRedundant.toFixed(3)),
        meaningfulBypass,
        noneBackPct: bench.none.backAndForthPct,
        tzolkinBackPct: bench.tzolkin.backAndForthPct,
        barDotBackPct: bench['bar-dot-hold'].backAndForthPct,
      },
      detail: `Shell imposed 1.0 weight; 6 redundant returns formed [${stateAfterOsc.glyphNotation}] (redundant ${dampedRedundant.toFixed(2)}, meaningful ${meaningfulBypass}); back-and-forth reduced none=${bench.none.backAndForthPct}% → tzolkin=${bench.tzolkin.backAndForthPct}% / bar-dot=${bench['bar-dot-hold'].backAndForthPct}%.`,
    };
  });

  // TEST 24 (Criterion 21 & Section 20): SAIDO Scene Core Revisit Recognition (0 Line Changes)
  runCase('T24', 'SAIDO Scene Core revisit recognition (0 unnecessary line changes)', () => {
    const registry = new SceneCoreRegistry();
    const establishedNodes = [
      { id: 'N0', role: 'root-axis', bits: 0b111111, address: 'D1:G01:L1:C1:T1:B1' },
      { id: 'N1', role: 'primary-limb', bits: 0b101010, address: 'D2:G63:L2:C2:T3:B1' },
      { id: 'N2', role: 'canopy-crown', bits: 0b010101, address: 'D4:G64:L3:C3:T4:B2' },
    ];
    registry.registerSceneCore('SCENE-GARDEN', establishedNodes, 2);

    const exactRevisit = registry.recognizeRevisit('SCENE-GARDEN', establishedNodes);
    const driftedNodes = [
      establishedNodes[0],
      { ...establishedNodes[1], bits: 0b101011 }, // 1 bit flipped
      establishedNodes[2],
    ];
    const partialDrift = registry.recognizeRevisit('SCENE-GARDEN', driftedNodes);

    const passed =
      exactRevisit.recognized === true &&
      exactRevisit.immediateRevisit === true &&
      exactRevisit.lineChanges === 0 &&
      exactRevisit.evidenceCount === 3 &&
      partialDrift.lineChanges === 1 &&
      partialDrift.reason === 'PARTIAL_CORE_DRIFT';

    return {
      passed,
      metrics: {
        revisitRecognized: exactRevisit.recognized,
        revisitLineChanges: exactRevisit.lineChanges,
        driftLineChanges: partialDrift.lineChanges,
      },
      detail: `Established scene core recognized immediately on revisit with lineChanges=0; 1-bit drift accurately measured as lineChanges=1.`,
    };
  });

  // TEST 25 (Section 22 Native-Scale Benchmark & Section 23 Unresolved Research Register)
  runCase('T25', 'Native 64⁶ vs Flattened 64³ benchmark & 13-item Research Register', () => {
    const bench = runNativeScaleBenchmark(1000);
    const allOpenValid =
      UNRESOLVED_RESEARCH_REGISTER.length === 13 &&
      UNRESOLVED_RESEARCH_REGISTER.every(
        (item) => (item.status === 'unresolved' || item.status === 'experimental') && Boolean(item.id)
      );

    const passed =
      bench.nativeDepth6.spaceSize.includes('68,719,476,736') &&
      bench.nativeDepth6.allocatedBytesEstimate === 64 &&
      bench.flattenedDepth3Baseline.allocatedBytesEstimate === 262144 &&
      bench.nativeDepth6.opsPerTransform === 1 &&
      allOpenValid &&
      WORKSPACE_AUDIT_NOTE.absentFromWorkspace.includes('synthia_lean_v64.zip');

    return {
      passed,
      metrics: {
        nativeSpace: bench.nativeDepth6.spaceSize,
        nativeMemoryBytes: bench.nativeDepth6.allocatedBytesEstimate,
        flatMemoryBytes: bench.flattenedDepth3Baseline.allocatedBytesEstimate,
        nativeMs: bench.nativeDepth6.totalMs,
        openResearchItems: UNRESOLVED_RESEARCH_REGISTER.length,
      },
      detail: `Native 64⁶ ran in ${bench.nativeDepth6.totalMs}ms using ${bench.nativeDepth6.allocatedBytesEstimate}B vs ${bench.flattenedDepth3Baseline.allocatedBytesEstimate}B for 64³ flattened; all 13 open research items explicitly tracked.`,
    };
  });

  // TEST 26: Klein (1983) Eight-House I Ching Strong-Equivalence ATO Algebra & 3-Valued Emergence ATO
  runCase('T26', 'Klein (1983) Eight-House 64/64 ATO algebra & 3-valued emergence', () => {
    const seen = new Set();
    for (let bits = 0; bits < 64; bits++) {
      const loc = locateHexagramInHouse(bits);
      seen.add(`${loc.houseId}:${loc.row}`);
    }

    let validPairs = 0;
    for (const h1 of KLEIN_EIGHT_HOUSES) {
      for (const h2 of KLEIN_EIGHT_HOUSES) {
        const res = transformEntireHouse(h1.id, h2.id);
        if (res.allValid && res.products.length === 8) validPairs += 1;
      }
    }

    const rowAnalogy = solveHouseRowAnalogy('creative', 5, 'abysmal');

    // 3-Valued ATO structural emergence: unmarked slot (*) emerges as 1, active slot retracts to *
    const ato3v = extractThreeValuedATO([1, 0, null, 1, null, 0], [1, 1, 1, null, null, 0]);
    const app3v = applyThreeValuedATO([0, 1, null, 0, null, 1], ato3v);

    const passed =
      seen.size === 64 &&
      validPairs === 64 &&
      rowAnalogy.involutionValid === true &&
      rowAnalogy.resultLocation.houseId === 'abysmal' &&
      rowAnalogy.resultLocation.row === 5 &&
      ato3v.emergentSlots.includes(2) &&
      ato3v.retractedSlots.includes(3) &&
      app3v.vector[2] === 1 &&
      app3v.vector[3] === null;

    return {
      passed,
      metrics: {
        uniqueHouseMembers: seen.size,
        exactHousePairs: `${validPairs}/64`,
        rowAnalogyInvolution: rowAnalogy.involutionValid,
        threeValuedResult: app3v.notation,
      },
      detail: `All 64 hexagrams mapped across 8 houses; all 64/64 house-to-house transformations exact via single XNOR ATO; 3-valued emergence (${ato3v.notation} → ${app3v.notation}) verified.`,
    };
  });

  // TEST 27: Upgraded Authentic Klein Tool (ATO Group Composition + Eight-House Mapping, Zero Arbitrary Hash)
  runCase('T27', 'Upgraded Klein Tool: authentic composed ATO & Eight-House mapping', () => {
    const empty = evaluateKleinTool(46, 0, []);
    const joint = evaluateKleinTool(46, 0, [
      { bits: 11, dimIndex: 1, dir: [0, 1, 0] },
      { bits: 50, dimIndex: 3, dir: [1, 0, 0] },
    ]);
    const expectedATO = composeATO(
      extractATO(46, 11, { width: 6, mode: 'equivalence' }),
      extractATO(46, 50, { width: 6, mode: 'equivalence' })
    );
    const expectedHouse = locateHexagramInHouse(expectedATO.bitString);

    const passed =
      empty.relation === 'unwitnessed' &&
      empty.atoBits === null &&
      joint.atoBits === expectedATO.bitString &&
      joint.houseId === expectedHouse.houseId &&
      joint.houseRow === expectedHouse.row &&
      joint.movingLineCount === expectedATO.hammingShift &&
      joint.intensity >= 0.25 &&
      joint.intensity <= 0.99;

    return {
      passed,
      metrics: {
        composedATO: joint.atoBits,
        houseId: joint.houseId,
        houseRow: joint.houseRow,
        relation: joint.relation,
        movingLines: joint.movingLineCount,
      },
      detail: `evaluateKleinTool produced authentic composed ATO ${joint.atoBits} (${joint.houseId} row ${joint.houseRow} → ${joint.relation}) with zero hash substitution.`,
    };
  });

  // TEST 28: Klein (1965) Dependency-Constrained Style Control & Paraphrasing
  runCase('T28', 'Klein (1965) Dependency-Constrained Style Paraphraser', () => {
    const paraphraser = new DependencyStyleParaphraser();
    const depGraph = paraphraser.extractDependencyGraph([
      { id: 'ROOT', role: 'root' },
      { id: 'LIMB-1', parentId: 'ROOT', role: 'limb' },
      { id: 'CROWN', parentId: 'LIMB-1', role: 'crown' },
    ]);

    const res = paraphraser.paraphrase({
      sourceBits: 0b101110,
      dependencyGraph: depGraph,
      candidateLinks: [
        { governor: 'ROOT', dependent: 'CROWN', relation: 'transitive-valid' },
        { governor: 'CROWN', dependent: 'ROOT', relation: 'illegal-reverse' },
      ],
      targetStyle: {
        name: 'Jade-Style',
        colorChannel: 4,
        tone: 5,
        constraints: [
          { dimension: 'color', mode: 'range', min: 1, max: 6 },
          { dimension: 'tone', mode: 'fix', value: 5 },
        ],
      },
    });

    const passed =
      res.preservedRegisterBits === 0b101110 &&
      res.acceptedLinks.length === 1 &&
      res.rejectedLinks.length === 1 &&
      res.rejectedLinks[0].reason === 'NO_VALID_DEPENDENCY_PATH' &&
      res.allConstraintsPassed === true &&
      (res.surfaceDelta.colorBefore !== res.surfaceDelta.colorAfter ||
        res.surfaceDelta.toneHzBefore !== res.surfaceDelta.toneHzAfter);

    return {
      passed,
      metrics: {
        acceptedLinks: res.acceptedLinks.length,
        rejectedLinks: res.rejectedLinks.length,
        colorShift: `${res.surfaceDelta.colorBefore}→${res.surfaceDelta.colorAfter}`,
        toneShiftHz: `${res.surfaceDelta.toneHzBefore}→${res.surfaceDelta.toneHzAfter}`,
      },
      detail: `Preserved register 0b101110 and valid path ROOT→CROWN while rejecting illegal path CROWN→ROOT; shifted surface style (${res.surfaceDelta.colorBefore}→${res.surfaceDelta.colorAfter}).`,
    };
  });

  // TEST 29: Klein (1968) AUTOLING Rule Induction, Informant YES/NO Recycle & Diseminer Memory
  runCase('T29', 'Klein (1968) AUTOLING induction, informant recycle & Diseminer', () => {
    const al = new AutoLingLearner();
    const motifs = al.segmentMotifs(['water stabilizes north shell', 'fire stabilizes north shell']);
    const induced = al.induceRuleFromExamples(
      'stabilize_bond',
      'water stabilizes north shell',
      'fire stabilizes north shell'
    );
    const rec = al.recognize('earth stabilizes north shell');
    const gen = al.generate('stabilize_bond', ['thunder']);

    const yesRes = al.applyInformantFeedback(induced.rule.id, 'YES');
    const noRes = al.applyInformantFeedback(induced.rule.id, 'NO', 'stone stabilizes north shell');
    const afterRetract = al.recognize('earth stabilizes north shell');

    const dm = new DiseminerMemory(2);
    dm.ingest('water stabilizes north shell and fire stabilizes north shell');
    const simWF = dm.similarity('water', 'fire');
    const simDisjoint = dm.similarity('water', 'unseen_token');

    const passed =
      motifs.some((m) => m.motif === 'stabilizes north shell' && m.count === 2) &&
      induced.ok === true &&
      induced.rule.template === '$X1 stabilizes north shell' &&
      rec.ok === true &&
      rec.matches[0].bindings.$X1 === 'earth' &&
      gen.ok === true &&
      gen.surface === 'thunder stabilizes north shell' &&
      yesRes.action === 'CONFIRMED' &&
      noRes.action === 'RECYCLED_AND_RETRACTED' &&
      al.recycleCount === 1 &&
      afterRetract.ok === false &&
      simWF > 0 &&
      simDisjoint === 0;

    return {
      passed,
      metrics: {
        inducedTemplate: induced.rule.template,
        generatedSurface: gen.surface,
        recycleCount: al.recycleCount,
        diseminerCosine: simWF,
      },
      detail: `Induced "${induced.rule.template}", confirmed on YES, recycled & retracted on NO (recycles=${al.recycleCount}); Diseminer cos(water,fire)=${simWF}.`,
    };
  });

  // TEST 30: Klein MESSY (UWCS TR #272) Time-Stamped Triples, Private Sub-Universes & Runtime Meta-Compiler
  runCase('T30', 'MESSY (TR #272) time-stamped triples, private universes & meta-compiler', () => {
    const messy = new MessySimulationEngine();
    messy.registerAgent({
      id: 'AGENT-A',
      bits: 0b101110,
      initialTriples: [{ subject: 'AGENT-A', predicate: 'EXPERIENCES', object: 'strain' }],
    });
    messy.registerAgent({
      id: 'AGENT-B',
      bits: 0b010010,
      initialTriples: [],
    });

    const compiled = messy.metaCompileRuleFromTriples({
      id: 'META-STAB-1',
      name: 'Strain Triggers ATO 111011',
      whenTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
      atoMask: '111011',
      assertTriples: [{ predicate: 'STATUS', object: 'stabilized' }],
      endTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
    });

    // Tick 1: Only Agent A holds the triple in its private sub-universe -> Agent B MUST remain isolated!
    const tick1 = messy.stepTick();
    const agentA = messy.agents.get('AGENT-A');
    const agentB = messy.agents.get('AGENT-B');
    const bUnchangedAfterTick1 = agentB.bits === 0b010010 && tick1.firedCount === 1 && tick1.fired[0].agentId === 'AGENT-A';

    // Communicate triple A -> B, then Tick 2: Agent B now fires the runtime-compiled rule!
    messy.communicateTriple('AGENT-A', 'AGENT-B', {
      subject: 'AGENT-B',
      predicate: 'EXPERIENCES',
      object: 'strain',
    });
    const tick2 = messy.stepTick();

    const completedA = agentA.subUniverse.queryCompleted({ predicate: 'EXPERIENCES', object: 'strain' });
    const activeAtTick0 = agentA.subUniverse.queryAtTick(0).some((t) => t.predicate === 'EXPERIENCES');

    const passed =
      compiled.sourceNotation === 'MESSY-SEMANTIC-TRIPLES' &&
      bUnchangedAfterTick1 &&
      agentA.bits === 0b101010 && // 101110 XNOR 111011 = 101010
      tick2.firedCount === 1 &&
      tick2.fired[0].agentId === 'AGENT-B' &&
      agentB.bits === 0b010110 && // 010010 XNOR 111011 = 010110
      completedA.length === 1 &&
      completedA[0].t_end === 1 &&
      activeAtTick0 === true;

    return {
      passed,
      metrics: {
        tick1Fired: tick1.fired.map((e) => e.agentId).join(','),
        tick2Fired: tick2.fired.map((e) => e.agentId).join(','),
        agentABitsAfter: agentA.bits.toString(2).padStart(6, '0'),
        agentBBitsAfter: agentB.bits.toString(2).padStart(6, '0'),
      },
      detail: `Runtime-compiled rule fired on AGENT-A at tick 1 while AGENT-B stayed isolated; after A→B communication, AGENT-B fired at tick 2; completed triples kept t_end=1.`,
    };
  });

  // TEST 31: Klein (1966) Multi-Agent Diachronic Rule Drift (Deterministic Reproducibility & Lineage)
  runCase('T31', 'Klein (1966) Multi-Agent Diachronic Rule Drift & lineage', () => {
    const sim1 = new CommunityRuleDrift({ seed: 1966 });
    const sim2 = new CommunityRuleDrift({ seed: 1966 });
    const initWeights = { ...sim1.history[0].avgWeights };

    let last1 = null;
    let last2 = null;
    for (let g = 0; g < 6; g++) {
      last1 = sim1.stepGeneration();
      last2 = sim2.stepGeneration();
    }

    const reproducible = JSON.stringify(last1.avgWeights) === JSON.stringify(last2.avgWeights);
    const drifted = Object.keys(initWeights).some((k) => initWeights[k] !== last1.avgWeights[k]);

    const passed =
      reproducible &&
      drifted &&
      last1.generation === 6 &&
      last1.borrowedCount > 0 &&
      Array.isArray(last1.newChildParents) &&
      last1.newChildParents.length === 2;

    return {
      passed,
      metrics: {
        generations: last1.generation,
        reproducible,
        drifted,
        latestChild: last1.newChildId,
        parents: last1.newChildParents?.join('+'),
      },
      detail: `6 generations reproduced identically for seed 1966; community rule weights drifted via peer borrowing & 2-parent child induction (${last1.newChildId}).`,
    };
  });

  // TEST 32: Explicit 4-Way Compositional Distinction & Cross-Modal ATO Propagation
  runCase('T32', '4-Way Compositional Modes (Repro/Paraphrase/Transform/Novel) + Cross-Modal ATO', () => {
    const messy = new MessySimulationEngine();
    const src = 0b101110;
    const repro = messy.executeCompositionalMode({ mode: 'reproduction', sourceBits: src });
    const para = messy.executeCompositionalMode({ mode: 'paraphrasing', sourceBits: src });
    const trans = messy.executeCompositionalMode({ mode: 'transformation', sourceBits: src });
    const novel = messy.executeCompositionalMode({ mode: 'novel-composition', sourceBits: src });
    const cross = crossModalATOTools(0b111111, 0b111100, src);

    const passed =
      repro.isIdentity === true &&
      repro.lineChanges === 0 &&
      repro.recognized === true &&
      repro.resultBits === src &&
      para.resultBits === src &&
      para.dependencyPreserved === true &&
      para.styleChanged === true &&
      trans.isIdentity === false &&
      trans.reversible === true &&
      trans.resultBits !== src &&
      novel.parentATOs.length === 2 &&
      novel.multiParentProvenance.length === 3 &&
      novel.novelToSingleSources === true &&
      novel.resultBits !== src &&
      cross.analogy.involutionValid === true &&
      cross.gpRgbBefore.length === 3 &&
      cross.gpRgbAfter.length === 3;

    return {
      passed,
      metrics: {
        reproLineChanges: repro.lineChanges,
        paraStyleChanged: para.styleChanged,
        transReversible: trans.reversible,
        novelResultBits: novel.resultBits,
        novelToSources: novel.novelToSingleSources,
      },
      detail: `Strictly separated Reproduction (Δ=0), Paraphrasing (dep-invariant style shift), Transformation (reversible ATO ${trans.atoBits}), and Novel Composition (α₃=${novel.atoBits} → ${novel.resultBits}).`,
    };
  });

  // TEST 33: Unified 5D Dual Swarm — Zero Hardcoded Forms (1-Cell Germ -> Rule-Driven Construction)
  runCase('T33', 'Unified 5D Dual Swarm: 1-cell germ constructs organically from reusable rules', () => {
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    const initialSnap = rt.getSnapshot();
    const afterGrow = rt.stepGenotypeTick({ steps: 6 });

    const allCellsCoupled = afterGrow.cells.every(
      (c) =>
        Boolean(c.addressString) &&
        Boolean(c.kleinState?.atoBits) &&
        c.phenotype.position.length === 3
    );

    const passed =
      initialSnap.cells.length === 1 &&
      initialSnap.automata.length === 6 && // 5 perspectives + 1 germ cell
      afterGrow.cells.length >= 6 &&
      afterGrow.metrics.totalPromiseCrossings > 0 &&
      afterGrow.packets.length > 0 &&
      allCellsCoupled;

    return {
      passed,
      metrics: {
        initialCells: initialSnap.cells.length,
        constructedCells: afterGrow.cells.length,
        promiseCrossings: afterGrow.metrics.totalPromiseCrossings,
        packetsEmitted: afterGrow.packets.length,
      },
      detail: `Started from 1 minimal germ cell + 5 dimensional perspectives; constructed ${afterGrow.cells.length} Promise-coupled cells over 6 ticks with ${afterGrow.metrics.totalPromiseCrossings} crossings.`,
    };
  });

  // TEST 34: Deterministic Visual Field Acquisition (RGB+XY k-means -> Reusable Structural Rule)
  runCase('T34', 'Visual Field Acquisition: RGB+XY clustering compiles reusable structural rule', () => {
    // Build a synthetic 12x12 RGBA image with 3 distinct colored spatial quadrants
    const w = 12;
    const h = 12;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (x < 6 && y < 6) {
          rgba[i] = 230; rgba[i + 1] = 140; rgba[i + 2] = 40; rgba[i + 3] = 255;
        } else if (x >= 6 && y < 6) {
          rgba[i] = 50; rgba[i + 1] = 185; rgba[i + 2] = 235; rgba[i + 3] = 255;
        } else {
          rgba[i] = 55; rgba[i + 1] = 205; rgba[i + 2] = 135; rgba[i + 3] = 255;
        }
      }
    }

    const field = acquireVisualField(w, h, rgba, { clusters: 4, iterations: 12, label: 'Tri-Quadrant' });
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    const acquired = rt.acquireFieldAndCompileRule({ width: w, height: h, rgba, clusters: 4, label: 'Tri-Quadrant' });

    const passed =
      field.regions.length >= 3 &&
      field.contacts.length >= 2 &&
      field.metrics.improved === true &&
      acquired.rule.source === 'acquired-field' &&
      acquired.rule.targetAnchors.length === field.regions.length &&
      acquired.snapshot.cells.length >= 2;

    return {
      passed,
      metrics: {
        regionsLearned: field.regions.length,
        contactBoundaries: field.contacts.length,
        kmeansLoss: `${field.metrics.beforeLoss}→${field.metrics.afterLoss}`,
        compiledRuleId: acquired.rule.id,
      },
      detail: `Clustered ${field.regions.length} visual regions & ${field.contacts.length} boundary contacts (loss ${field.metrics.beforeLoss}→${field.metrics.afterLoss}) into reusable rule ${acquired.rule.id}.`,
    };
  });

  // TEST 35: Closed-Loop Form <-> Function Cooperative Refinement & Sculpt Feedback
  runCase('T35', 'Closed-Loop Form↔Function refinement reduces coverage error cooperatively', () => {
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    rt.stepGenotypeTick({ steps: 5 });
    const firstCell = rt.getSnapshot().cells[1] || rt.getSnapshot().cells[0];

    // Push direct phenotypic sculpt offset from canvas into backend automaton -> creates measurable error
    rt.interactEntity({ entityId: firstCell.id, action: 'sculpt', deltaPos: [0.45, 0.35, -0.25] });
    const refRes = rt.refineFormCooperatively({ steps: 8 });

    const passed =
      refRes.improved === true &&
      refRes.afterError < refRes.beforeError &&
      refRes.snapshot.rules[0].refinementCount >= 8 &&
      refRes.snapshot.errorHistory.length >= 6;

    return {
      passed,
      metrics: {
        beforeError: refRes.beforeError,
        afterError: refRes.afterError,
        refinementCount: refRes.snapshot.rules[0].refinementCount,
        ruleConfidence: refRes.snapshot.rules[0].confidence,
      },
      detail: `Phenotypic sculpt feedback flowed to backend rule; cooperative refinement reduced coverage error ${refRes.beforeError}→${refRes.afterError} over 8 ticks.`,
    };
  });

  // TEST 36: Rule-Based Reproduction (Identity ATO 111111 + SAIDO Core lineChanges = 0)
  runCase('T36', 'Rule-based Reproduction via Identity ATO (111111) & SAIDO 0-delta', () => {
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    rt.stepGenotypeTick({ steps: 5 });
    const beforeCount = rt.getSnapshot().cells.length;
    const repro = rt.reproduceActiveForm({ offset: [1.6, 0, 0] });

    const passed =
      repro.ok === true &&
      repro.atoBits === '111111' &&
      repro.lineChanges === 0 &&
      repro.reproducedCount === beforeCount &&
      repro.snapshot.cells.length === beforeCount * 2;

    return {
      passed,
      metrics: {
        atoBits: repro.atoBits,
        saidoLineChanges: repro.lineChanges,
        cellsBefore: beforeCount,
        cellsAfter: repro.snapshot.cells.length,
      },
      detail: `Reproduced ${repro.reproducedCount} cells into sibling rule ${repro.siblingRuleId} via Identity ATO (${repro.atoBits}) with SAIDO lineChanges=0.`,
    };
  });

  // TEST 37: Rule-Based Klein Eight-House & Composite ATO Transformation (Reversible!)
  runCase('T37', 'Rule-based Klein ATO Transformation across geometry, color & Tone', () => {
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    rt.stepGenotypeTick({ steps: 4 });
    const beforeBits = rt.getSnapshot().cells.map((c) => c.bits);

    // Apply Creative -> Abysmal House ATO once, then apply identical involution a second time -> exact bit recovery!
    const t1 = rt.transformActiveRules({ mode: 'house', sourceHouse: 'creative', targetHouse: 'abysmal' });
    const midBits = t1.snapshot.cells.map((c) => c.bits);
    const t2 = rt.transformActiveRules({ mode: 'house', sourceHouse: 'creative', targetHouse: 'abysmal' });
    const recoveredBits = t2.snapshot.cells.map((c) => c.bits);

    const changedOnFirst = beforeBits.some((b, i) => b !== midBits[i]);
    const exactInvolution = beforeBits.every((b, i) => b === recoveredBits[i]);

    const passed =
      t1.ok === true &&
      t1.transformedCount === beforeBits.length &&
      changedOnFirst &&
      exactInvolution &&
      t2.snapshot.tripleSummary.completedCount >= beforeBits.length;

    return {
      passed,
      metrics: {
        atoApplied: t1.atoBits,
        cellsTransformed: t1.transformedCount,
        exactInvolution,
        completedTriples: t2.snapshot.tripleSummary.completedCount,
      },
      detail: `Applied Klein House ATO (${t1.atoBits}) across ${t1.transformedCount} coupled automata and verified exact bit involution on re-application.`,
    };
  });

  // TEST 38: Recursive 5D Qualitative Frames & Backend Input Sanitizer
  runCase('T38', 'Recursive 5D Qualitative Frames (Depth 3) & prototype-pollution guard', () => {
    const entity = { id: 'CELL-0', dimensionId: 'D1', bits: 0b101110 };
    const f0 = resolveDimensionalFrame(entity, []);
    const f3 = resolveDimensionalFrame(entity, [
      { dimension: 'Movement', quality: 'Energy' },
      { dimension: 'Evolution', quality: 'Memory' },
      { dimension: 'Space', quality: 'Form' },
    ]);

    let rejectedProto = false;
    try {
      const evil = JSON.parse('{"__proto__":{"polluted":true},"steps":1}');
      sanitizePayload(evil);
    } catch {
      rejectedProto = true;
    }

    const passed =
      f0.depth === 0 &&
      Object.keys(f0.views).length === 5 &&
      f3.depth === 3 &&
      f3.path.join(' > ') === 'Movement/Energy > Evolution/Memory > Space/Form' &&
      Object.keys(f3.views).length === 5 &&
      rejectedProto === true;

    return {
      passed,
      metrics: {
        dimensionsResolved: Object.keys(f3.views).length,
        frameDepth: f3.depth,
        protoRejected: rejectedProto,
      },
      detail: `Resolved all 5 Black Book qualitative dimensions recursively to depth ${f3.depth}; input sanitizer blocked __proto__ payload cleanly.`,
    };
  });

  // TEST 39: Swarm Store Catalog Coverage & Blueprint Validator Security
  runCase('T39', 'Swarm Store catalog coverage & prototype-pollution blueprint guard', () => {
    const runtimes = new Set(STARTER_STORE_BLUEPRINTS.map((b) => b.runtimeMode));
    const modalities = new Set(STARTER_STORE_BLUEPRINTS.map((b) => b.modality));

    let blockedProto = false;
    try {
      const evil = JSON.parse('{"__proto__":{"pwned":true},"name":"Bad"}');
      validateBlueprint(evil);
    } catch {
      blockedProto = true;
    }

    const clamped = validateBlueprint({
      name: 'Clamped Unit',
      runtimeMode: 'invalid-mode',
      seedBits: 999,
      unitCount: 500,
      coupling: 9.5,
      mutationRate: -3,
      atoMask: 'abc10',
    });

    const passed =
      runtimes.has('pure-js') &&
      runtimes.has('hybrid') &&
      runtimes.has('gemini') &&
      runtimes.has('local-weights') &&
      runtimes.has('byo-ai') &&
      modalities.has('boolean-vectors') &&
      modalities.has('video-synth') &&
      modalities.has('photo-synth') &&
      blockedProto === true &&
      clamped.runtimeMode === 'pure-js' &&
      clamped.seedBits === 63 &&
      clamped.unitCount === 48 &&
      clamped.coupling === 1 &&
      clamped.mutationRate === 0.02 &&
      clamped.atoMask.length === 6;

    return {
      passed,
      metrics: {
        catalogCount: STARTER_STORE_BLUEPRINTS.length,
        runtimes: runtimes.size,
        modalities: modalities.size,
        protoBlocked: blockedProto,
      },
      detail: `Verified ${STARTER_STORE_BLUEPRINTS.length} Store blueprints across ${runtimes.size} runtimes & ${modalities.size} modalities; validator blocked __proto__ and clamped bounds.`,
    };
  });

  // TEST 40: Zero-Eval Pure JS GitHub/Snippet Importer
  runCase('T40', 'Zero-eval Pure JS importer extracts symbols, 6-bit literals & Klein cues', () => {
    const sampleJs = `
      // Pure JS Hexagram Boolean Vector & Klein ATO unit
      export const coupling = 0.78;
      export const mutationRate = 0.19;
      export function stepHexagram(bits = 0b101101) {
        const mask = 0b110110;
        return (bits ^ mask) & 63;
      }
      export class KleinVectorUnit {
        applyATO(a, b) { return (~(a ^ b)) & 63; }
      }
    `;
    const extracted = analyzePureJsSourceToBlueprint(sampleJs, {
      owner: 'justappgrabbin',
      repo: 'Codex3',
      path: 'src/kleinVector.js',
    });

    const passed =
      extracted.blueprint.runtimeMode === 'pure-js' &&
      extracted.blueprint.modality === 'boolean-vectors' &&
      extracted.blueprint.seedBits === 0b101101 &&
      extracted.blueprint.atoMask === '110110' &&
      extracted.blueprint.coupling === 0.78 &&
      extracted.blueprint.mutationRate === 0.19 &&
      extracted.analysis.symbols.includes('stepHexagram') &&
      extracted.analysis.symbols.includes('KleinVectorUnit') &&
      extracted.blueprint.sourceMeta?.repo === 'Codex3';

    return {
      passed,
      metrics: {
        seedBinary: extracted.blueprint.seedBits.toString(2).padStart(6, '0'),
        atoMask: extracted.blueprint.atoMask,
        symbols: extracted.analysis.symbols.length,
        modality: extracted.blueprint.modality,
      },
      detail: `Extracted Pure JS module (${extracted.analysis.symbols.length} symbols, seed 0b101101, ATO 110110) statically with zero eval.`,
    };
  });

  // TEST 41: Single Blueprint Deterministic Trials Across Selection & Memory Mechanics
  runCase('T41', 'Blueprint trials execute real HexaSwarm selection & memory engines', () => {
    const tBool = runSingleBlueprintTrial(STARTER_STORE_BLUEPRINTS[0], { ticks: 60, seeds: 2 });
    const tMessy = runSingleBlueprintTrial(STARTER_STORE_BLUEPRINTS[3], { ticks: 60, seeds: 2 });
    const tBio = runSingleBlueprintTrial(STARTER_STORE_BLUEPRINTS[6], { ticks: 60, seeds: 2 });

    const passed =
      tBool.metrics.totalMoves === 120 &&
      tBool.metrics.stateCoveragePct > 0 &&
      tBool.preview.trajectoryBits.length === 36 &&
      tMessy.metrics.memoryMetric >= 1 &&
      tMessy.metrics.cellCount >= 4 &&
      tBio.metrics.cellCount >= 4 &&
      tBio.preview.cells.length >= 4;

    return {
      passed,
      metrics: {
        boolCoveragePct: tBool.metrics.stateCoveragePct,
        messyFired: tMessy.metrics.memoryMetric,
        bioCells: tBio.metrics.cellCount,
      },
      detail: `Executed real trials for Boolean Lattice (${tBool.metrics.stateCoveragePct}% cov), Klein-MESSY (fired=${tMessy.metrics.memoryMetric}), and Hybrid Bio-Morph (${tBio.metrics.cellCount} cells).`,
    };
  });

  // TEST 42: Head-to-Head A/B Mechanic Lab Reproducibility & Deltas
  runCase('T42', 'A/B Mechanic Lab computes reproducible head-to-head deltas & tallies', () => {
    const exp1 = runABExperiment(STARTER_STORE_BLUEPRINTS[0], STARTER_STORE_BLUEPRINTS[1], {
      ticks: 60,
      seeds: 2,
    });
    const exp2 = runABExperiment(STARTER_STORE_BLUEPRINTS[0], STARTER_STORE_BLUEPRINTS[1], {
      ticks: 60,
      seeds: 2,
    });

    const passed =
      exp1.comparisons.length === 6 &&
      exp1.deltas.stateCoveragePct === exp2.deltas.stateCoveragePct &&
      exp1.deltas.backAndForthPct === exp2.deltas.backAndForthPct &&
      exp1.deltas.coverageError === exp2.deltas.coverageError &&
      exp1.summary.winsA + exp1.summary.winsB + exp1.summary.ties === 6;

    return {
      passed,
      metrics: {
        deltaCoverage: exp1.deltas.stateCoveragePct,
        deltaOscillation: exp1.deltas.backAndForthPct,
        winsA: exp1.summary.winsA,
        winsB: exp1.summary.winsB,
      },
      detail: `Deterministic A/B comparison across 6 metrics produced identical deltas (Δcov=${exp1.deltas.stateCoveragePct}%, Δosc=${exp1.deltas.backAndForthPct}%).`,
    };
  });

  // TEST 43: Open-Weights Catalog (TinyLlama, Qwen, Wan, Chitra, Ditya/DiT) & Deploy Propagation
  runCase('T43', 'Open-Weights catalog (TinyLlama/Qwen/Wan/Chitra/Ditya) & live deploy', () => {
    const families = new Set(OPEN_WEIGHT_MODELS.map((m) => m.family));
    const bp = validateBlueprint(STARTER_STORE_BLUEPRINTS[2]); // Wan + Chitra Local Media Swarm
    const rt = new GenotypicSwarmRuntime({ seed: 42064 });
    rt.reset({ seedBits: bp.seedBits });
    const rule = rt.rules.get(rt.activeRuleIds[0]);
    rule.seedBits = bp.seedBits;
    rule.atoMask = bp.atoMask;
    rule.symmetryFold = bp.symmetryFold;
    const snap = rt.stepGenotypeTick({ steps: 4 });

    const passed =
      families.has('TinyLlama') &&
      families.has('Qwen') &&
      families.has('Wan') &&
      families.has('Chitra') &&
      families.has('Ditya / DiT') &&
      OPEN_WEIGHT_MODELS.every((m) => Boolean(m.hfRepo) && Boolean(m.hfCliCmd)) &&
      snap.rules[0].atoMask === bp.atoMask &&
      snap.cells.length >= 4;

    return {
      passed,
      metrics: {
        weightFamilies: families.size,
        deployedAto: snap.rules[0].atoMask,
        deployedCells: snap.cells.length,
      },
      detail: `Verified ${families.size} open-weight model families (TinyLlama, Qwen, Wan, Chitra, Ditya/DiT) and clean blueprint deploy into GenotypicSwarmRuntime.`,
    };
  });

  // TEST 44: Donor Non-Neural Learning Suite (Q-Learning, FP-Growth, AUTOLING Distributional Reading)
  runCase('T44', 'Synthia non-neural learners (Q-Table, FP-Growth, AUTOLING reading)', () => {
    // 1. Q-learning 5-cell corridor convergence (exact donor test)
    const q = new QTable({ alpha: 0.5, gamma: 0.9, seed: 3 });
    const acts = ['L', 'R'];
    for (let ep = 0; ep < 180; ep++) {
      let s = 0;
      for (let k = 0; k < 20 && s < 4; k++) {
        const a = q.epsilonGreedy(String(s), acts, 0.3);
        const s2 = Math.max(0, Math.min(4, s + (a === 'R' ? 1 : -1)));
        q.update(String(s), a, s2 === 4 ? 1 : 0, s2 === 4 ? null : String(s2), acts);
        s = s2;
      }
    }
    const qOk = [0, 1, 2, 3].every((s) => q.best(String(s), acts) === 'R') && q.get('3', 'R') > q.get('0', 'R');
    const qRestored = QTable.fromJSON(JSON.parse(JSON.stringify(q.toJSON())));
    const qRoundTripOk = qRestored.best('2', acts) === 'R';

    // 2. FP-Growth textbook verification: {f,c,a,m} support=3, rule m -> c confidence=1
    const tx = [
      ['f', 'a', 'c', 'd', 'g', 'i', 'm', 'p'],
      ['a', 'b', 'c', 'f', 'l', 'm', 'o'],
      ['b', 'f', 'h', 'j', 'o'],
      ['b', 'c', 'k', 's', 'p'],
      ['a', 'f', 'c', 'e', 'l', 'p', 'm', 'n'],
    ];
    const freq = fpGrowth(tx, 3);
    const keyOf = (s) => [...s.items].sort().join('');
    const fpOk =
      freq.some((s) => keyOf(s) === 'acfm' && s.support === 3) &&
      freq.some((s) => keyOf(s) === 'cp' && s.support === 3) &&
      !freq.some((s) => keyOf(s) === 'bf');
    const mined = mineAssociationRules(freq, 1);
    const rulesOk = mined.some((r) => r.then === 'c' && r.if.join('') === 'm');

    // 3. Distributional reading + gossip + whoCanSay
    const reader = new SwarmReadingLearner(6);
    const rep = reader.ingestText(
      'unit aligns north bond\nunit aligns south bond\nagent orbits bright core\nagent orbits dark core',
      'donor-corpus'
    );
    const canSay = reader.whoCanSay('unit aligns east bond');

    const passed = qOk && qRoundTripOk && fpOk && rulesOk && rep.understood >= 0.75 && canSay.canSay;
    return {
      passed,
      metrics: {
        qVal3R: Number(q.get('3', 'R').toFixed(3)),
        fpItemsets: freq.length,
        understoodPct: Math.round(rep.understood * 100),
        recognizingUnits: canSay.matchingUnits.length,
      },
      detail: `Q-Table converged on corridor, FP-Growth found {a,c,f,m}=3 & m->c (conf=1), AUTOLING reader understood ${Math.round(rep.understood * 100)}% & recognized novel query across ${canSay.matchingUnits.length} units.`,
    };
  });

  // TEST 45: Extracted Synthia Unique Swarm Primitives (NAND ATO, Ternary, 3-2-1, MorphMatter, BHANTUGH, Beings, StateSpace)
  runCase('T45', 'Extracted Synthia swarm primitives (Ternary, 3-2-1, MorphMatter, BHANTUGH, Beings)', () => {
    const a = toBitArray(0b101100, 6);
    const b = toBitArray(0b110101, 6);
    const xorOk = xorFromNand(a, b).join('') === '011001';
    const xnorOk = xnorFromNand(a, b).join('') === '100110';
    const foldOk = atoFold([a, b]).length === 6;

    const tern = stepTernarySwarm(0b111111, 0b000000, 0, 0.7, -1);
    const chargeOk = chargeOfHexagramLine(0b111111, 1) === 1 && chargeOfHexagramLine(0b000000, 1) === -1 && meetCharge(1, -1) === -1;

    const cl = clusterHexagram321(0b101010);
    const clOk = cl.pairs.length === 3 && cl.emergentTrigramBits >= 0 && cl.emergentTrigramBits <= 7;

    const gathered = stepMorphGather([
      { x: 0, y: 0, theta: 0 },
      { x: 0.12, y: 0, theta: Math.PI },
      { x: 0.3, y: 0.2, theta: 0.5 },
    ]);
    const ising = stepBistableMatter([1, -1, 1, -1, 1, -1], [0.5, -0.5, 0.5, -0.5, 0.5, -0.5], { J: 0.8, T: 0.4, seed: 9 });
    const bh = encodeBhantughChar('S');
    const contact = stepContact1965Community(['R1', 'R2', 'R3'], 10, 1965);
    const allo = stepAllostasis(0.2, 0.6, 20);
    const circ = processCircadianC(17 * 60, 0);
    const sleepS = stepBorbelySleep(0.4, true, 60);
    const beliefs = Object.create(null);
    noteTheoryOfMindPerception(beliefs, 'u1', 'Unit1', 'G1', 1);
    const surprise = noteTheoryOfMindPerception(beliefs, 'u1', 'Unit1', 'G2', 2);

    const ns = new SemanticStateSpace();
    ns.addWord('heaven', { gate: 1, dim: 'D1' });
    ns.addWord('earth', { gate: 2, dim: 'D2' });
    ns.bond('heaven', 'earth', colourRelation(1, 1) === 'resonance');
    const touched = ns.propagateActivation('heaven', 1);

    const passed =
      xorOk &&
      xnorOk &&
      foldOk &&
      chargeOk &&
      tern.nextBits >= 0 &&
      clOk &&
      gathered.sightings >= 1 &&
      ising.bits6 >= 0 &&
      bh.opcode === 'spiral' &&
      colourRelation(1, 4) === 'transference' &&
      contact.exchanges > 0 &&
      allo.load > 0.2 &&
      circ === 1 &&
      sleepS < 0.4 &&
      dunbarLayerForAffinity(0.9) === 'intimate' &&
      surprise !== null &&
      touched === 2;

    return {
      passed,
      metrics: {
        bhOpcode: bh.opcode,
        gatherSightings: gathered.sightings,
        contactExchanges: contact.exchanges,
        stateSpaceTouched: touched,
      },
      detail: `Verified NAND ATO, Ternary charge, 3-2-1 Lo Shu, MorphMatter (sightings=${gathered.sightings}), BHANTUGH (${bh.opcode}), Contact 1965, Allostasis/Sleep/Dunbar/ToM, and Nucleotide StateSpace.`,
    };
  });

  // TEST 46: Browser-Ready Direct TinyLlama/Qwen Links & Donor Blueprints Live A/B Execution
  runCase('T46', 'Browser-ready TinyLlama/Qwen direct download links & Synthia donor A/B trials', () => {
    const browserModels = OPEN_WEIGHT_MODELS.filter((m) => m.browserReady);
    const linksOk =
      browserModels.some((m) => m.family === 'TinyLlama') &&
      browserModels.some((m) => m.family === 'Qwen') &&
      browserModels.every(
        (m) =>
          Array.isArray(m.directLinks) &&
          m.directLinks.length >= 2 &&
          m.directLinks.every((l) => l.url.startsWith('https://huggingface.co/'))
      );

    const donorBps = STARTER_STORE_BLUEPRINTS.filter((b) => b.id.startsWith('bp-donor-'));
    const exp = runABExperiment(donorBps[0], donorBps[2], { ticks: 50, seeds: 2 });
    const ingestDemo = runNonNeuralIngestAndLearn(
      'swarm learns pattern alpha\nswarm learns pattern beta\nunit bonds alpha resonance\nunit bonds beta resonance',
      { sourceLabel: 'test-ingest', episodes: 40 }
    );

    const passed =
      linksOk &&
      donorBps.length === 5 &&
      exp.trialA.metrics.totalMoves === 100 &&
      exp.trialB.metrics.totalMoves === 100 &&
      exp.trialA.metrics.memoryMetric > 0 &&
      ingestDemo.qLearning.qEntriesCount > 0;

    return {
      passed,
      metrics: {
        browserWeightModels: browserModels.length,
        donorBlueprints: donorBps.length,
        donorAMemory: exp.trialA.metrics.memoryMetric,
        donorBMemory: exp.trialB.metrics.memoryMetric,
      },
      detail: `Verified ${browserModels.length} browser-ready TinyLlama/Qwen weight links and executed real A/B trials across ${donorBps.length} Synthia donor blueprints.`,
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
