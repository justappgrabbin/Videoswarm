import React from 'react';
import { History, Play, RotateCcw, Save, Search, Trash2, X } from 'lucide-react';
import type { MemoryMatchItem } from '../engine/types';

interface MemoryDrawerProps {
  episodes: any[];
  recognition: {
    liveCondition: any;
    matches: MemoryMatchItem[];
    bestMatch: MemoryMatchItem | null;
  } | null;
  recalledEpisode: any | null;
  onCaptureEpisode: () => void;
  onRefreshRecognition: () => void;
  onRecallEpisode: (episodeId: string) => void;
  onRegenerateExact: (episodeId: string) => void;
  onRegenerateCausalReplay: (episodeId: string) => void;
  onDeleteEpisode: (episodeId: string) => void;
  onClose: () => void;
}

export const MemoryDrawer: React.FC<MemoryDrawerProps> = ({
  episodes,
  recognition,
  recalledEpisode,
  onCaptureEpisode,
  onRefreshRecognition,
  onRecallEpisode,
  onRegenerateExact,
  onRegenerateCausalReplay,
  onDeleteEpisode,
  onClose,
}) => {
  const scoreById = new Map<string, MemoryMatchItem>();
  if (recognition?.matches) {
    for (const m of recognition.matches) {
      scoreById.set(m.episodeId, m);
    }
  }

  return (
    <div className="mt-3 rounded border border-slate-800 bg-[#07090E] p-3">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <History className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-display font-semibold text-slate-100">
            Level 1 Dual Memory · State & Causal Regeneration
          </span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {episodes.length} stored
          </span>
          {recognition?.bestMatch && (
            <>
              <span className="text-slate-600">·</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  recognition.bestMatch.recognized ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                Top Match: {recognition.bestMatch.episodeId} ({Math.round(recognition.bestMatch.score * 100)}%)
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCaptureEpisode}
            className="px-2.5 py-1 text-[11px] font-medium rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3 h-3" />
            <span>Save Episode</span>
          </button>
          <button
            type="button"
            onClick={onRefreshRecognition}
            className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3 h-3" />
            <span>Recognize</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
            aria-label="Close memory panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {episodes.length === 0 ? (
        <div className="py-4 text-center text-[11px] text-slate-400">
          No episodes captured yet. Save an episode to preserve State Memory (Genotype, Phenotype, landed history) and
          Causal Memory (conditions, async ticks, replayable interventions).
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-[11px]">
          {/* Left: Stored Episodes & Live Condition Recognition */}
          <div className="lg:col-span-5 lab-scroll max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {episodes.map((ep) => {
              const match = scoreById.get(ep.id);
              const isSelected = recalledEpisode?.id === ep.id;
              return (
                <div
                  key={ep.id}
                  className={`rounded border px-2.5 py-2 transition-colors ${
                    isSelected
                      ? 'border-amber-500/60 bg-slate-900/90'
                      : 'border-slate-800/80 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onRecallEpisode(ep.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <span className="text-amber-300 font-semibold shrink-0">{ep.id}</span>
                        <span className="text-slate-200 truncate">{ep.label}</span>
                      </div>
                    </button>

                    {match && (
                      <span
                        className={`font-mono tabular-nums text-[10px] shrink-0 ${
                          match.recognized ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {Math.round(match.score * 100)}%
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-slate-500 tabular-nums">
                    <span>{ep.stateMemory.nodeCount} nodes</span>
                    <span>·</span>
                    <span>{ep.causalMemory.developedTicks}t</span>
                    <span>·</span>
                    <span>{ep.causalMemory.interventions.length} ops</span>
                    <span>·</span>
                    <span>{ep.condition.geometricExpression}</span>
                  </div>

                  {match && match.reasons.length > 0 && (
                    <div className="mt-1 text-[10px] text-slate-400 truncate">
                      {match.reasons.slice(0, 2).join(' · ')}
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRecallEpisode(ep.id)}
                      className="px-2 py-0.5 rounded border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-[10px] text-slate-200 cursor-pointer"
                    >
                      Recall
                    </button>
                    <button
                      type="button"
                      onClick={() => onRegenerateExact(ep.id)}
                      className="px-2 py-0.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-[10px] text-sky-200 flex items-center gap-1 cursor-pointer"
                      title="Restore exact State Memory (Genotype + Phenotype + Landed History)"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Exact State</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRegenerateCausalReplay(ep.id)}
                      className="px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-[10px] text-emerald-200 flex items-center gap-1 cursor-pointer"
                      title="Regenerate from Depth-0 primitive seed by replaying recorded conditions and causal operations"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Causal Replay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEpisode(ep.id)}
                      className="ml-auto p-0.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                      title="Delete memory episode"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Recalled Episode Split View (State Memory vs Causal Memory) */}
          <div className="lg:col-span-7 rounded border border-slate-800/80 bg-slate-950/70 p-2.5 lab-scroll max-h-56 overflow-y-auto">
            {recalledEpisode ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800/70">
                  <div className="font-mono text-[11px] text-slate-200">
                    <span className="text-amber-300 font-semibold mr-1.5">{recalledEpisode.id}</span>
                    {recalledEpisode.label}
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">
                    Seed {recalledEpisode.causalMemory.originSeed} · Cycles {recalledEpisode.condition.cycleFingerprint}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {/* State Memory Column */}
                  <div className="space-y-1 font-mono text-[10px] tabular-nums">
                    <div className="font-sans text-[11px] font-medium text-sky-300">
                      State Memory · What Exists
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Nodes / Bonds</span>
                      <span className="text-slate-200">
                        {recalledEpisode.stateMemory.nodeCount} / {recalledEpisode.stateMemory.activeBonds}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Genotype Cadences</span>
                      <span className="text-slate-200">
                        [{recalledEpisode.stateMemory.genotypeSummary.cadences.join(', ')}]t
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Unique Hexagrams</span>
                      <span className="text-slate-200">
                        {recalledEpisode.stateMemory.genotypeSummary.uniqueHexagrams}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Phenotype Tick / Strain</span>
                      <span className="text-slate-200">
                        t{recalledEpisode.stateMemory.phenotypeSummary.tick} ·{' '}
                        {Math.round(recalledEpisode.stateMemory.phenotypeSummary.avgStrain * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Nuclear Core</span>
                      <span className="text-slate-200">
                        H#{recalledEpisode.condition.rootNumber}→N#{recalledEpisode.condition.nuclear1Number}→
                        {recalledEpisode.condition.nuclear2Number} ({recalledEpisode.condition.attractorClass})
                      </span>
                    </div>
                  </div>

                  {/* Causal Memory Column */}
                  <div className="space-y-1 font-mono text-[10px] tabular-nums">
                    <div className="font-sans text-[11px] font-medium text-emerald-300">
                      Causal Memory · How Produced
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Archetype / Geometry</span>
                      <span className="text-slate-200 truncate ml-2">
                        {recalledEpisode.causalMemory.targetId} · {recalledEpisode.condition.geometricExpression}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Replayable Ops</span>
                      <span className="text-slate-200">
                        {recalledEpisode.causalMemory.interventions.length} interventions
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Recorded Events</span>
                      <span className="text-slate-200">
                        {recalledEpisode.causalMemory.causalChain.length} causal links
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Cycle Round LCM</span>
                      <span className="text-slate-200">{recalledEpisode.condition.roundPeriod}t</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Pheno→Geno / Repairs</span>
                      <span className="text-slate-200">
                        {recalledEpisode.stateMemory.phenotypeSummary.feedbackEvents} /{' '}
                        {recalledEpisode.stateMemory.phenotypeSummary.repairsCompleted}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Asynchronous Causal Chain Preview */}
                {recalledEpisode.causalMemory.causalChain.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-800/70">
                    <div className="text-[10px] text-slate-400 mb-1">
                      Recent Asynchronous Causal Chain (Phenotype tP vs Genotype tG)
                    </div>
                    <div className="space-y-0.5 font-mono text-[10px] text-slate-400 max-h-20 overflow-y-auto lab-scroll">
                      {recalledEpisode.causalMemory.causalChain.slice(-6).reverse().map((ev: any) => (
                        <div key={ev.causalId} className="truncate">
                          <span className="text-slate-500">
                            tP{ev.phenotypeTick}/tG{ev.genotypeTick} (Δ{ev.cadenceDelta})
                          </span>{' '}
                          <span className="text-sky-400">{ev.operation}</span>{' '}
                          <span className="text-slate-300">{ev.outcome}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-[11px] text-slate-500">
                Select Recall on any stored episode to inspect its separated State Memory and Causal Memory.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
