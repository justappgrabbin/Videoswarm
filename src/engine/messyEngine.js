/**
 * Authentic Sheldon Klein MESSY (Meta-Symbolic Simulation System — UWCS TR #272 & TR #226)
 * Unified with HexaSwarm Dual Memory, Canonical Addressing, Multimodal Projections & 4-Way Composition
 *
 * Implements the five core MESSY mechanisms (zero neural learning):
 *   1. Time-Stamped Semantic Triple Store: (subject, predicate, object, t_start, t_end, provenance)
 *      - Active triples (t_end === null) align with Occupied Record (present)
 *      - Ended triples (t_end !== null) align with Completed Record (elapsed history)
 *   2. Global Simulation Universe + Private Agent Sub-Universes
 *      - Each autonomous agent acts ONLY on triples inside its own local sub-universe
 *      - Aligns 1-to-1 with Mark Burgess's LocalAgentObserver (direct vs communicated vs unobserved)
 *   3. Runtime Meta-Compiler
 *      - Semantic triple patterns dynamically compile into executable behavioral rules at runtime
 *      - Agents transmit executable behaviors through interaction without weight training
 *   4. Multi-Surface Expression Router (adapted from Codex2 MessyExpressionRouter + AutoNovel)
 *      - Dispatches deep semantic deltas simultaneously across Semantic, 3D/Line Geometry,
 *        GP RGB Color, Acoustic Tone, and Frame(t) Video surfaces
 *   5. Explicit 4-Way Compositional Distinction:
 *      - Reproduction | Paraphrasing | Transformation | Novel Composition
 */

import { getHexagramByBits } from './iching.js';
import { SceneCoreRegistry } from './knowing.js';
import { projectAllModalities } from './multimodalProjections.js';
import {
  applyATO,
  composeATO,
  DependencyStyleParaphraser,
  extractATO,
  locateHexagramInHouse,
} from './kleinPrimitives.js';

// ---------------------------------------------------------------------------
// 1. TIME-STAMPED SEMANTIC TRIPLE STORE (Occupied Active vs Completed Ended)
// ---------------------------------------------------------------------------

export class TimeStampedTripleStore {
  constructor(universeId = 'GLOBAL') {
    this.universeId = universeId;
    this.triples = [];
    this.seq = 0;
  }

  assertTriple({
    subject,
    predicate,
    object,
    tick = 0,
    provenance = 'direct',
    derivationId = null,
    atoBits = null,
  }) {
    // Avoid duplicating an identical currently active triple
    const existing = this.triples.find(
      (t) => t.t_end === null && t.subject === subject && t.predicate === predicate && t.object === object
    );
    if (existing) return existing;

    const triple = {
      id: `${this.universeId}-T${++this.seq}`,
      subject: String(subject),
      predicate: String(predicate),
      object: String(object),
      t_start: tick,
      t_end: null, // Active -> Occupied Record
      provenance,
      derivationId,
      atoBits,
    };
    this.triples.push(triple);
    return triple;
  }

  endTriple({ subject, predicate, object, tick = 0 }) {
    let endedCount = 0;
    for (const t of this.triples) {
      if (
        t.t_end === null &&
        (subject == null || t.subject === String(subject)) &&
        (predicate == null || t.predicate === String(predicate)) &&
        (object == null || t.object === String(object))
      ) {
        t.t_end = tick; // Moved to Completed Record (elapsed history preserved!)
        endedCount += 1;
      }
    }
    return endedCount;
  }

  queryActive({ subject = null, predicate = null, object = null } = {}) {
    return this.triples.filter(
      (t) =>
        t.t_end === null &&
        (subject === null || t.subject === String(subject)) &&
        (predicate === null || t.predicate === String(predicate)) &&
        (object === null || t.object === String(object))
    );
  }

  queryCompleted({ subject = null, predicate = null, object = null } = {}) {
    return this.triples.filter(
      (t) =>
        t.t_end !== null &&
        (subject === null || t.subject === String(subject)) &&
        (predicate === null || t.predicate === String(predicate)) &&
        (object === null || t.object === String(object))
    );
  }

  queryAtTick(tick) {
    return this.triples.filter((t) => t.t_start <= tick && (t.t_end === null || t.t_end > tick));
  }

