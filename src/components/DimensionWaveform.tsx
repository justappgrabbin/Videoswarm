import React from 'react';
import { DIMENSION_LIST } from '../engine/swarmEngine.js';
import type { DimensionId, HexagramInfo, SwarmHistoryPoint } from '../engine/types';

interface DimensionWaveformProps {
  history: SwarmHistoryPoint[];
  dimensionEnergy: Record<DimensionId, number>;
  globalEmergence: number;
  dominantHexagram: HexagramInfo;
  emergentUnitCount: number;
}

export const DimensionWaveform: React.FC<DimensionWaveformProps> = ({
  history,
  dimensionEnergy,
  globalEmergence,
  dominantHexagram,
  emergentUnitCount,
}) => {
  const width = 620;
  const height = 74;
  const padY = 8;

  const buildPath = (key: DimensionId) => {
    if (history.length < 2) return '';
    return history
      .map((pt, idx) => {
        const x = (idx / Math.max(1, history.length - 1)) * width;
        const val = Math.max(0, Math.min(1.25, pt[key]));
        const y = height - padY - (val / 1.25) * (height - padY * 2);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="border-t border-slate-800/90 bg-[#0B0F17] px-4 py-3 flex flex-col xl:flex-row items-stretch xl:items-center gap-4">
      {/* Multi-channel 5D Harmonic Waveform SVG */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-4 mb-1.5">
          <span className="text-xs font-medium text-slate-300">
            5-Dimensional Spacetime Resonance
          </span>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-400 overflow-x-auto">
            {DIMENSION_LIST.map((dim) => {
              const val = dim.id === 'D5' ? globalEmergence : dimensionEnergy[dim.id as DimensionId];
              return (
                <span key={dim.id} className="whitespace-nowrap flex items-center gap-1">
                  <span style={{ color: dim.colorHex }}>{dim.arrow}</span>
                  <span>{dim.name}</span>
                  <span className="text-slate-200">{(val * 100).toFixed(0)}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="w-full h-[74px] bg-[#07090E] border border-slate-800/80 rounded overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="w-full h-full block"
            aria-label="5-dimensional harmonic energy waveforms"
          >
            {/* Reference grid lines */}
            <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="#1E293B" strokeWidth="1" strokeDasharray="3 4" />
            <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="#1E293B" strokeWidth="1" strokeDasharray="3 4" />
            <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} stroke="#1E293B" strokeWidth="1" strokeDasharray="3 4" />

            {DIMENSION_LIST.map((dim) => (
              <path
                key={dim.id}
                d={buildPath(dim.id as DimensionId)}
                fill="none"
                stroke={dim.colorHex}
                strokeWidth={dim.id === 'D5' ? 2 : 1.3}
                strokeOpacity={dim.id === 'D5' ? 0.95 : 0.72}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Dominant Field Hexagram & Emergent 5th Dimension Readout */}
      <div className="xl:w-[270px] shrink-0 xl:border-l xl:border-slate-800/80 xl:pl-4 flex items-center justify-between xl:justify-start gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-3xl leading-none text-amber-200" aria-hidden="true">
            {dominantHexagram.unicode}
          </span>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-400">Dominant Swarm Hexagram</div>
            <div className="text-sm font-medium text-slate-100 truncate">
              #{dominantHexagram.number} {dominantHexagram.name}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400">
              {dominantHexagram.binaryStr} · {dominantHexagram.lowerTrigram.name} / {dominantHexagram.upperTrigram.name}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[11px] text-slate-400">Emergent D5</div>
          <div className="font-mono tabular-nums text-lg font-semibold text-amber-200 leading-tight">
            {emergentUnitCount}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            Φ {(globalEmergence * 100).toFixed(0)}%
          </div>
        </div>
      </div>
    </div>
  );
};
