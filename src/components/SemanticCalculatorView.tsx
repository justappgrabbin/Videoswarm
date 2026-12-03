import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Binary,
  BookOpen,
  Calendar,
  GitBranch,
  Layers,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  BIRTH_ORDER,
  BOOLEAN_OPERATION_FAMILIES,
  NativeSemanticCalculator,
  READING_ORDER,
  runNativeScaleBenchmark,
} from '../engine/calculator.js';
import {
  addVigesimal,
  formatVigesimalGlyphs,
  formatVigesimalNotation,
  fromLongCount,
  resolveEclipseWindow,
  resolveLongCountTzolkin,
  resolveVenusStation,
  toVigesimalPlaces,
  TZOLKIN_DAY_NAMES,
} from '../engine/maya.js';
import { readSemanticSpace, createVectorPromise, PROMISE_POLARITY } from '../engine/promiseSemantics.js';
import { DualKnowingUnit } from '../engine/knowing.js';
import {
  runDampingBenchmark,
  selectByTraceBack,
  selectByWeightedRandom,
  SELECTION_MODES,
} from '../engine/transition.js';
import {
  composeVideoDeltaFrame,
  playToneProjection,
  projectAllModalities,
} from '../engine/multimodalProjections.js';
import {
  SOURCE_REFERENCES,
  UNRESOLVED_RESEARCH_REGISTER,
  WORKSPACE_AUDIT_NOTE,
} from '../engine/researchRegister.js';
import {
  AutoLingLearner,
  CommunityRuleDrift,
  DiseminerMemory,
  KLEIN_EIGHT_HOUSES,
  transformEntireHouse,
} from '../engine/kleinPrimitives.js';
import { MessySimulationEngine } from '../engine/messyEngine.js';
import { HelpTip } from './HelpTip';

type CalcTab = 'register' | 'maya' | 'chains' | 'benchmarks' | 'multimodal' | 'klein-messy';

interface SemanticCalculatorViewProps {
  activeMorphNode: any | null;
  onSyncBitFlipToMorph?: (lineIndex: number) => void;
}