  summarize() {
    return Object.freeze({
      universeId: this.universeId,
      activeCount: this.queryActive().length,
      completedCount: this.queryCompleted().length,
      totalTriples: this.triples.length,
    });
  }
}

// ---------------------------------------------------------------------------
// 2. MESSY RUNTIME META-COMPILER & PRIVATE AGENT SUB-UNIVERSES (TR #272)
// ---------------------------------------------------------------------------

export class MessySimulationEngine {
  constructor() {
    this.tick = 0;
    this.globalUniverse = new TimeStampedTripleStore('GLOBAL');
    this.agents = new Map(); // agentId -> { id, bits, subUniverse, rules, history }
    this.compiledRules = [];
    this.executionLog = [];
    this.sceneCores = new SceneCoreRegistry();
    this.paraphraser = new DependencyStyleParaphraser();
  }

  registerAgent({ id, bits = 0b101110, dimensionId = 'D1', initialTriples = [] }) {
    const subUniverse = new TimeStampedTripleStore(`SUB-${id}`);
    const agent = {
      id,
      bits: bits & 63,
      dimensionId,
      subUniverse,
      rules: [],
      history: [{ tick: this.tick, bits: bits & 63, cause: 'genesis' }],
    };
    this.agents.set(id, agent);

    // Record initial state in both Global Universe and Agent's Private Sub-Universe
    const house = locateHexagramInHouse(agent.bits);
    this.globalUniverse.assertTriple({
      subject: id,
      predicate: 'OCCUPIES_HEXAGRAM',
      object: String(agent.bits),
      tick: this.tick,
      provenance: 'genesis',
    });
    subUniverse.assertTriple({
      subject: id,
      predicate: 'OCCUPIES_HEXAGRAM',
      object: String(agent.bits),
      tick: this.tick,
      provenance: 'direct-observation',
    });
    subUniverse.assertTriple({
      subject: id,
      predicate: 'IN_KLEIN_HOUSE',
      object: house.houseId,
      tick: this.tick,
      provenance: 'direct-observation',
    });

    for (const tr of initialTriples) {
      subUniverse.assertTriple({ ...tr, tick: this.tick, provenance: tr.provenance || 'direct-observation' });
    }
    return agent;
  }

  /**
   * Direct local communication from Agent A to Agent B:
   * Copies an observed triple ONLY into Agent B's private sub-universe (never leaks to unrelated agents!).
   */
  communicateTriple(fromAgentId, toAgentId, { subject, predicate, object }) {
    const target = this.agents.get(toAgentId);
    if (!target) return null;
    return target.subUniverse.assertTriple({
      subject,
      predicate,
      object,
      tick: this.tick,
      provenance: `communicated-by:${fromAgentId}`,
    });
  }

