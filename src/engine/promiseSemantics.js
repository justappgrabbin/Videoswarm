/**
 * Mark Burgess Promise Theory & Structural Semantic Reading Engine (Sections 9 & 10)
 *
 * Implements:
 *   - Scalar Promises (Rank 0: intrinsic properties) vs. Vector Promises (Rank 1: directed relations)
 *   - Promise Polarity: +b (provision/offer) vs. -b (acceptance/use)
 *   - An offer (+b) NEVER creates a binding without compatible acceptance (-b)
 *   - The Third Term: R(A, B) = BIND(A, B, b) realized as a relational entity in its own right,
 *     supporting H_semantic = (P+, P-, R) over an unchanged binary 6-bit hexagram register
 *   - Autonomous local-observer views (directObserved, communicated, unobserved)
 *   - Four Burgess association families (causation, topology/adjacency, containment, expression)
 *     with semantically accurate inverse traversal (reversing traversal never reverses causation!)
 *   - Non-destructive structural Semantic Reading preserving verbatim tokens, occurrence positions,
 *     repeated patterns, clause containment, local adjacency, interior/exterior promises, and
 *     optional capitalization-sensitive observer mode (explicitly marked NOT attributed to Burgess).
 */

export const PROMISE_POLARITY = Object.freeze({
  PROVISION: '+b',
  ACCEPTANCE: '-b',
});

export const ASSOCIATION_FAMILIES = Object.freeze({
  CAUSES: { family: 'causation', inverse: 'CAUSED_BY', symmetric: false, transitive: 'quasi' },
  CAUSED_BY: { family: 'causation', inverse: 'CAUSES', symmetric: false, transitive: 'quasi' },
  FOLLOWS: { family: 'causation', inverse: 'PRECEDED_BY', symmetric: false, transitive: 'quasi' },
  PRECEDED_BY: { family: 'causation', inverse: 'FOLLOWS', symmetric: false, transitive: 'quasi' },
  CONTAINS: { family: 'containment', inverse: 'PART_OF', symmetric: false, transitive: true },
  PART_OF: { family: 'containment', inverse: 'CONTAINS', symmetric: false, transitive: true },
  NEAR: { family: 'topology', inverse: 'NEAR', symmetric: true, transitive: false },
  EXPRESSES: { family: 'expression', inverse: 'EXPRESSED_BY', symmetric: false, transitive: false },
  EXPRESSED_BY: { family: 'expression', inverse: 'EXPRESSES', symmetric: false, transitive: false },
});

/**
 * Rank-0 Scalar Promise: intrinsic property or state associated with an element itself.
 */
export function createScalarPromise(promiserId, propertyKey, value, scope = 'local') {
  return {
    id: `SP:${promiserId}:${propertyKey}`,
    rank: 0,
    kind: 'scalar',
    promiser: promiserId,
    polarity: PROMISE_POLARITY.PROVISION,
    propertyKey,
    value,
    scope,
  };
}

/**
 * Rank-1 Vector Promise: directed relational offer (+b) or acceptance (-b) between agents.
 */
export function createVectorPromise({
  promiser,
  target = '*',
  polarity,
  body,
  relationType = 'EXPRESSES',
  features = [],
  scope = 'exterior', // 'interior' (Def 14) | 'exterior' (Def 13)
}) {
  if (polarity !== PROMISE_POLARITY.PROVISION && polarity !== PROMISE_POLARITY.ACCEPTANCE) {
    throw new Error(`INVALID_PROMISE_POLARITY: expected '+b' or '-b', got ${polarity}`);
  }
  const relMeta = ASSOCIATION_FAMILIES[relationType] || ASSOCIATION_FAMILIES.EXPRESSES;
  return {
    id: `VP:${promiser}->${target}:${polarity}:${body}`,
    rank: 1,
    kind: 'vector',
    promiser,
    target,
    polarity,
    body,
    relationType,
    family: relMeta.family,
    features: Array.isArray(features) ? [...features] : [],
    scope,
  };
}

/**
 * Evaluate compatibility between a provision (+b) and an acceptance (-b).
 * Produces the Third Term R(A, B) = BIND(A, B, b) ONLY on compatible overlap.
 * Provision without acceptance NEVER produces a binding.
 */