export const SemanticCalculatorView: React.FC<SemanticCalculatorViewProps> = ({
  activeMorphNode,
  onSyncBitFlipToMorph,
}) => {
  const calcRef = useRef<NativeSemanticCalculator | null>(null);
  if (!calcRef.current) {
    const initialRootBits = activeMorphNode?.genotype?.bits ?? 0b101110;
    calcRef.current = new NativeSemanticCalculator({
      depth: 6,
      initialCoords: [initialRootBits, 0b000111, 0b110011, 0b010101, 0b111000, 0b001010],
      elapsedDays: 1383136, // Teeple worked example 9.12.2.0.16
    });
  }

  const unitARef = useRef<DualKnowingUnit | null>(null);
  if (!unitARef.current) {
    unitARef.current = new DualKnowingUnit({
      occupantId: 'UNIT-A',
      initialBits: activeMorphNode?.genotype?.bits ?? 0b101110,
      initialAddress: activeMorphNode?.addressString || 'D1:G46:L1:C2:T3:B1',
      dimensionId: activeMorphNode?.dimensionId || 'D1',
      tick: 0,
    });
  }

  const [tab, setTab] = useState<CalcTab>('register');
  const [activeLevel, setActiveLevel] = useState<number>(0);
  const [rev, setRev] = useState<number>(0);

  // Reverse Recognition query filters
  const [revYangFilter, setRevYangFilter] = useState<number | 'any'>(3);
  const [revAttractorFilter, setRevAttractorFilter] = useState<'any' | 'stable' | 'alternating'>('any');

  // Maya CRT jump inputs
  const [targetC13, setTargetC13] = useState<number>(0);
  const [targetC20, setTargetC20] = useState<number>(0);
  const [lastJumpResult, setLastJumpResult] = useState<any>(null);
  const [vigAddDelta, setVigAddDelta] = useState<number>(27);

  // Chains, Promise Theory & Structural Semantic Reading state
  const [selectionMode, setSelectionMode] = useState<string>(SELECTION_MODES.TRACEBACK);
  const [encounterType, setEncounterType] = useState<'compatible' | 'offer-only' | 'no-provenance'>('compatible');
  const [lastSelectionOutcome, setLastSelectionOutcome] = useState<any>(null);
  const [lastTraceBack, setLastTraceBack] = useState<any>(null);
  const [semanticText, setSemanticText] = useState<string>(
    'Positions are fixed. Occupants move through completed paths. Two causal chains meet and form a binding within Space.'
  );
  const [capSensitive, setCapSensitive] = useState<boolean>(false);

  // Benchmarks state
  const [dampingBench, setDampingBench] = useState<any>(null);
  const [scaleBench, setScaleBench] = useState<any>(null);

  // Multimodal & Native Delta Frame state
  const [toneParam, setToneParam] = useState<number>(3);
  const [colorChannel, setColorChannel] = useState<number>(2);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const [deltaFrameLog, setDeltaFrameLog] = useState<any>(() =>
    composeVideoDeltaFrame(null, {
      tick: 0,
      entityId: 'UNIT-A',
      bits: calcRef.current!.resolveState({ activeLevel: 0 }).activeBits,
      position: [0, 0, 0],
      orientationRad: 0,
      tone: 3,
      colorChannel: 2,
    })
  );

  // Klein & MESSY interactive engines (pure JS, zero neural networks)
  const [compMode, setCompMode] = useState<'reproduction' | 'paraphrasing' | 'transformation' | 'novel-composition'>('transformation');
  const [sourceHouseId, setSourceHouseId] = useState<string>('creative');
  const [targetHouseId, setTargetHouseId] = useState<string>('abysmal');

  const messyRef = useRef<any>(null);
  const initMessyEngine = () => {
    const m = new MessySimulationEngine();
    m.registerAgent({
      id: 'AGENT-A',
      bits: calcRef.current!.resolveState({ activeLevel: 0 }).activeBits,
      dimensionId: 'D1',
      initialTriples: [{ subject: 'AGENT-A', predicate: 'EXPERIENCES', object: 'strain' }] as any,
    });
    m.registerAgent({
      id: 'AGENT-B',
      bits: 0b010010,
      dimensionId: 'D2',
      initialTriples: [],
    });
    return m;
  };
  if (!messyRef.current) {
    messyRef.current = initMessyEngine();
  }
  const [messyLog, setMessyLog] = useState<string>('Ready: Agent-A holds local triple (AGENT-A, EXPERIENCES, strain). Agent-B does not.');
  const [messyTickRev, setMessyTickRev] = useState<number>(0);

  const autolingRef = useRef<any>(null);
  const diseminerRef = useRef<any>(null);
  if (!autolingRef.current) {
    const al = new AutoLingLearner();
    al.induceRuleFromExamples('stabilize_bond', 'water stabilizes north shell', 'fire stabilizes north shell');
    autolingRef.current = al;
  }
  if (!diseminerRef.current) {
    const dm = new DiseminerMemory(2);
    dm.ingest('water stabilizes north shell and fire stabilizes north shell');
    dm.ingest('thunder moves east axis and wind moves east axis');
    diseminerRef.current = dm;
  }
  const [autolingStatus, setAutolingStatus] = useState<string>('Induced tentative rule AL-1 ($X1 stabilizes north shell) from 2 aligned examples.');

  const driftRef = useRef<any>(null);
  if (!driftRef.current) {
    driftRef.current = new CommunityRuleDrift({ seed: 1966 });
  }
  const [driftRev, setDriftRev] = useState<number>(0);

  const state = useMemo(
    () => calcRef.current!.resolveState({ activeLevel }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeLevel, rev]
  );

  const reverseResult = useMemo(() => {
    const query: Record<string, any> = {};
    if (revYangFilter !== 'any') query.yangCount = revYangFilter;
    if (revAttractorFilter !== 'any') query.attractorClass = revAttractorFilter;
    return calcRef.current!.reverseRecognize(query);
  }, [revYangFilter, revAttractorFilter]);

  const semanticGraph = useMemo(
    () => readSemanticSpace(semanticText, { capitalizationSensitive: capSensitive }),
    [semanticText, capSensitive]
  );

  const multimodal = useMemo(
    () =>
      projectAllModalities(state.activeBits, {
        tone: toneParam,
        colorChannel,
        tzolkinT: Number(calcRef.current!.elapsedDays % 260n),
      }),
    [state.activeBits, toneParam, colorChannel, rev]
  );

  const compositionalResult = useMemo(
    () =>
      messyRef.current!.executeCompositionalMode({
        mode: compMode,
        sourceBits: state.activeBits,
      }),
    [compMode, state.activeBits, messyTickRev]
  );

  const houseMatrixResult = useMemo(
    () => transformEntireHouse(sourceHouseId, targetHouseId),
    [sourceHouseId, targetHouseId]
  );

  const handleFlipRegisterBit = (bitIndex: number) => {
    calcRef.current!.applyLocalBitDelta(activeLevel, bitIndex);
    if (activeLevel === 0 && onSyncBitFlipToMorph) {
      onSyncBitFlipToMorph(bitIndex);
    }
    setRev((r) => r + 1);
  };

  const handleCrtJump = () => {
    const res = calcRef.current!.seekToTzolkin(targetC13, targetC20);
    setLastJumpResult(res);
    setRev((r) => r + 1);
  };

  const handleVigesimalAdd = () => {
    const curPlaces = toVigesimalPlaces(calcRef.current!.elapsedDays);
    const addPlaces = toVigesimalPlaces(Math.max(1, vigAddDelta));
    const summed = addVigesimal(curPlaces, addPlaces);
    calcRef.current!.elapsedDays += BigInt(Math.max(1, vigAddDelta));
    setLastJumpResult({
      vigesimalAddition: true,
      added: vigAddDelta,
      carriesPerformed: summed.carriesPerformed,
      notation: formatVigesimalNotation(summed.places),
      glyphs: formatVigesimalGlyphs(summed.places),
    });
    setRev((r) => r + 1);
  };

  const handleRunEncounter = () => {
    const unit = unitARef.current!;
    const tick = unit.completed.transitions.length + 1;

    if (selectionMode === SELECTION_MODES.WEIGHTED_RANDOM) {
      const transitions = unit.completed.transitions as any[];
      const prevBits =
        transitions.length > 0
          ? transitions[transitions.length - 1].fromBits
          : -1;
      const chosen = selectByWeightedRandom(unit.occupied.bits, prevBits, Math.random, {
        dampingMode: 'tzolkin',
        cycleReturnCount: 1,
      });
      const nextAddr = `D1:G${chosen.nextBits + 1}:L${(tick % 6) + 1}:C2:T3:B1`;
      unit.commitCompletedTransition({
        toBits: chosen.nextBits,
        toAddress: nextAddr,
        operator: chosen.operator,
        invertible: true,
        inverseMask: chosen.mask,
        tick,
      } as any);
      setLastSelectionOutcome({
        status: 'resolved',
        mode: 'weighted-random',
        reason: 'WEIGHTED_RANDOM_BASELINE',
        nextBits: chosen.nextBits,
        operator: chosen.operator,
      });
      setRev((r) => r + 1);
      return;
    }

    // Native Trace-Back Selection via Meeting of Two Causal Chains
    let encountered: any = null;
    if (encounterType === 'no-provenance') {
      encountered = {
        id: 'BARE-ADDR',
        bits: unit.occupied.bits,
        provenance: [], // Missing provenance -> MUST remain unresolved!
      };
    } else if (encounterType === 'offer-only') {
      encountered = {
        id: 'CHAIN-OFFER-ONLY',
        bits: (unit.occupied.bits ^ 0b001010) & 63,
        dimensionId: 'D2',
        provenance: [{ seq: 1, bits: 0b010101 }],
        // Deliberately incompatible acceptance body -> MUST NOT bind!
        explicitAccept: createVectorPromise({
          promiser: 'CHAIN-OFFER-ONLY',
          target: 'UNRELATED-AGENT',
          polarity: PROMISE_POLARITY.ACCEPTANCE,
          body: 'incompatible:body',
          features: ['none'] as any,
        }),
      };
    } else {
      const encBits = (unit.occupied.bits ^ (1 << (tick % 6)) ^ 0b001000) & 63;
      encountered = {
        id: `CHAIN-B-${tick}`,
        bits: encBits,
        priorBits: (encBits ^ 0b000101) & 63,
        dimensionId: 'D2',
        provenance: [
          { seq: 0, bits: (encBits ^ 0b000101) & 63 },
          { seq: 1, bits: encBits },
        ],
        acceptBody: '*',
      };
    }

    const res: any = selectByTraceBack(unit, encountered, { tick });
    if (res.realized && res.chosenTransform) {
      const nextAddr = `D1:G${res.nextBits + 1}:L${(tick % 6) + 1}:C2:T3:B1`;
      unit.commitCompletedTransition({
        toBits: res.nextBits,
        toAddress: nextAddr,
        operator: res.chosenTransform.operator,
        invertible: res.chosenTransform.invertible,
        inverseMask: res.chosenTransform.inverseMask,
        binding: res.binding,
        echo: res.echo,
        encounteredChainId: encountered.id,
        causalDependencies: [res.echo.chainA, res.echo.chainB],
        tick,
        meaningfulReturn: res.echo.meaningfulReturn,
      } as any);
    }
    setLastSelectionOutcome({ ...res, mode: 'traceback' });
    setRev((r) => r + 1);
  };

  const handleTraceBackZero = () => {
    setLastTraceBack(unitARef.current!.traceBackToZero());
  };

  const handlePromoteChannel = () => {
    unitARef.current!.promoteCompletedChannel(`Scale-${unitARef.current!.completed.promotedChannels.length + 1} Channel`);
    setRev((r) => r + 1);
  };

  const handleRunBenchmarks = () => {
    setDampingBench(runDampingBenchmark({ seeds: 10, movesPerSeed: 2000, allowDiagonal: true }));
    setScaleBench(runNativeScaleBenchmark(2000));
  };

  const handlePlayTone = () => {
    const res = playToneProjection(multimodal.tone, 0.85);
    setAudioStatus(
      res.played
        ? `Played ${multimodal.tone.frequencyHz} Hz (${multimodal.tone.waveform})`
        : `Audio unavailable: ${res.reason}`
    );
  };

  const handleStepDeltaFrame = (changeBit: boolean) => {
    const prev = deltaFrameLog.frame;
    const nextBits = changeBit ? (prev.bits ^ (1 << (prev.tick % 6))) & 63 : prev.bits;
    const next = composeVideoDeltaFrame(prev, {
      tick: prev.tick + 1,
      entityId: prev.entityId,
      bits: nextBits,
      position: [Number((prev.position[0] + 0.15).toFixed(2)), prev.position[1], prev.position[2]],
      orientationRad: prev.orientationRad,
      tone: toneParam,
      colorChannel,
    });
    setDeltaFrameLog(next);
  };

  const unitSummary = unitARef.current!.summarize();
  const longCountCheck = fromLongCount([9, 12, 2, 0, 16]);
  const venus = resolveVenusStation(calcRef.current!.elapsedDays);
  const eclipse = resolveEclipseWindow(calcRef.current!.elapsedDays);

  const handleMessyMetaCompile = () => {
    const m = messyRef.current!;
    const already = m.compiledRules.find((r: any) => r.id === 'META-STABILIZE');
    if (already) {
      setMessyLog('META-STABILIZE is already compiled into live executable predicates.');
      return;
    }
    m.metaCompileRuleFromTriples({
      id: 'META-STABILIZE',
      name: 'Strain -> ATO 111011 Stabilization',
      whenTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
      atoMask: '111011',
      assertTriples: [{ predicate: 'STATUS', object: 'stabilized' }],
      endTriples: [{ predicate: 'EXPERIENCES', object: 'strain' }],
    });
    setMessyLog('Meta-compiled META-STABILIZE from semantic triples into executable when→apply rules at runtime.');
    setMessyTickRev((v) => v + 1);
  };

  const handleMessyCommunicate = () => {
    const m = messyRef.current!;
    m.communicateTriple('AGENT-A', 'AGENT-B', {
      subject: 'AGENT-B',
      predicate: 'EXPERIENCES',
      object: 'strain',
    });
    setMessyLog('Communicated (AGENT-B, EXPERIENCES, strain) into Agent-B private sub-universe.');
    setMessyTickRev((v) => v + 1);
  };

  const handleMessyStep = () => {
    const m = messyRef.current!;
    const res = m.stepTick();
    if (res.firedCount === 0) {
      setMessyLog(`Tick ${res.tick}: 0 rules fired (compile META-STABILIZE or communicate a matching triple first).`);
    } else {
      const desc = res.fired
        .map((e: any) => `${e.agentId}: ${e.beforeBits}→${e.afterBits} (ATO ${e.atoUsed}, ${e.realizedColor})`)
        .join(' | ');
      setMessyLog(`Tick ${res.tick}: Fired ${res.firedCount} rule(s) → ${desc}`);
    }
    setMessyTickRev((v) => v + 1);
  };

  const handleMessyReset = () => {
    messyRef.current = initMessyEngine();
    setMessyLog('Reset MESSY universe: Agent-A has strain; Agent-B sub-universe isolated.');
    setMessyTickRev((v) => v + 1);
  };

  const handleAutolingFeedback = (verdict: 'YES' | 'NO') => {
    const al = autolingRef.current!;
    const activeRules = [...al.rules.values()];
    if (activeRules.length === 0) {
      const induced = al.induceRuleFromExamples('stabilize_bond', 'water stabilizes north shell', 'fire stabilizes north shell');
      setAutolingStatus(`Re-induced ${induced.rule.id}: "${induced.rule.template}" (tentative).`);
      setMessyTickRev((v) => v + 1);
      return;
    }
    const targetRule = activeRules[0];
    const fb = al.applyInformantFeedback(targetRule.id, verdict, 'stone stabilizes north shell');
    if (fb.action === 'CONFIRMED') {
      setAutolingStatus(`Informant YES → Confirmed ${targetRule.id} (confidence ${fb.rule.confidence}).`);
    } else {
      setAutolingStatus(`Informant NO → Recycled & retracted ${fb.retractedRuleId} (recycles: ${fb.recycleCount}).`);
    }
    setMessyTickRev((v) => v + 1);
  };

  const handleStepDrift = () => {
    const snap = driftRef.current!.stepGeneration();
    setDriftRev(snap.generation);
  };

  const TABS: { id: CalcTab; label: string; icon: React.ReactNode }[] = [
    { id: 'register', label: 'Register & 64⁶ Address', icon: <Binary className="w-3.5 h-3.5" /> },
    { id: 'maya', label: 'Maya & Tzolk’in', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'chains', label: 'Chains, Promises & Reading', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'benchmarks', label: 'Hold & Benchmarks', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'multimodal', label: 'Tone/Color/Line & Register', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'klein-messy', label: 'Klein & MESSY', icon: <Layers className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#07090E] text-slate-200 overflow-hidden">
      {/* Sub-navigation bar */}
      <div className="shrink-0 border-b border-slate-800/90 bg-[#090C13] px-3 sm:px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto mobile-scroll-x max-w-full">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs rounded flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-slate-800 text-amber-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
          <HelpTip
            title="What is the Semantic Calculator?"
            body="This is the math engine under the hood of HexaSwarm. Each tab lets you poke at one part of the math directly — 6-bit DNA coordinates, Maya calendar math, causal chains, speed benchmarks, sound/color/line outputs, and Klein rule-learning."
            tryThis="Tap any tab and tap any ? icon to see what that box actually does in plain English."
          />
        </div>

        <div className="hidden xl:flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
          <span>Space 64⁶ = {state.address.spaceSizeFormatted}</span>
          <span className="text-slate-700">·</span>
          <span>Resolved {state.performance.resolvedElements} coords in {state.performance.resolveMs}ms</span>
        </div>
      </div>

      {/* Main Scrollable Workspace */}
      <div className="flex-1 min-h-0 overflow-y-auto lab-scroll p-3 sm:p-4 lg:p-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* TAB 1: REGISTER, DUAL DECOMPOSITIONS & 64^6 HIERARCHICAL ADDRESS */}
          {tab === 'register' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left: 6-Hexagram BigInt Hierarchical Coordinate */}
                <div className="lg:col-span-7 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                    <div>
                      <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>Hierarchical 6-Hexagram Coordinate</span>
                        <HelpTip
                          title="6-Hexagram Coordinate (64⁶ Address)"
                          body="Think of this like a 6-part zip code for swarm states. Each of the 6 levels holds a 6-bit pattern (0–63), giving 68.7 billion possible addresses with almost zero memory."
                          tryThis="Tap any Level box (Level 0–5), then flip the 0/1 bits right below it."
                        />
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Direct O(depth) coordinate resolution over 64⁶ = 68,719,476,736 states without enumeration.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-amber-300 tabular-nums">
                      {state.address.rawHex}
                    </span>
                  </div>

                  {/* 6 Coordinate Slots */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {state.address.coords.map((bits: number, idx: number) => {
                      const active = idx === activeLevel;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveLevel(idx)}
                          className={`rounded border p-2 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-500/70 bg-slate-800/80 text-white'
                              : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[10px] font-mono text-slate-500">Level {idx}</div>
                          <div className="font-mono text-xs font-semibold tabular-nums mt-0.5">
                            {bits.toString(2).padStart(6, '0')}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                            val {bits}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active 6-Bit Binary Register Editor */}
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">
                        Active Level {activeLevel} Register (Click any bit to apply native 1-bit delta)
                      </span>
                      <span className="font-mono text-amber-300">
                        {state.hexagram.unicode} H#{String(state.hexagram.number).padStart(2, '0')} {state.hexagram.name}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {[5, 4, 3, 2, 1, 0].map((bitIdx) => {
                        const val = (state.activeBits >> bitIdx) & 1;
                        return (
                          <button
                            key={bitIdx}
                            type="button"
                            onClick={() => handleFlipRegisterBit(bitIdx)}
                            className={`rounded border py-2 text-center font-mono transition-colors cursor-pointer ${
                              val === 1
                                ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                                : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600'
                            }`}
                          >
                            <div className="text-[10px] text-slate-500">b{bitIdx}</div>
                            <div className="text-sm font-semibold">{val}</div>
                            <div className="text-[9px]">{val ? 'YANG' : 'YIN'}</div>
                          </button>
                        );
                      })}
                    </div>

                    {calcRef.current!.lastDeltaReport && (
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                        <span className="text-emerald-400">
                          Changed: {calcRef.current!.lastDeltaReport.changedFields.join(', ')}
                        </span>
                        <span className="text-slate-400">
                          Persistent: {calcRef.current!.lastDeltaReport.persistentCount} fields · 1 native op
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Simultaneous 3+3 AND 3+2+1 Projections on SAME 6-bit Register */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                    <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-1.5">
                      <div className="font-sans text-[11px] font-medium text-sky-300">
                        3+3 Paired Trigrams (8 × 8 = 64)
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Expressive (b5..b3)</span>
                        <span className="text-slate-100">
                          {state.projection3Plus3.upperTrigram.symbol} {state.projection3Plus3.upperTrigram.name} ({state.projection3Plus3.expressive3})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Receptive (b2..b0)</span>
                        <span className="text-slate-100">
                          {state.projection3Plus3.lowerTrigram.symbol} {state.projection3Plus3.lowerTrigram.name} ({state.projection3Plus3.receptive3})
                        </span>
                      </div>
                    </div>

                    <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-1.5">
                      <div className="font-sans text-[11px] font-medium text-emerald-300">
                        3+2+1 Mixed-Resolution (8 × 4 × 2 = 64)
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Field-3 (0..7)</span>
                        <span className="text-slate-100">{state.projection3Plus2Plus1.field3}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Field-2 (0..3) / Field-1 (0..1)</span>
                        <span className="text-slate-100">
                          {state.projection3Plus2Plus1.field2} / {state.projection3Plus2Plus1.field1}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Dimension-Specific Orders, Reading vs Birth Orders & Reverse Recognition */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                      <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>Dimension-Specific Orders & Universal 64</span>
                        <HelpTip
                          title="5 Dimension Views (D1–D5)"
                          body="The exact same 6-bit pattern gets read in 5 different ways at once: King Wen order (D1), Mawangdui groups (D2), Fu Xi binary (D3), Symmetry chain (D4), and Commentary (D5)."
                        />
                      </h3>
                      <span className="font-mono text-[10px] text-slate-400">
                        Reading: {READING_ORDER.join('→')}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">
                      JUT Birth Order (distinct): {BIRTH_ORDER.join('→')}
                    </div>

                    <div className="space-y-1.5 font-mono text-[11px]">
                      {(['D1', 'D2', 'D3', 'D4', 'D5'] as const).map((dKey) => {
                        const p: any = state.dimensions.projections[dKey];
                        return (
                          <div key={dKey} className="rounded border border-slate-800/70 bg-[#07090E] px-2.5 py-1.5">
                            <div className="flex justify-between text-slate-200">
                              <span>{dKey} · {p.dimension}</span>
                              <span className="text-amber-300">{p.order}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                              {dKey === 'D1' && `King Wen #${p.index} ${p.name} · Nuc ${p.nuclearAttractor}`}
                              {dKey === 'D2' && `Mawangdui Upper Group ${p.upperGroupIndex} (${p.upperGroupTrigram}) · lower order flagged`}
                              {dKey === 'D3' && `Fu Xi ${p.binaryIndex} (${p.binaryString}) · 4×4×4 slot ${p.universalSlot}`}
                              {dKey === 'D4' && `${p.chain} · Symmetry ${(p.symmetry * 100).toFixed(0)}%`}
                              {dKey === 'D5' && p.commentary}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 16 Boolean Operation Families (2, 4, 8, and 2 unresolved) */}
                    <div className="pt-2 border-t border-slate-800/80 font-mono text-[10px] text-slate-400 space-y-1">
                      <div className="text-slate-300">16 Boolean Operator Families (2 · 4 · 8 · 2)</div>
                      <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                        <span>Constants ({BOOLEAN_OPERATION_FAMILIES.constants2.size})</span>
                        <span>·</span>
                        <span>Unary ({BOOLEAN_OPERATION_FAMILIES.unary4.size})</span>
                        <span>·</span>
                        <span>Asymmetric ({BOOLEAN_OPERATION_FAMILIES.binaryAsymmetric8.size})</span>
                        <span>·</span>
                        <span className="text-amber-300">
                          Pair ({BOOLEAN_OPERATION_FAMILIES.unresolvedPair2.size}: XOR/XNOR — placement unresolved)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Reverse Recognition (Many-to-One Ambiguity Preserved) */}
                  <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>Reverse Recognition</span>
                        <HelpTip
                          title="Reverse Recognition"
                          body="Works backwards: instead of starting from a 6-bit code, tell it what clues you observed (like '3 Yang lines') and it lists EVERY hexagram that could match instead of guessing just one."
                        />
                      </h3>
                      <span className="font-mono text-[11px] tabular-nums text-amber-300 shrink-0">
                        {reverseResult.candidateCount} candidates
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <label className="space-y-1">
                        <span className="text-slate-400">Observed Yang Lines</span>
                        <select
                          value={String(revYangFilter)}
                          onChange={(e) => setRevYangFilter(e.target.value === 'any' ? 'any' : Number(e.target.value))}
                          className="w-full rounded border border-slate-800 bg-[#07090E] px-2 py-1 text-xs text-slate-200"
                        >
                          <option value="any">Any</option>
                          {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>{n} Yang lines</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Nuclear Attractor</span>
                        <select
                          value={revAttractorFilter}
                          onChange={(e) => setRevAttractorFilter(e.target.value as any)}
                          className="w-full rounded border border-slate-800 bg-[#07090E] px-2 py-1 text-xs text-slate-200"
                        >
                          <option value="any">Any</option>
                          <option value="stable">Stable (H#1, H#2)</option>
                          <option value="alternating">Alternating (H#63, H#64)</option>
                        </select>
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-400">{reverseResult.note}</p>
                    <div className="lab-scroll max-h-24 overflow-y-auto flex flex-wrap gap-1.5 font-mono text-[10px]">
                      {reverseResult.candidates.slice(0, 16).map((c: any) => (
                        <span key={c.bits} className="rounded border border-slate-800 bg-[#07090E] px-1.5 py-0.5 text-slate-300">
                          {c.unicode} #{String(c.number).padStart(2, '0')}
                        </span>
                      ))}
                      {reverseResult.candidateCount > 16 && (
                        <span className="text-slate-500">+{reverseResult.candidateCount - 16} more</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: MAYA VIGESIMAL ARITHMETIC, LONG COUNT & TZOLK'IN CRT JUMP */}
          {tab === 'maya' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <span>Native Maya Vigesimal & Long Count Calculator</span>
                      <HelpTip
                        title="Maya Math & Calendar Clock"
                        body="HexaSwarm uses real Maya base-20 dot-and-bar counting (and the 260-day Tzolk'in cycle) as its rhythm clock so swarm motion doesn't get stuck in boring loops."
                        tryThis="Type a number and tap 'Add Vigesimal', or pick a Tzolk'in date below and tap 'Direct Jump'."
                      />
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Dot = 1 (•) · Bar = 5 (━) · Shell = 0 (◎) · Pure base-20 distinct from 18-uinal Tun Long Count.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-amber-300 tabular-nums">
                    {state.maya.elapsedDays} days
                  </span>
                </div>

                {/* Pure Base-20 Vigesimal Place-Value Display */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-1.5">
                    <div className="text-[11px] text-sky-300 font-medium">Pure Base-20 Vigesimal Places</div>
                    <div className="font-mono text-sm text-slate-100 tabular-nums">
                      {formatVigesimalNotation(state.maya.vigesimalPlaces)}
                    </div>
                    <div className="font-mono text-xs text-amber-200 tracking-wider">
                      {formatVigesimalGlyphs(state.maya.vigesimalPlaces)}
                    </div>
                  </div>

                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-1.5">
                    <div className="text-[11px] text-emerald-300 font-medium">Calendrical Tun Long Count (18 uinals = 1 tun)</div>
                    <div className="font-mono text-sm text-slate-100 tabular-nums">
                      {state.maya.longCount.notation}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                      Epoch-anchored: {resolveLongCountTzolkin(calcRef.current!.elapsedDays).tzolkin.traditionalLabel}
                    </div>
                  </div>
                </div>

                {/* Native Place-by-Place Vigesimal Addition */}
                <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">Place-by-place Add:</span>
                  <input
                    type="number"
                    min={1}
                    max={144000}
                    value={vigAddDelta}
                    onChange={(e) => setVigAddDelta(parseInt(e.target.value, 10) || 1)}
                    className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleVigesimalAdd}
                    className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 font-medium cursor-pointer"
                  >
                    Add Vigesimal
                  </button>
                  <span className="ml-auto font-mono text-[10px] text-slate-500">
                    Teeple Check 9.12.2.0.16 = {longCountCheck.toString()} days
                  </span>
                </div>

                {/* Direct O(1) Chinese Remainder Theorem Tzolk'in Jump */}
                <div className="rounded border border-slate-800/80 bg-[#07090E] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200 inline-flex items-center gap-1">
                      <span>Direct CRT Tzolk’in Jump</span>
                      <HelpTip
                        title="Instant Tzolk'in Jump"
                        body="Uses a math shortcut (Chinese Remainder Theorem) to jump straight to any 13×20 calendar day in 1 calculation instead of counting day by day."
                      />
                    </span>
                    <span className="font-mono text-amber-300">
                      Current: {state.maya.tzolkin.traditionalLabel} (c13={state.maya.tzolkin.c13}, c20={state.maya.tzolkin.c20})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={targetC13}
                      onChange={(e) => setTargetC13(Number(e.target.value))}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-200"
                    >
                      {Array.from({ length: 13 }, (_, i) => (
                        <option key={i} value={i}>{i + 1} (c13={i})</option>
                      ))}
                    </select>
                    <select
                      value={targetC20}
                      onChange={(e) => setTargetC20(Number(e.target.value))}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-200"
                    >
                      {TZOLKIN_DAY_NAMES.map((name, i) => (
                        <option key={name} value={i}>{name} (c20={i})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleCrtJump}
                      className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-medium cursor-pointer"
                    >
                      Direct Jump (O(1))
                    </button>
                  </div>
                  {lastJumpResult && (
                    <div className="font-mono text-[11px] text-emerald-400">
                      {lastJumpResult.vigesimalAddition
                        ? `Added +${lastJumpResult.added} (${lastJumpResult.carriesPerformed} carries) → ${lastJumpResult.notation} (${lastJumpResult.glyphs})`
                        : `Jumped +${lastJumpResult.deltaDays} days in 1 op → ${lastJumpResult.to.traditionalLabel} (reconstructedCausalHistory: false)`}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Venus 584-day & Dresden Eclipse 11,960-day Tables */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2 font-mono text-xs tabular-nums">
                  <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Venus Synodic Table (584d)</span>
                    <HelpTip
                      title="Venus 584-Day Cycle"
                      body="Tracks where the current day sits in the Maya 584-day Venus cycle (Morning Star, Hidden, Evening Star) — another long rhythm wave available to swarms."
                    />
                  </h3>
                  <div className="flex justify-between text-slate-400">
                    <span>Active Station</span>
                    <span className="text-amber-300">{venus.stationName}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Day in Station / 584d</span>
                    <span className="text-slate-200">
                      {venus.dayInStation}/{venus.stationDuration} · {venus.dayInSynodic584}/584
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Grand Round (65×584 = 37,960d)</span>
                    <span className="text-slate-200">{venus.dayInGrandRound37960} / 37,960</span>
                  </div>
                  <p className="font-sans text-[10px] text-slate-500 pt-1">
                    Teeple correction schedule status: explicitly open in UR-08 (not hardcoded).
                  </p>
                </div>

                <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2 font-mono text-xs tabular-nums">
                  <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Dresden Eclipse Table (11,960d)</span>
                    <HelpTip
                      title="Dresden Eclipse Table"
                      body="Computes the 405-moon Maya eclipse warning calendar for the active day counter."
                    />
                  </h3>
                  <div className="flex justify-between text-slate-400">
                    <span>Day in Table (46 × 260)</span>
                    <span className="text-slate-200">{eclipse.dayInTable11960} / 11,960</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Approx Completed Moons</span>
                    <span className="text-slate-200">{eclipse.approxCompletedMoons} / 405</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>177-Day Semester Warning</span>
                    <span className={eclipse.inEclipseWarningWindow ? 'text-amber-300' : 'text-slate-400'}>
                      {eclipse.inEclipseWarningWindow ? 'In Warning Window' : `Day ${eclipse.remInSemester177}/177`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TRACE-BACK SELECTION, DUAL MEMORY & STRUCTURAL SEMANTIC READING */}
          {tab === 'chains' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Meeting of Causal Chains & Dual Knowing Records */}
              <div className="lg:col-span-6 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Trace-Back Selection & Memory</span>
                    <HelpTip
                      title="Trace-Back & Promise Binding"
                      body="Tests what happens when two swarm units bump into each other. They only link up if one makes an offer (+b) that the other accepts (-b) AND both have a real history trail (provenance)."
                      tryThis="Tap 'Meet Chains' with Compatible Encounter selected, then try 'No Provenance' to see it safely refuse."
                    />
                  </h2>
                  <div className="flex gap-1 text-[11px]">
                    {[
                      { id: SELECTION_MODES.TRACEBACK, label: 'Trace-Back' },
                      { id: SELECTION_MODES.WEIGHTED_RANDOM, label: 'Random Baseline' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectionMode(m.id)}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          selectionMode === m.id ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Encounter Controls */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={encounterType}
                    onChange={(e) => setEncounterType(e.target.value as any)}
                    className="flex-1 min-w-[180px] rounded border border-slate-800 bg-[#07090E] px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <option value="compatible">Compatible Encounter (+b / -b Promise Overlap)</option>
                    <option value="offer-only">Offer Without Compatible Acceptance (Inert Check)</option>
                    <option value="no-provenance">Shared Address Only · No Provenance (Inert Check)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleRunEncounter}
                    className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Meet Chains</span>
                  </button>
                </div>

                {/* Selection Outcome / Echo / Unresolved Status */}
                {lastSelectionOutcome && (
                  <div className="rounded border border-slate-800 bg-[#07090E] p-3 font-mono text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Resolution Status</span>
                      <span className={lastSelectionOutcome.status === 'resolved' ? 'text-emerald-400' : 'text-amber-300'}>
                        {lastSelectionOutcome.status.toUpperCase()} · {lastSelectionOutcome.reason}
                      </span>
                    </div>
                    {lastSelectionOutcome.binding && (
                      <div className="text-sky-300 break-all">{lastSelectionOutcome.binding.notation}</div>
                    )}
                    {lastSelectionOutcome.echo && (
                      <div className="text-slate-300">{lastSelectionOutcome.echo.basis}</div>
                    )}
                    {lastSelectionOutcome.missingInformation && (
                      <div className="text-amber-200/90 font-sans text-[11px]">
                        {lastSelectionOutcome.missingInformation}
                      </div>
                    )}
                  </div>
                )}

                {/* Occupied Record vs Completed Record */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px] tabular-nums">
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1">
                    <div className="font-sans text-[11px] font-medium text-sky-300">Occupied Record (Present)</div>
                    <div className="text-slate-200">
                      {unitSummary.occupied.hexagramUnicode} #{unitSummary.occupied.hexagramNumber} {unitSummary.occupied.hexagramName}
                    </div>
                    <div className="text-slate-400 text-[10px] truncate">{unitSummary.occupied.address}</div>
                    <div className="text-slate-400 text-[10px]">
                      Active Bindings: {unitSummary.occupied.activeBindingsCount}
                    </div>
                  </div>

                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1">
                    <div className="font-sans text-[11px] font-medium text-emerald-300">Completed Record (Elapsed)</div>
                    <div className="text-slate-200">
                      Elapsed: {unitSummary.completed.elapsedCount} ({unitSummary.completed.elapsedGlyphs})
                    </div>
                    <div className="text-slate-400 text-[10px]">
                      Tzolk’in: {unitSummary.completed.tzolkin.traditionalLabel} · Promoted Nodes: {unitSummary.completed.promotedChannelsCount}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleTraceBackZero}
                    className="px-2.5 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Trace-Back to Zero</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePromoteChannel}
                    className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 cursor-pointer"
                  >
                    Promote Channel → Node
                  </button>
                </div>

                {lastTraceBack && (
                  <div className="rounded border border-slate-800 bg-[#07090E] p-2.5 font-mono text-[10px] text-slate-300">
                    Reversed {lastTraceBack.stepsReversed} step(s) · Reached Zero Point:{' '}
                    <span className={lastTraceBack.reachedZeroPoint ? 'text-emerald-400' : 'text-rose-400'}>
                      {String(lastTraceBack.reachedZeroPoint)}
                    </span>{' '}
                    (zero bits={lastTraceBack.zeroPointBits})
                  </div>
                )}
              </div>

              {/* Right: Mark Burgess Structural Semantic Reading */}
              <div className="lg:col-span-6 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Structural Semantic Reader</span>
                    <HelpTip
                      title="Structural Semantic Reader"
                      body="Breaks any sentences you type into a graph of connected ideas (clauses, tokens, and repeated concepts) — without using an LLM."
                      tryThis="Edit the sentences in the box and watch the counts update live."
                    />
                  </h2>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={capSensitive}
                      onChange={(e) => setCapSensitive(e.target.checked)}
                    />
                    <span>Cap-Sensitive (Exp.)</span>
                  </label>
                </div>

                <textarea
                  rows={3}
                  value={semanticText}
                  onChange={(e) => setSemanticText(e.target.value)}
                  className="w-full rounded border border-slate-800 bg-[#07090E] p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />

                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-2">
                    <div className="text-[10px] text-slate-500">Clauses / Tokens</div>
                    <div className="text-slate-100">{semanticGraph.clauseCount} / {semanticGraph.tokenCount}</div>
                  </div>
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-2">
                    <div className="text-[10px] text-slate-500">Interior / Exterior</div>
                    <div className="text-slate-100">{semanticGraph.interiorEdges} / {semanticGraph.exteriorEdges}</div>
                  </div>
                  <div className="rounded border border-slate-800/80 bg-[#07090E] p-2">
                    <div className="text-[10px] text-slate-500">Repeated Concepts</div>
                    <div className="text-amber-300">{semanticGraph.repeatedPatterns.length}</div>
                  </div>
                </div>

                <div className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1 font-mono text-[10px] text-slate-300">
                  <div className="text-slate-400">Inverse Traversal Verification (TOK-1 ← inverse):</div>
                  {semanticGraph.traverseInverse('TOK-1').map((tr: any, i: number) => (
                    <div key={i}>
                      {tr.from} —[<span className="text-sky-300">{tr.relation}</span>]→ {tr.to} (orig: {tr.originalRelation}, reversedCausation: false)
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RETURN HOLD & NATIVE-SCALE BENCHMARKS */}
          {tab === 'benchmarks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Executable Empirical Benchmarks</span>
                    <HelpTip
                      title="Speed & Anti-Loop Benchmarks"
                      body="Runs 20,000 real simulated moves right on your device to prove two things: (1) damping cuts down repetitive back-and-forth jitter, and (2) the 64⁶ BigInt math handles billions of states using just a few dozen bytes of RAM."
                      tryThis="Tap 'Run Benchmarks Now' to run a live stress test on your phone or computer."
                    />
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Measures actual execution in your browser — comparing No Damping, Fixed, Tzolk’in w/(1+r), and Experimental Bar-and-Dot Hold.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRunBenchmarks}
                  className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-medium cursor-pointer"
                >
                  Run Benchmarks Now
                </button>
              </div>

              {dampingBench && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
                  {Object.values(dampingBench).map((b: any) => (
                    <div key={b.mode} className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 space-y-1.5">
                      <div className="font-sans text-xs font-semibold text-amber-300">{b.mode}</div>
                      <div className="flex justify-between text-slate-400">
                        <span>Back & Forth</span>
                        <span className="text-slate-100">{b.backAndForthPct}%</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>New States / Move</span>
                        <span className="text-emerald-400">{b.newStatesPerMovePct}%</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>20,000 Moves Time</span>
                        <span className="text-slate-200">{b.durationMs}ms</span>
                      </div>
                      {b.sampleEndHoldGlyph && (
                        <div className="text-[11px] text-sky-300 pt-1 border-t border-slate-800">
                          End Hold: {b.sampleEndHoldGlyph}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {scaleBench && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs tabular-nums">
                  <div className="rounded border border-emerald-500/40 bg-[#0B0F17] p-4 space-y-1.5">
                    <div className="font-sans text-xs font-semibold text-emerald-300">
                      Native BigInt Calculator (Depth 6: 64⁶)
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Possibility Space</span>
                      <span className="text-slate-100">{scaleBench.nativeDepth6.spaceSize}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Allocated RAM Estimate</span>
                      <span className="text-emerald-400">{scaleBench.nativeDepth6.allocatedBytesEstimate} bytes</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>{scaleBench.iterations} Native Deltas + Decodes</span>
                      <span className="text-slate-100">{scaleBench.nativeDepth6.totalMs}ms</span>
                    </div>
                  </div>

                  <div className="rounded border border-slate-800 bg-[#0B0F17] p-4 space-y-1.5">
                    <div className="font-sans text-xs font-semibold text-slate-300">
                      Flattened Baseline (Depth 3: 64³)
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Possibility Space</span>
                      <span className="text-slate-300">262,144 (64³)</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Allocated RAM</span>
                      <span className="text-amber-300">{scaleBench.flattenedDepth3Baseline.allocatedBytesEstimate.toLocaleString()} bytes</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Alloc + Seek Total</span>
                      <span className="text-slate-200">{scaleBench.flattenedDepth3Baseline.totalMs}ms</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MULTIMODAL PROJECTIONS (TONE / COLOR / LINE) & UNRESOLVED RESEARCH REGISTER */}
          {tab === 'multimodal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Tone Projection + Web Audio */}
                <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1">
                      <span>Tone (Acoustic)</span>
                      <HelpTip
                        title="Sound Projection"
                        body="Turns the current 6-bit pattern into a real musical frequency, waveform, and beat you can hear with Web Audio."
                        tryThis="Tap 'Play Tone', slide Tone Channel, and tap again."
                      />
                    </h3>
                    <button
                      type="button"
                      onClick={handlePlayTone}
                      className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Play Tone</span>
                    </button>
                  </div>
                  <div className="font-mono text-[11px] tabular-nums space-y-1 text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fundamental / Harmonic</span>
                      <span>{multimodal.tone.frequencyHz} Hz / {multimodal.tone.harmonicHz} Hz</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Waveform / Tempo</span>
                      <span>{multimodal.tone.waveform} · {multimodal.tone.tempoBpm} BPM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">6-Line Pulse</span>
                      <span className="text-amber-300">{multimodal.tone.rhythmString}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-400">Tone Channel (1..6)</span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={toneParam}
                      onChange={(e) => setToneParam(Number(e.target.value))}
                      className="w-28 lab-slider"
                    />
                  </div>
                  {audioStatus && <div className="text-[10px] font-mono text-emerald-400">{audioStatus}</div>}
                </div>

                {/* Color Projection (Offered +b vs Reception -b -> Realized R) */}
                <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                  <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1">
                    <span>Color (Offer +b · Accept -b · Realized R)</span>
                    <HelpTip
                      title="Color Mixing by Observer"
                      body="Shows how color isn't fixed: the sender offers a color (+b), the viewer's filter receives it (-b), and Realized R is the final color you actually see."
                    />
                  </h3>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                    <div>
                      <div className="h-10 rounded border border-slate-700" style={{ backgroundColor: multimodal.color.sourceOffered.hex }} />
                      <div className="mt-1 text-slate-400">Offer +b</div>
                      <div className="text-slate-200">{multimodal.color.sourceOffered.hex}</div>
                    </div>
                    <div>
                      <div className="h-10 rounded border border-slate-700" style={{ backgroundColor: multimodal.color.observerReception.hex }} />
                      <div className="mt-1 text-slate-400">Accept -b</div>
                      <div className="text-slate-200">{multimodal.color.observerReception.hex}</div>
                    </div>
                    <div>
                      <div className="h-10 rounded border border-amber-500/60" style={{ backgroundColor: multimodal.color.realizedCondition.hex }} />
                      <div className="mt-1 text-amber-300">Realized R</div>
                      <div className="text-slate-100">{multimodal.color.realizedCondition.hex}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-400">Color Channel ({colorChannel})</span>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={colorChannel}
                      onChange={(e) => setColorChannel(Number(e.target.value))}
                      className="w-28 lab-slider"
                    />
                  </div>
                </div>

                {/* Line Chain Regenerated Geometry + Native Delta Video Frame */}
                <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1">
                      <span>Line Topology & Delta Frame</span>
                      <HelpTip
                        title="Line Shape & Delta Frames"
                        body="Draws the 6-bit DNA as a 2D line shape and tests 'delta updates' — moving an object only updates its position without wasting work redrawing its color or shape."
                      />
                    </h3>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {multimodal.line.edgeCount} edges · {multimodal.line.closedBoundary ? 'Closed' : 'Open'}
                    </span>
                  </div>
                  <svg viewBox="-1.6 -1.6 3.2 3.2" className="w-full h-24 rounded border border-slate-800 bg-[#07090E]">
                    <polyline
                      fill="none"
                      stroke={multimodal.color.realizedCondition.hex}
                      strokeWidth="0.06"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={multimodal.line.vertices2D.map((v: number[]) => `${v[0]},${-v[1]}`).join(' ')}
                    />
                    {multimodal.line.vertices2D.map((v: number[], i: number) => (
                      <circle key={i} cx={v[0]} cy={-v[1]} r="0.07" fill="#f8fafc" />
                    ))}
                  </svg>
                  <div className="flex gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleStepDeltaFrame(false)}
                      className="flex-1 py-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      Move Only
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDeltaFrame(true)}
                      className="flex-1 py-1.5 rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 cursor-pointer"
                    >
                      Flip 1 Bit (Delta)
                    </button>
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Frame t{deltaFrameLog.frame.tick} · Changed [{deltaFrameLog.changedKeys.join(', ')}] · Persistent [{deltaFrameLog.persistentKeys.join(', ')}]
                  </div>
                </div>
              </div>

              {/* Formal Unresolved Research Register (Section 23) & Workspace Audit */}
              <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <h3 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                    <span>Open Research Register ({UNRESOLVED_RESEARCH_REGISTER.length} Items)</span>
                    <HelpTip
                      title="Open Research Register"
                      body="A transparency checklist of open math/theory questions that aren't pretending to be solved yet, plus the original academic papers this app's mechanics come from."
                    />
                  </h3>
                  <span className="font-mono text-[10px] text-slate-400">
                    Audit: {WORKSPACE_AUDIT_NOTE.auditDate}
                  </span>
                </div>
                <p className="text-[11px] text-amber-200/80 leading-relaxed">
                  {WORKSPACE_AUDIT_NOTE.note}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  {UNRESOLVED_RESEARCH_REGISTER.map((item) => (
                    <div key={item.id} className="rounded border border-slate-800/80 bg-[#07090E] p-2.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-amber-300 font-semibold">{item.id}</span>
                        <span className="text-slate-400">{item.sourceDistinction} · {item.status}</span>
                      </div>
                      <div className="font-medium text-slate-200 mt-0.5">{item.title}</div>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{item.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[10px] text-slate-400">
                  {SOURCE_REFERENCES.map((src) => (
                    <div key={src.work} className="rounded border border-slate-800/60 bg-[#07090E] p-2">
                      <div className="text-slate-200 font-medium">{src.author} — {src.work}</div>
                      <div className="mt-0.5 leading-snug">{src.operationalUse}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SHELDON KLEIN COMPOSABLE PRIMITIVES & MESSY SIMULATION */}
          {tab === 'klein-messy' && (
            <div className="space-y-4">
              {/* Row 1: 4-Way Compositional Distinction + Eight-House I Ching ATO Algebra */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 4-Way Compositional Engine */}
                <div className="lg:col-span-6 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                    <div>
                      <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>4-Way Compositional Modes</span>
                        <HelpTip
                          title="4 Ways to Remix a Pattern"
                          body="Separates 4 distinct actions: Reproduction (exact copy), Paraphrasing (same structure, different surface style), Transformation (flip selected bits), and Novel Composition (blend two transforms into something brand-new)."
                          tryThis="Tap the 4 mode buttons below and watch the color, sound, and bits shift."
                        />
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Active Register {state.activeBits.toString(2).padStart(6, '0')} — separates copy, paraphrase, transform, and novel blend.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => playToneProjection(compositionalResult.modalities.tone, 0.7)}
                      className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Play Tone</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                    {(
                      [
                        { id: 'reproduction', label: 'Reproduction' },
                        { id: 'paraphrasing', label: 'Paraphrasing' },
                        { id: 'transformation', label: 'Transformation' },
                        { id: 'novel-composition', label: 'Novel Comp.' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCompMode(m.id)}
                        className={`px-2 py-1.5 rounded border text-center cursor-pointer transition-colors ${
                          compMode === m.id
                            ? 'border-amber-500/70 bg-slate-800 text-amber-300 font-medium'
                            : 'border-slate-800 bg-[#07090E] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded border border-slate-800 bg-[#07090E] p-3 font-mono text-[11px] tabular-nums space-y-1.5">
                    <div className="text-sky-300 font-sans text-xs font-medium">{compositionalResult.label}</div>
                    <div className="flex justify-between text-slate-400">
                      <span>Source → Result Register</span>
                      <span className="text-slate-100">
                        {compositionalResult.sourceBits.toString(2).padStart(6, '0')} ({compositionalResult.sourceBits}) →{' '}
                        {compositionalResult.resultBits.toString(2).padStart(6, '0')} ({compositionalResult.resultBits})
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>ATO Mask (1=preserve, 0=invert)</span>
                      <span className="text-amber-300">{compositionalResult.atoBits} · Δlines={compositionalResult.lineChanges}</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Realized Color & Tone</span>
                      <span className="flex items-center gap-2 text-slate-100">
                        <span
                          className="inline-block w-3.5 h-3.5 rounded-sm border border-slate-600"
                          style={{ backgroundColor: compositionalResult.modalities.color.realizedCondition.hex }}
                        />
                        {compositionalResult.modalities.color.realizedCondition.hex} · {compositionalResult.modalities.tone.frequencyHz} Hz
                      </span>
                    </div>
                    {compositionalResult.surfaceDelta && (
                      <div className="text-emerald-400 text-[10px] pt-1 border-t border-slate-800/80">
                        Dependency Path Preserved: {String(compositionalResult.dependencyPreserved)} · Style Shift:{' '}
                        {compositionalResult.surfaceDelta.colorBefore} → {compositionalResult.surfaceDelta.colorAfter}
                      </div>
                    )}
                    {compositionalResult.parentATOs && (
                      <div className="text-emerald-400 text-[10px] pt-1 border-t border-slate-800/80">
                        Parent ATOs: {compositionalResult.parentATOs[0]} ≡ {compositionalResult.parentATOs[1]} = {compositionalResult.atoBits} · Novel:{' '}
                        {String(compositionalResult.novelToSingleSources)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Klein 1983 Eight-House I Ching ATO Algebra */}
                <div className="lg:col-span-6 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                    <div>
                      <h2 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>Eight-House I Ching ATO Matrix</span>
                        <HelpTip
                          title="Eight-House ATO Matrix"
                          body="The 64 hexagrams split neatly into 8 families ('Houses') of 8 rows each. Pick any two Houses and this computes the single 6-bit mask α that converts every row of the first family into the second."
                        />
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        One strong-equivalence operator α maps all 8 rows of Source House to Target House.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-emerald-400">
                      α = {houseMatrixResult.operatorBits} ({houseMatrixResult.allValid ? '8/8 Exact' : 'Mismatch'})
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <select
                      value={sourceHouseId}
                      onChange={(e) => setSourceHouseId(e.target.value)}
                      className="rounded border border-slate-800 bg-[#07090E] px-2.5 py-1.5 text-slate-200"
                    >
                      {KLEIN_EIGHT_HOUSES.map((h: any) => (
                        <option key={h.id} value={h.id}>
                          From {h.name} ({h.base})
                        </option>
                      ))}
                    </select>
                    <select
                      value={targetHouseId}
                      onChange={(e) => setTargetHouseId(e.target.value)}
                      className="rounded border border-slate-800 bg-[#07090E] px-2.5 py-1.5 text-slate-200"
                    >
                      {KLEIN_EIGHT_HOUSES.map((h: any) => (
                        <option key={h.id} value={h.id}>
                          To {h.name} ({h.base})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px] tabular-nums">
                    {houseMatrixResult.products.map((row: any) => (
                      <div key={row.row} className="rounded border border-slate-800/80 bg-[#07090E] p-1.5">
                        <div className="text-slate-500">Row {row.row}</div>
                        <div className="text-slate-300">{row.sourceBits}</div>
                        <div className="text-emerald-400">→ {row.resultBits}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 2: MESSY Runtime Meta-Compiler & Private Sub-Universes + AUTOLING + Diachronic Drift */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* MESSY TR #272 Private Sub-Universes & Runtime Meta-Compiler */}
                <div className="lg:col-span-6 rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                        <span>MESSY Meta-Compiler & Private Sub-Universes</span>
                        <HelpTip
                          title="MESSY Agents & Private Worlds"
                          body="Each agent only knows what's in its own private memory — Agent-A feels 'strain', Agent-B doesn't. Step 1 turns a rule into live code, Step 2 runs a tick so only Agent-A reacts, and Step 3 lets A tell B so B reacts next."
                          tryThis="Tap buttons 1 → 2 → 3 → 2 in order to watch the message travel from Agent-A to Agent-B."
                        />
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Triples compile into live executable rules; agents act strictly on their private sub-universe.
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                      Tick {messyRef.current!.tick} · Rules {messyRef.current!.compiledRules.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={handleMessyMetaCompile}
                      className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-medium cursor-pointer"
                    >
                      1. Meta-Compile Rule
                    </button>
                    <button
                      type="button"
                      onClick={handleMessyStep}
                      className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                    >
                      2. Step MESSY Tick
                    </button>
                    <button
                      type="button"
                      onClick={handleMessyCommunicate}
                      className="px-2.5 py-1.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 cursor-pointer"
                    >
                      3. Communicate A→B
                    </button>
                    <button
                      type="button"
                      onClick={handleMessyReset}
                      className="px-2.5 py-1.5 rounded border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="rounded border border-slate-800 bg-[#07090E] p-2.5 font-mono text-[10px] text-emerald-300">
                    {messyLog}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px] tabular-nums">
                    {['AGENT-A', 'AGENT-B'].map((aid) => {
                      const ag = messyRef.current!.agents.get(aid);
                      const sum = ag.subUniverse.summarize();
                      const activeTriples = ag.subUniverse.queryActive();
                      return (
                        <div key={aid} className="rounded border border-slate-800/80 bg-[#07090E] p-2.5 space-y-1">
                          <div className="flex justify-between text-slate-200 font-semibold">
                            <span>{aid}</span>
                            <span className="text-amber-300">{ag.bits.toString(2).padStart(6, '0')}</span>
                          </div>
                          <div className="text-slate-400">
                            Active (Occupied): {sum.activeCount} · Ended (Completed): {sum.completedCount}
                          </div>
                          <div className="text-slate-500 truncate">
                            {activeTriples.map((t: any) => `${t.predicate}:${t.object}`).join(' · ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Klein 1968 AUTOLING + Diseminer & Klein 1966 Diachronic Drift */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                      <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1">
                        <span>AUTOLING Informant Loop & Diseminer</span>
                        <HelpTip
                          title="AUTOLING Teacher Feedback"
                          body="Classic non-neural grammar learning! The system guesses a language rule from examples; tap YES to confirm it or NO to force it to throw the rule out and try again."
                        />
                      </h3>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        Recycles: {autolingRef.current!.recycleCount} · Active Rules: {autolingRef.current!.rules.size}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-200 bg-[#07090E] rounded border border-slate-800 p-2">
                      {autolingStatus}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleAutolingFeedback('YES')}
                        className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 cursor-pointer"
                      >
                        Informant YES (Confirm)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAutolingFeedback('NO')}
                        className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 cursor-pointer"
                      >
                        Informant NO (Recycle)
                      </button>
                      <span className="sm:ml-auto font-mono text-[10px] text-slate-400">
                        Diseminer cos(water, fire) = {diseminerRef.current!.similarity('water', 'fire')}
                      </span>
                    </div>
                  </div>

                  <div className="rounded border border-slate-800 bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                      <h3 className="font-display text-xs font-semibold text-slate-100 flex items-center gap-1">
                        <span>Multi-Agent Diachronic Rule Drift</span>
                        <HelpTip
                          title="Generational Rule Drift"
                          body="Simulates how rules naturally shift over generations when agents copy and tweak each other — like how accents and slang evolve over time."
                          tryThis="Tap 'Step Generation' a few times and watch the rule percentages drift."
                        />
                      </h3>
                      <button
                        type="button"
                        onClick={handleStepDrift}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-medium cursor-pointer"
                      >
                        Step Generation (G{driftRev})
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono text-[10px] tabular-nums">
                      {Object.entries(driftRef.current!.history[driftRef.current!.history.length - 1].avgWeights).map(
                        ([ruleKey, weight]: [string, any]) => (
                          <div key={ruleKey} className="rounded border border-slate-800/80 bg-[#07090E] p-2">
                            <div className="text-slate-400 truncate">{ruleKey}</div>
                            <div className="text-amber-300 text-xs font-semibold mt-0.5">
                              {(Number(weight) * 100).toFixed(1)}%
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