  /**
   * MESSY RUNTIME META-COMPILER (UWCS TR #272):
   * Compiles a declarative semantic triple pattern specification directly into a live,
   * executable behavioral simulation rule at runtime!
   *
   * Spec example:
   *   {
   *     id: 'RULE-REPAIR-1',
   *     name: 'Strain Triggers ATO Stabilization',
   *     whenTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
   *     atoMask: '111011',
   *     assertTriples: [{ predicate: 'STATUS', object: 'stabilized' }],
   *     endTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
   *     targetSurfaces: ['geometry', 'color', 'tone', 'semantic'],
   *   }
   */
  metaCompileRuleFromTriples(ruleSpec, ownerAgentId = null) {
    const ruleId = ruleSpec.id || `META-R${this.compiledRules.length + 1}`;
    const whenTriples = ruleSpec.whenTriples || [];
    const assertTriples = ruleSpec.assertTriples || [];
    const endTriples = ruleSpec.endTriples || [];
    const atoVector = ruleSpec.atoMask ? extractATO('111111', ruleSpec.atoMask, { width: 6, mode: 'equivalence' }) : null;

    // Record the meta-rule itself as semantic triples in the Global Universe (unified notation!)
    for (const cond of whenTriples) {
      this.globalUniverse.assertTriple({
        subject: ruleId,
        predicate: 'META_PRECONDITION',
        object: `${cond.subject || '$SELF'}:${cond.predicate}:${cond.object}`,
        tick: this.tick,
        provenance: 'meta-compiler',
      });
    }
    for (const act of assertTriples) {
      this.globalUniverse.assertTriple({
        subject: ruleId,
        predicate: 'META_ASSERT_ACTION',
        object: `${act.subject || '$SELF'}:${act.predicate}:${act.object}`,
        tick: this.tick,
        provenance: 'meta-compiler',
      });
    }

    const compiled = {
      id: ruleId,
      name: ruleSpec.name || ruleId,
      compiledAtTick: this.tick,
      sourceNotation: 'MESSY-SEMANTIC-TRIPLES',
      atoMask: ruleSpec.atoMask || null,
      targetSurfaces: ruleSpec.targetSurfaces || ['semantic', 'geometry', 'color', 'tone'],
      // Executable predicate evaluated STRICTLY against the agent's private sub-universe!
      when: (agent) => {
        if (whenTriples.length === 0) return false;
        return whenTriples.every((cond) => {
          const subj = cond.subject && cond.subject !== '$SELF' ? cond.subject : agent.id;
          return (
            agent.subUniverse.queryActive({
              subject: cond.subject === '*' ? null : subj,
              predicate: cond.predicate || null,
              object: cond.object ?? null,
            }).length > 0
          );
        });
      },
      // Executable action updating sub-universe, global universe, and hexagram register via ATO
      apply: (agent, currentTick) => {
        const beforeBits = agent.bits;
        let afterBits = beforeBits;

        if (atoVector) {
          const res = applyATO(beforeBits, atoVector, { width: 6 });
          afterBits = res.bits;
          agent.bits = afterBits;
          agent.subUniverse.endTriple({ subject: agent.id, predicate: 'OCCUPIES_HEXAGRAM', object: String(beforeBits), tick: currentTick });
          agent.subUniverse.assertTriple({
            subject: agent.id,
            predicate: 'OCCUPIES_HEXAGRAM',
            object: String(afterBits),
            tick: currentTick,
            provenance: `meta-rule:${ruleId}`,
            atoBits: atoVector.bitString,
          });
          this.globalUniverse.endTriple({ subject: agent.id, predicate: 'OCCUPIES_HEXAGRAM', object: String(beforeBits), tick: currentTick });
          this.globalUniverse.assertTriple({
            subject: agent.id,
            predicate: 'OCCUPIES_HEXAGRAM',
            object: String(afterBits),
            tick: currentTick,
            provenance: `meta-rule:${ruleId}`,
            atoBits: atoVector.bitString,
          });
        }

        for (const endSpec of endTriples) {
          const subj = endSpec.subject && endSpec.subject !== '$SELF' ? endSpec.subject : agent.id;
          agent.subUniverse.endTriple({ subject: subj, predicate: endSpec.predicate, object: endSpec.object, tick: currentTick });
        }
        for (const addSpec of assertTriples) {
          const subj = addSpec.subject && addSpec.subject !== '$SELF' ? addSpec.subject : agent.id;
          agent.subUniverse.assertTriple({
            subject: subj,
            predicate: addSpec.predicate,
            object: addSpec.object,
            tick: currentTick,
            provenance: `meta-rule:${ruleId}`,
          });
          this.globalUniverse.assertTriple({
            subject: subj,
            predicate: addSpec.predicate,
            object: addSpec.object,
            tick: currentTick,
            provenance: `meta-rule:${ruleId}`,
          });
        }

        const modalities = projectAllModalities(afterBits, { tzolkinT: currentTick });
        const event = Object.freeze({
          tick: currentTick,
          agentId: agent.id,
          ruleId,
          beforeBits,
          afterBits,
          atoUsed: atoVector ? atoVector.bitString : '111111',
          surfacesUpdated: compiled.targetSurfaces,
          realizedColor: modalities.color.realizedCondition.hex,
          realizedHz: modalities.tone.frequencyHz,
        });
        agent.history.push(event);
        return event;
      },
    };

    this.compiledRules.push(compiled);
    if (ownerAgentId && this.agents.has(ownerAgentId)) {
      this.agents.get(ownerAgentId).rules.push(compiled);
    } else {
      for (const a of this.agents.values()) {
        a.rules.push(compiled);
      }
    }

    return compiled;
  }