export function evaluatePromiseBinding(offerPromise, acceptPromise, context = {}) {
  if (!offerPromise || !acceptPromise) {
    return { bound: false, reason: 'MISSING_PROMISE', binding: null };
  }
  if (offerPromise.polarity !== PROMISE_POLARITY.PROVISION) {
    return { bound: false, reason: 'FIRST_ARGUMENT_NOT_PROVISION', binding: null };
  }
  if (acceptPromise.polarity !== PROMISE_POLARITY.ACCEPTANCE) {
    return { bound: false, reason: 'NO_ACCEPTANCE_PROMISE', binding: null };
  }

  // Scope / targeting check: each agent can address a specific peer or wildcard '*'
  const offerTargetsAccept =
    offerPromise.target === '*' || offerPromise.target === acceptPromise.promiser;
  const acceptTargetsOffer =
    acceptPromise.target === '*' || acceptPromise.target === offerPromise.promiser;

  if (!offerTargetsAccept || !acceptTargetsOffer) {
    return { bound: false, reason: 'AGENT_SCOPE_MISMATCH', binding: null };
  }

  // Body & feature overlap check
  const exactBodyMatch = offerPromise.body === acceptPromise.body || acceptPromise.body === '*';
  const offerSet = new Set(offerPromise.features || []);
  const acceptSet = new Set(acceptPromise.features || []);
  const sharedFeatures = [];
  for (const f of offerSet) {
    if (acceptSet.has(f)) sharedFeatures.push(f);
  }

  const unionSize = new Set([...offerSet, ...acceptSet]).size;
  const featureOverlap = unionSize > 0 ? sharedFeatures.length / unionSize : 0;

  if (!exactBodyMatch && sharedFeatures.length === 0) {
    return { bound: false, reason: 'INCOMPATIBLE_PROMISE_BODY', binding: null };
  }

  const strength = exactBodyMatch
    ? Math.max(0.75, 0.75 + featureOverlap * 0.25)
    : Number((0.35 + featureOverlap * 0.65).toFixed(3));

  const binding = {
    kind: 'BIND',
    notation: `R(${offerPromise.promiser}, ${acceptPromise.promiser}) = BIND(${offerPromise.promiser}, ${acceptPromise.promiser}, ${offerPromise.body})`,
    expressingSubject: offerPromise.promiser,
    receivingSubject: acceptPromise.promiser,
    body: exactBodyMatch ? offerPromise.body : sharedFeatures.join('+'),
    relationType: offerPromise.relationType,
    family: offerPromise.family,
    sharedFeatures,
    strength: Number(strength.toFixed(3)),
    scope: offerPromise.scope === 'interior' && acceptPromise.scope === 'interior' ? 'interior' : 'exterior',
    tick: context.tick ?? 0,
    provenance: {
      offerId: offerPromise.id,
      acceptId: acceptPromise.id,
      chainA: context.chainA ?? null,
      chainB: context.chainB ?? null,
    },
  };

  return { bound: true, reason: 'COMPATIBLE_OVERLAP', binding };
}

/**
 * Construct H_semantic = (P+, P-, R) over an unchanged 6-bit binary hexagram register.
 * The third term R is a relational binding — NOT an invented third bit value!
 */
export function buildSemanticHexagram(bits, offerPromise, acceptPromise, context = {}) {
  const reg = bits & 63;
  const evalResult = evaluatePromiseBinding(offerPromise, acceptPromise, context);
  return {
    registerBits: reg, // Strictly unchanged 6-bit binary register
    P_plus: offerPromise,
    P_minus: acceptPromise,
    R: evalResult.bound ? evalResult.binding : null,
    bound: evalResult.bound,
    reason: evalResult.reason,
  };
}

/**
 * Autonomous Local Observer (Section 9):
 * Preserves incomplete local information — distinguishes direct observation,
 * communicated reports, and unobserved relations.
 */
export class LocalAgentObserver {
  constructor(agentId) {
    this.agentId = agentId;
    this.directObserved = new Map();
    this.communicated = new Map();
    this.offeredPromises = [];
    this.acceptedPromises = [];
    this.realizedBindings = [];
  }

  observeDirectly(entityId, stateSummary, tick = 0) {
    this.directObserved.set(entityId, {
      entityId,
      stateSummary,
      tick,
      epistemicMode: 'direct-observation',
    });
  }

  receiveCommunication(fromAgentId, entityId, report, tick = 0) {
    this.communicated.set(`${fromAgentId}:${entityId}`, {
      fromAgentId,
      entityId,
      report,
      tick,
      epistemicMode: 'communicated',
    });
  }

