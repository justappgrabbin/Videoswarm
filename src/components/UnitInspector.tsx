import React from 'react';
import { DIMENSIONS, DIMENSION_LIST } from '../engine/swarmEngine.js';
import type { DimensionId, SwarmUnit } from '../engine/types';

interface UnitInspectorProps {
  unit: SwarmUnit | null;
  sampleUnits: SwarmUnit[];
  onFlipLine: (unitId: string, lineIndex: number) => void;
  onSelectUnit: (unitId: string) => void;
}

export const UnitInspector: React.FC<UnitInspectorProps> = ({
  unit,
  sampleUnits,
  onFlipLine,
  onSelectUnit,
}) => {
  if (!unit) {
    return (
      <aside className="w-full lg:w-[344px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800/90 bg-[#0B0F17] p-4 flex flex-col justify-center items-center text-sm text-slate-400">
        Click any swarm unit on the canvas to inspect its dual genotype-phenotype pair.
      </aside>
    );
  }

  const dim = DIMENSIONS[unit.dimensionId];
  const hex = unit.genotype.hexagram;
  const relating = unit.genotype.relatingHexagram;
  const pheno = unit.phenotype;
  const hasChanging = unit.genotype.changingMask !== 0;

  // Render lines top (line 6, index 5) down to bottom (line 1, index 0)
  const lineIndicesTopDown = [5, 4, 3, 2, 1, 0];

  return (
    <aside className="w-full lg:w-[344px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800/90 bg-[#0B0F17] flex flex-col overflow-y-auto lab-scroll">
      {/* Header & State Space Address */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-100 tracking-tight">
            Dual-Pair Unit Inspector
          </h2>
          <span
            className="text-xs font-medium whitespace-nowrap"
            style={{ color: dim.colorHex }}
          >
            {dim.name} {dim.arrow}
          </span>
        </div>

        <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
          <span>{dim.directionLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Marker: {dim.markerRule}</span>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-800/70">
          <div className="text-[11px] text-slate-400 mb-1">State Space Address</div>
          <div className="font-mono tabular-nums text-xs text-amber-200 bg-[#07090E] border border-slate-800 px-2.5 py-1.5 rounded select-all truncate">
            {unit.address}
          </div>
        </div>
      </div>

      {/* Dual Pair Part 1: Genotype (Expression of Actions via I Ching) */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h3 className="text-xs font-semibold text-slate-200">
            Genotype · I Ching Actions
          </h3>
          <span className="text-[11px] text-slate-400">
            Click line to flip
          </span>
        </div>

        <div className="flex items-start gap-4">
          {/* Interactive 6-Line Hexagram */}
          <div className="w-[108px] shrink-0">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1.5">
              <span>{unit.dimensionId === 'D3' ? 'Start ↓' : 'Line 6'}</span>
              <span>{hex.upperTrigram.symbol} {hex.upperTrigram.name}</span>
            </div>

            <div className="flex flex-col gap-1.5">
              {lineIndicesTopDown.map((lineIdx) => {
                const isYang = unit.genotype.lines[lineIdx] === 1;
                const isChanging = ((unit.genotype.changingMask >> lineIdx) & 1) === 1;
                return (
                  <button
                    key={lineIdx}
                    type="button"
                    onClick={() => onFlipLine(unit.id, lineIdx)}
                    title={`Toggle Line ${lineIdx + 1} (${isYang ? 'Yang' : 'Yin'})`}
                    className="group relative h-3.5 w-full flex items-center justify-between focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400 rounded-sm cursor-pointer"
                  >
                    {isYang ? (
                      <span
                        className="block h-2 w-full rounded-[1px] transition-opacity group-hover:opacity-100"
                        style={{
                          backgroundColor: isChanging ? '#FEF3C7' : dim.colorHex,
                          opacity: isChanging ? 1 : 0.88,
                        }}
                      />
                    ) : (
                      <>
                        <span
                          className="block h-2 w-[42%] rounded-[1px] transition-opacity group-hover:opacity-100"
                          style={{
                            backgroundColor: isChanging ? '#FEF3C7' : dim.colorHex,
                            opacity: isChanging ? 1 : 0.82,
                          }}
                        />
                        <span
                          className="block h-2 w-[42%] rounded-[1px] transition-opacity group-hover:opacity-100"
                          style={{
                            backgroundColor: isChanging ? '#FEF3C7' : dim.colorHex,
                            opacity: isChanging ? 1 : 0.82,
                          }}
                        />
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mt-1.5">
              <span>{unit.dimensionId === 'D1' ? 'Start ↑' : 'Line 1'}</span>
              <span>{hex.lowerTrigram.symbol} {hex.lowerTrigram.name}</span>
            </div>
          </div>

          {/* Hexagram Symbolic Reading */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl leading-none text-slate-100" aria-hidden="true">
                {hex.unicode}
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-100">
                #{String(hex.number).padStart(2, '0')}
              </span>
            </div>
            <div className="text-sm font-medium text-slate-100 mt-1 truncate">
              {hex.name}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>{hex.pinyin}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{hex.binaryStr}</span>
            </div>

            <div className="mt-2.5 text-[11px] text-slate-400 space-y-1 font-mono tabular-nums">
              <div className="flex justify-between">
                <span>Yang / Yin</span>
                <span className="text-slate-200">{Math.round(hex.yangRatio * 6)} : {6 - Math.round(hex.yangRatio * 6)}</span>
              </div>
              <div className="flex justify-between">
                <span>Lineage Gen</span>
                <span className="text-slate-200">{unit.genotype.generation}</span>
              </div>
              {hasChanging && (
                <div className="flex justify-between text-amber-300">
                  <span>Relating</span>
                  <span>#{relating.number} {relating.pinyin}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dual Pair Part 2: Phenotype (Real-Time Manifestation) */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-semibold text-slate-200">
            Phenotype · Real-Time Manifestation
          </h3>
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            Φ {pheno.coherence.toFixed(2)}
          </span>
        </div>

        {/* Dimension-Distinct Signifier */}
        <div className="bg-[#07090E] border border-slate-800 rounded px-3 py-2.5 mb-3">
          <div className="text-[11px] text-slate-400 mb-1">
            {unit.dimensionId === 'D1' && 'Movement Signature (One Title)'}
            {unit.dimensionId === 'D2' && 'Evolution Signature (Two Titles)'}
            {unit.dimensionId === 'D3' && 'Being Signature (Symbolic Numbers)'}
            {unit.dimensionId === 'D4' && 'Design Signature (Structural Form)'}
            {unit.dimensionId === 'D5' && 'Emergence Signature (Unified Convergence)'}
          </div>
          <div
            className={
              unit.dimensionId === 'D3'
                ? 'font-mono tabular-nums text-base font-semibold tracking-tight'
                : 'font-display text-base font-semibold tracking-tight'
            }
            style={{ color: dim.colorHex }}
          >
            {pheno.identifier.primary}
            {unit.dimensionId === 'D2' && pheno.identifier.secondary && (
              <span className="text-slate-400 font-normal"> / {pheno.identifier.secondary}</span>
            )}
          </div>
          {unit.dimensionId === 'D3' && pheno.identifier.secondary && (
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              Octal Address {pheno.identifier.secondary} · Depth {((1 - pheno.y) * 100).toFixed(1)}%
            </div>
          )}
          {unit.dimensionId === 'D4' && pheno.identifier.secondary && (
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              Mirror Symmetry {pheno.identifier.secondary}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-500">Pos X,Y</span>
            <span className="text-slate-200">{pheno.x.toFixed(2)}, {pheno.y.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Wave Hz</span>
            <span className="text-slate-200">{pheno.waveFrequency.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Vel Δx,Δy</span>
            <span className="text-slate-200">{(pheno.vx * 100).toFixed(2)}, {(pheno.vy * 100).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Luminance</span>
            <span className="text-slate-200">{Math.round(pheno.luminance * 100)}%</span>
          </div>
        </div>
      </div>

      {/* 5-Within-1 Holographic Expression Matrix */}
      <div className="p-4 border-b border-slate-800/80">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <h3 className="text-xs font-semibold text-slate-200">
            5-Within-1 Holographic Perception
          </h3>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
          How {dim.name} internally expresses and perceives all five dimensions through its own rules.
        </p>

        <div className="space-y-2">
          {DIMENSION_LIST.map((sub) => {
            const val = pheno.innerDimensions[sub.id as DimensionId] ?? 0;
            const pct = Math.round(val * 100);
            return (
              <div key={sub.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300 flex items-center gap-1.5">
                    <span style={{ color: sub.colorHex }}>{sub.arrow}</span>
                    <span>{sub.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">{pct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-900 rounded-[1px] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: sub.colorHex,
                      opacity: sub.id === unit.dimensionId ? 0.95 : 0.68,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* State Space Roster across all 5 dimensions */}
      <div className="p-4 flex-1">
        <div className="flex items-baseline justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-slate-200">
            Active State Space Roster
          </h3>
          <span className="text-[11px] text-slate-500">Click to probe</span>
        </div>

        <div className="space-y-1">
          {sampleUnits.map((item) => {
            const itemDim = DIMENSIONS[item.dimensionId];
            const active = item.id === unit.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectUnit(item.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-slate-800/80 border-amber-500/60 text-slate-100'
                    : 'bg-transparent border-slate-800/60 text-slate-300 hover:bg-slate-800/40'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span
                    className="font-mono text-xs shrink-0 w-7"
                    style={{ color: itemDim.colorHex }}
                  >
                    {itemDim.id}{itemDim.arrow}
                  </span>
                  <span className="text-xs truncate">
                    {item.phenotype.identifier.badge}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                  {item.genotype.hexagram.unicode} #{String(item.genotype.hexagram.number).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