  /**
   * Advance the MESSY simulation by 1 tick:
   * Each agent evaluates ONLY its own rules against ONLY its own private sub-universe.
   */
  stepTick() {
    this.tick += 1;
    const fired = [];
    for (const agent of this.agents.values()) {
      const matched = agent.rules.find((r) => r.when(agent));
      if (matched) {
        const ev = matched.apply(agent, this.tick);
        fired.push(ev);
        this.executionLog.push(ev);
      }
    }
    return Object.freeze({
      tick: this.tick,
      firedCount: fired.length,
      fired: Object.freeze(fired),
      globalSummary: this.globalUniverse.summarize(),
    });
  }

  // -------------------------------------------------------------------------
  // 3. EXPLICIT 4-WAY COMPOSITIONAL ENGINE
  //    Strictly distinguishes:
  //      1. Reproduction      (Identity ATO 111111 + SAIDO Scene Core, lineChanges = 0)
  //      2. Paraphrasing      (Klein 1965: Invariant dependency graph + shifted surface style)
  //      3. Transformation    (Klein 1983: Non-identity ATO α, reversible via ≡ α)
  //      4. Novel Composition (Cross-domain ATO composition α₃ = α₁ ≡ α₂ + AutoNovel combinator)
  // -------------------------------------------------------------------------