  classifyKnowledge(entityId) {
    if (this.directObserved.has(entityId)) return 'direct-observation';
    for (const entry of this.communicated.values()) {
      if (entry.entityId === entityId) return 'communicated';
    }
    return 'unobserved';
  }
}

// ---------------------------------------------------------------------------
// STRUCTURAL SEMANTIC READING (Section 10 — Burgess Definitions 13-21)
//
// Implementation bridge note (explicitly documented per Section 10):
//   Burgess provides the formal spacetime/promise graph model rather than a single
//   natural-language parser. Here we bridge linear text into a multidimensional
//   semantic graph by:
//     1) Preserving verbatim tokens & exact occurrence indices (no forced keyword rewriting)
//     2) Modeling clause/sentence containment as super-agent boundaries (CONTAINS / PART_OF)
//     3) Modeling immediate token neighbors as non-transitive adjacency (NEAR)
//     4) Modeling sequential narrative order as quasi-transitive causation/precedence (FOLLOWS)
//     5) Modeling repeated surface symbols as concept-expression ties (EXPRESSES) without
//        collapsing distinct occurrences into identical nodes
//     6) Distinguishing interior promises (within one clause) from exterior promises (across clauses)
//     7) Keeping capitalization-sensitive grouping behind an explicit experimental observer flag
//        NOT attributed to Burgess.
// ---------------------------------------------------------------------------

export function readSemanticSpace(text, options = {}) {
  const capitalizationSensitive = Boolean(options.capitalizationSensitive);
  const rawText = String(text || '');

  // Split into sentence/clause containers while preserving exact character offsets
  const clauses = [];
  const clauseRegex = /[^.!?\n;]+[.!?\n;]?/g;
  let cm;
  let clauseIdx = 0;
  while ((cm = clauseRegex.exec(rawText)) !== null) {
    const slice = cm[0];
    if (!slice.trim()) continue;
    clauses.push({
      id: `CL-${clauseIdx++}`,
      text: slice.trim(),
      startOffset: cm.index,
      endOffset: cm.index + slice.length,
    });
  }

  const nodes = new Map();
  const edges = [];
  const patternOccurrences = new Map();
  const namedElements = [];

  const addNode = (node) => {
    nodes.set(node.id, node);
  };

  const addEdge = (from, to, relationType, scope = 'interior') => {
    const meta = ASSOCIATION_FAMILIES[relationType] || ASSOCIATION_FAMILIES.NEAR;
    edges.push({
      from,
      to,
      relationType,
      inverseType: meta.inverse,
      family: meta.family,
      symmetric: meta.symmetric,
      scope, // 'interior' (Def 14) or 'exterior' (Def 13)
    });
  };

  // Root document container (super-agent)
  addNode({ id: 'DOC-0', kind: 'super-agent', symbol: 'DOCUMENT', position: 0, clauseId: null });

  let globalTokenIndex = 0;
  let prevGlobalTokenId = null;

  for (let c = 0; c < clauses.length; c++) {
    const cl = clauses[c];
    addNode({
      id: cl.id,
      kind: 'container',
      symbol: cl.text,
      position: cl.startOffset,
      clauseId: cl.id,
    });
    addEdge('DOC-0', cl.id, 'CONTAINS', 'interior');

    if (c > 0) {
      addEdge(clauses[c - 1].id, cl.id, 'FOLLOWS', 'exterior');
    }

    // Tokenize preserving original verbatim symbols and exact offsets
    const tokenRegex = /[A-Za-z0-9'’-]+/g;
    let tm;
    let prevClauseTokenId = null;
    while ((tm = tokenRegex.exec(cl.text)) !== null) {
      const verbatim = tm[0];
      const tokId = `TOK-${globalTokenIndex}`;
      const conceptKey = capitalizationSensitive ? verbatim : verbatim.toLowerCase();
      const isCapitalized = /^[A-Z]/.test(verbatim);

      addNode({
        id: tokId,
        kind: 'occurrence',
        symbol: verbatim, // Original symbol preserved verbatim!
        conceptKey,
        tokenIndex: globalTokenIndex,
        charOffset: cl.startOffset + tm.index,
        clauseId: cl.id,
        capitalized: isCapitalized,
      });

      // Containment (sub-agent inside clause container, Def 15)
      addEdge(cl.id, tokId, 'CONTAINS', 'interior');

      // Local adjacency (NEAR is symmetric and NOT transitive) + sequential FOLLOWS
      if (prevClauseTokenId) {
        addEdge(prevClauseTokenId, tokId, 'NEAR', 'interior');
        addEdge(prevClauseTokenId, tokId, 'FOLLOWS', 'interior');
      } else if (prevGlobalTokenId) {
        // Exterior promise crossing clause boundaries (Def 13)
        addEdge(prevGlobalTokenId, tokId, 'FOLLOWS', 'exterior');
      }

      // Track repeated patterns WITHOUT collapsing distinct occurrences into identical nodes
      if (!patternOccurrences.has(conceptKey)) {
        patternOccurrences.set(conceptKey, []);
      }
      patternOccurrences.get(conceptKey).push(tokId);

      if (isCapitalized && tm.index > 0) {
        namedElements.push({ tokenId: tokId, symbol: verbatim, clauseId: cl.id });
      }

      prevClauseTokenId = tokId;
      prevGlobalTokenId = tokId;
      globalTokenIndex += 1;
    }
  }

  // Create concept nodes only for repeated patterns & link each distinct occurrence via EXPRESSES
  const repeatedPatterns = [];
  for (const [conceptKey, occIds] of patternOccurrences.entries()) {
    if (occIds.length >= 2) {
      const conceptId = `CONCEPT:${conceptKey}`;
      addNode({
        id: conceptId,
        kind: 'concept',
        symbol: conceptKey,
        occurrenceCount: occIds.length,
      });
      for (const oid of occIds) {
        addEdge(oid, conceptId, 'EXPRESSES', 'exterior');
      }
      repeatedPatterns.push({ conceptId, symbol: conceptKey, occurrences: [...occIds] });
    }
  }

  // Forward and semantically valid Inverse Traversal helpers
  const traverseForward = (nodeId, familyFilter = null) =>
    edges
      .filter((e) => e.from === nodeId && (!familyFilter || e.family === familyFilter))
      .map((e) => ({
        from: e.from,
        to: e.to,
        relation: e.relationType,
        family: e.family,
        scope: e.scope,
      }));

  const traverseInverse = (nodeId, familyFilter = null) =>
    edges
      .filter((e) => e.to === nodeId && (!familyFilter || e.family === familyFilter))
      .map((e) => ({
        from: e.to,
        to: e.from,
        // Preserves semantic meaning via valid inverse (e.g. FOLLOWS -> PRECEDED_BY, CAUSES -> CAUSED_BY)
        relation: e.inverseType,
        originalRelation: e.relationType,
        family: e.family,
        scope: e.scope,
        reversedCausation: false, // Explicitly NEVER reverses causation!
      }));

  // Direct adjacency check (strictly distinguishes direct adjacency from multi-hop connectivity!)
  const areDirectlyAdjacent = (idA, idB) =>
    edges.some(
      (e) =>
        e.relationType === 'NEAR' &&
        ((e.from === idA && e.to === idB) || (e.from === idB && e.to === idA))
    );

  // Shortest relational path (semantic distance)
  const semanticDistance = (startId, endId) => {
    if (startId === endId) return 0;
    const visited = new Set([startId]);
    const queue = [[startId, 0]];
    while (queue.length > 0) {
      const [cur, dist] = queue.shift();
      for (const e of edges) {
        const next = e.from === cur ? e.to : e.to === cur ? e.from : null;
        if (next && !visited.has(next)) {
          if (next === endId) return dist + 1;
          visited.add(next);
          queue.push([next, dist + 1]);
        }
      }
    }
    return Infinity;
  };

  return {
    nodeCount: nodes.size,
    edgeCount: edges.length,
    clauseCount: clauses.length,
    tokenCount: globalTokenIndex,
    interiorEdges: edges.filter((e) => e.scope === 'interior').length,
    exteriorEdges: edges.filter((e) => e.scope === 'exterior').length,
    repeatedPatterns,
    namedElements,
    nodes,
    edges,
    observerRule: {
      capitalizationSensitive,
      attributedToBurgess: false, // Section 10 requirement: never attribute cap-sensitivity to Burgess
      parserBridgeNote:
        'Structural bridge maps punctuation clauses to super-agent containers and verbatim tokens to sub-agent occurrences.',
    },
    traverseForward,
    traverseInverse,
    areDirectlyAdjacent,
    semanticDistance,
  };
}