  executeCompositionalMode({
    mode,
    sourceBits = 0b101110,
    referenceBitsA = 0b111111,
    referenceBitsB = 0b111100,
    secondSourceBitsA = 0b010010,
    secondSourceBitsB = 0b010101,
    nodes = [
      { id: 'ROOT', role: 'root-axis', bits: sourceBits },
      { id: 'LIMB-1', parentId: 'ROOT', role: 'primary-limb', bits: (sourceBits ^ 0b001010) & 63 },
      { id: 'CROWN', parentId: 'LIMB-1', role: 'canopy-crown', bits: (sourceBits ^ 0b100100) & 63 },
    ],
    targetStyle = { name: 'Icosahedral-Jade', colorChannel: 2, tone: 5, geometricExpression: 'icosahedral' },
  }) {
    const cleanSource = sourceBits & 63;

    // 1) REPRODUCTION
    if (mode === 'reproduction') {
      const coreId = `CORE-${cleanSource}`;
      this.sceneCores.registerSceneCore(coreId, nodes, 1);
      const revisit = this.sceneCores.recognizeRevisit(coreId, nodes);
      const identityATO = extractATO(cleanSource, cleanSource, { width: 6, mode: 'equivalence' });
      const mod = projectAllModalities(cleanSource, { tone: 1, colorChannel: 1 });
      return Object.freeze({
        mode: 'reproduction',
        label: 'Reproduction (Identity ATO + SAIDO Core)',
        sourceBits: cleanSource,
        resultBits: cleanSource,
        atoBits: identityATO.bitString,
        isIdentity: identityATO.isIdentity,
        lineChanges: revisit.lineChanges,
        recognized: revisit.recognized,
        dependencyPreserved: true,
        novelToSources: false,
        modalities: mod,
        routing: routeMessySurface('reproduction', cleanSource),
      });
    }

    // 2) PARAPHRASING (Klein 1965: invariant dependency graph, changed style weights)
    if (mode === 'paraphrasing') {
      const depGraph = this.paraphraser.extractDependencyGraph(nodes);
      const links = nodes
        .filter((n) => n.parentId)
        .map((n) => ({ governor: n.parentId, dependent: n.id, relation: n.role || 'child' }));
      const para = this.paraphraser.paraphrase({
        sourceBits: cleanSource,
        dependencyGraph: depGraph,
        candidateLinks: links,
        targetStyle,
      });
      return Object.freeze({
        mode: 'paraphrasing',
        label: 'Paraphrasing (Klein 1965 Dependency-Invariant Style Shift)',
        sourceBits: cleanSource,
        resultBits: cleanSource,
        atoBits: '111111',
        isIdentity: true,
        lineChanges: 0,
        dependencyPreserved: para.dependencyPathValid,
        styleChanged:
          para.surfaceDelta.colorBefore !== para.surfaceDelta.colorAfter ||
          para.surfaceDelta.toneHzBefore !== para.surfaceDelta.toneHzAfter,
        surfaceDelta: para.surfaceDelta,
        novelToSources: false,
        modalities: para.paraphrasedModality,
        routing: routeMessySurface('paraphrasing', cleanSource),
      });
    }

    // 3) TRANSFORMATION (Klein 1983: non-identity ATO α applied to source)
    if (mode === 'transformation') {
      const ato = extractATO(referenceBitsA, referenceBitsB, { width: 6, mode: 'equivalence' });
      const applied = applyATO(cleanSource, ato, { width: 6 });
      const reversed = applyATO(applied.bits, ato, { width: 6 });
      const mod = projectAllModalities(applied.bits, { tone: 3, colorChannel: 3 });
      return Object.freeze({
        mode: 'transformation',
        label: 'Transformation (Klein 1983 Strong-Equivalence ATO)',
        sourceBits: cleanSource,
        resultBits: applied.bits,
        atoBits: ato.bitString,
        isIdentity: ato.isIdentity,
        lineChanges: ato.hammingShift,
        reversible: reversed.bits === cleanSource,
        sourceHouse: locateHexagramInHouse(cleanSource),
        resultHouse: locateHexagramInHouse(applied.bits),
        novelToSources: false,
        modalities: mod,
        routing: routeMessySurface('transformation', applied.bits),
      });
    }

    // 4) NOVEL COMPOSITION (Cross-domain ATO composition α₃ = α₁ ≡ α₂ + AutoNovel combinator synthesis)
    const ato1 = extractATO(referenceBitsA, referenceBitsB, { width: 6, mode: 'equivalence' });
    const ato2 = extractATO(secondSourceBitsA, secondSourceBitsB, { width: 6, mode: 'equivalence' });
    const compositeATO = composeATO(ato1, ato2);
    const composed = applyATO(cleanSource, compositeATO, { width: 6 });

    // Combine structural motifs from both parent contexts into a new multi-parent surface synthesis
    const hex = getHexagramByBits(composed.bits);
    const mod = projectAllModalities(composed.bits, {
      tone: ((composed.bits >> 3) % 6) + 1,
      colorChannel: (composed.bits % 6) + 1,
      seed: 1983 + composed.bits * 17,
    });

    const singleSources = new Set([
      cleanSource,
      referenceBitsA & 63,
      referenceBitsB & 63,
      secondSourceBitsA & 63,
      secondSourceBitsB & 63,
    ]);

    return Object.freeze({
      mode: 'novel-composition',
      label: 'Novel Composition (Composite Cross-Domain ATO α₃ = α₁ ≡ α₂)',
      sourceBits: cleanSource,
      resultBits: composed.bits,
      hexagramName: `${hex.unicode} #${hex.number} ${hex.name}`,
      parentATOs: Object.freeze([ato1.bitString, ato2.bitString]),
      atoBits: compositeATO.bitString,
      isIdentity: compositeATO.isIdentity,
      lineChanges: compositeATO.hammingShift,
      multiParentProvenance: Object.freeze([
        `A1:${referenceBitsA & 63}->B1:${referenceBitsB & 63}`,
        `A2:${secondSourceBitsA & 63}->B2:${secondSourceBitsB & 63}`,
        `Target:${cleanSource}->Composed:${composed.bits}`,
      ]),
      novelToSingleSources: !singleSources.has(composed.bits),
      resultHouse: locateHexagramInHouse(composed.bits),
      modalities: mod,
      routing: routeMessySurface('novel-composition', composed.bits),
    });
  }
}

/**
 * Multi-Surface Expression Router (adapted from Codex2 MessyExpressionRouter.js)
 */
export function routeMessySurface(operationMode, bits) {
  const b = bits & 63;
  const hex = getHexagramByBits(b);
  return Object.freeze({
    role: 'messy-router',
    operationMode,
    registerBits: b,
    hexagram: `${hex.unicode} #${hex.number}`,
    surfaces: Object.freeze({
      semantic: 'TimeStampedTripleStore',
      geometry: 'MorphogenesisEngine / SDFMesher / LineChain',
      chromatic: 'GPColor3Tree / Offered(+b)·Received(-b)·Realized(R)',
      acoustic: 'WebAudioToneSynthesizer',
      video: 'Frame(t)=Render(State(t)) Native-Delta Composer',
    }),
  });
}
