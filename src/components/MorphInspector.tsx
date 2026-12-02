import React from 'react';
import { formatGPTree, evaluateGPColor } from '../engine/gpColor.js';
import { DIMENSIONS } from '../engine/swarmEngine.js';
import { validateDMSA } from '../engine/ontologyAddress.js';
import { analyzeNuclearChain } from '../engine/iching.js';
import { tritLabel } from '../engine/activationSelection.js';
import type { MorphNode, ProvenanceEntry } from '../engine/types';

function tritColorClass(v: number): string {
  if (v > 0) return 'text-emerald-400';
  if (v < 0) return 'text-rose-400';
  return 'text-amber-300';
}

function tritShort(v: number): string {
  if (v > 0) return '+1';
  if (v < 0) return '-1';
  return '0';
}

interface MorphInspectorProps {
  selectedNode: MorphNode | null;
  allNodes: MorphNode[];
  provenance: ProvenanceEntry[];
  onSelectNode: (id: string) => void;
  onFlipLine: (nodeId: string, lineIndex: number) => void;
  onMutateColor: (nodeId: string) => void;
  onDamageNode: (nodeId: string) => void;
}

export const MorphInspector: React.FC<MorphInspectorProps> = ({
  selectedNode,
  allNodes,
  provenance,
  onSelectNode,
  onFlipLine,
  onMutateColor,
  onDamageNode,
}) => {
  if (!selectedNode) {
    return (
      <div className="p-4 text-xs text-slate-400">
        Select a 3D substructure node on the surface or hierarchy to inspect its dual Genotype–Phenotype coupling.
      </div>
    );
  }

  const dim = DIMENSIONS[selectedNode.dimensionId] || DIMENSIONS.D1;
  const g = selectedNode.genotype;
  const p = selectedNode.phenotype;
  const addr = selectedNode.canonicalAddress;
  const dmsaCheck = validateDMSA(addr, 'inspector_display');
  const nuclear = g.nuclear || analyzeNuclearChain(g.bits);
  const activation = g.activation || null;
  const parentNode = selectedNode.parentId ? allNodes.find((n) => n.id === selectedNode.parentId) : null;
  const childNodes = allNodes.filter((n) => selectedNode.childIds.includes(n.id));

  // Sample live GP RGB color at this node's world center
  const sampleRgb = evaluateGPColor(g.colorGenome, {
    x: p.worldCenter[0],
    y: p.worldCenter[1],
    z: p.worldCenter[2],
    nx: 0,
    ny: 1,
    nz: 0,
    yangRatio: g.hexagram.yangRatio,
    symmetry: g.hexagram.symmetry,
    complexity: g.hexagram.complexity,
    depth: selectedNode.depth / 3,
    morphA: g.internalState.D2_morphogenA,
    morphB: g.internalState.D2_morphogenB,
    strain: p.strain,
    dist: 0.5,
    baseNorm: addr.base / 5,
    toneNorm: addr.tone / 6,
    colorNorm: addr.color / 6,
  });
  const swatchHex = `rgb(${Math.round(sampleRgb[0] * 255)}, ${Math.round(sampleRgb[1] * 255)}, ${Math.round(sampleRgb[2] * 255)})`;

  return (
    <div className="flex flex-col gap-4 p-4 text-xs text-slate-300">
      {/* Node Identity Header */}
      <div className="border-b border-slate-800/80 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
              style={{ backgroundColor: dim.colorHex }}
            />
            <span className="font-mono text-sm font-semibold text-slate-100">{selectedNode.id}</span>
            <span className="text-slate-400">·</span>
            <span className="font-medium text-slate-200">{selectedNode.role}</span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            Depth {selectedNode.depth} · Gen {g.generation}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
          <span style={{ color: dim.colorHex }}>{dim.name} ({selectedNode.dimensionId})</span>
          <span>·</span>
          <span>Cadence {g.cadence}t</span>
          <span>·</span>
          <span>Klein: {g.kleinState.relation}</span>
          {selectedNode.damaged && (
            <>
              <span>·</span>
              <span className="text-rose-400">Repairing {Math.round(selectedNode.repairProgress * 100)}%</span>
            </>
          )}
        </div>
      </div>

      {/* 13-Slot Canonical Ontological Address */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">Canonical 13-Slot Address</span>
          <span className={`font-mono text-[10px] ${dmsaCheck.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
            {dmsaCheck.valid ? 'DMSA Valid' : 'DMSA Error'}
          </span>
        </div>
        <div className="rounded bg-slate-900/90 px-2.5 py-2 font-mono text-[11px] leading-relaxed text-slate-200 break-all border border-slate-800/80">
          {selectedNode.addressString}
        </div>
      </div>

      {/* Interactive 6-Line I Ching Genotype Editor */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">Genotype · I Ching Hexagram</span>
          <span className="font-mono text-[11px] text-slate-200">
            {g.hexagram.unicode} H#{String(g.hexagram.number).padStart(2, '0')} {g.hexagram.name}
          </span>
        </div>
        <p className="text-[11px] text-slate-500">
          Click any line (top 6 → bottom 1) to flip Yin/Yang and observe causal 3D morphogenesis.
        </p>
        <div className="space-y-1">
          {[5, 4, 3, 2, 1, 0].map((lineIdx) => {
            const isYang = g.lines[lineIdx] === 1;
            const isChanging = ((g.changingMask >> lineIdx) & 1) === 1;
            return (
              <button
                key={lineIdx}
                type="button"
                onClick={() => onFlipLine(selectedNode.id, lineIdx)}
                className="group flex w-full items-center gap-2.5 rounded px-2 py-1 text-left transition-colors hover:bg-slate-800/70"
              >
                <span className="w-6 font-mono text-[10px] tabular-nums text-slate-500">L{lineIdx + 1}</span>
                <div className="flex flex-1 items-center gap-2">
                  {isYang ? (
                    <div
                      className={`h-1.5 w-full rounded-xs transition-colors ${
                        isChanging ? 'bg-amber-400' : 'bg-slate-200 group-hover:bg-sky-300'
                      }`}
                    />
                  ) : (
                    <>
                      <div
                        className={`h-1.5 flex-1 rounded-xs transition-colors ${
                          isChanging ? 'bg-amber-400' : 'bg-slate-400 group-hover:bg-sky-300'
                        }`}
                      />
                      <div className="w-4" />
                      <div
                        className={`h-1.5 flex-1 rounded-xs transition-colors ${
                          isChanging ? 'bg-amber-400' : 'bg-slate-400 group-hover:bg-sky-300'
                        }`}
                      />
                    </>
                  )}
                </div>
                <span className="w-10 text-right font-mono text-[10px] text-slate-500">
                  {isYang ? 'YANG' : 'YIN'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Native Activation: Nuclear Extraction (64 -> 16 -> 4) & Balanced Ternary Selection */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">Nuclear Core & Ternary Gate</span>
          <span
            className={`font-mono text-[10px] ${
              nuclear.attractorClass === 'stable' ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {nuclear.attractorClass === 'stable' ? 'Stable Attractor' : 'Alternating 2-Cycle'}
          </span>
        </div>

        <div className="rounded border border-slate-800/80 bg-slate-900/90 px-2.5 py-2 font-mono text-[11px] tabular-nums">
          <div className="flex items-center justify-between text-slate-200">
            <span>
              {g.hexagram.unicode} #{String(nuclear.originalNumber).padStart(2, '0')}
              <span className="mx-1 text-slate-500">→</span>
              {nuclear.nuclear1Unicode} #{String(nuclear.nuclear1Number).padStart(2, '0')}
              <span className="mx-1 text-slate-500">→</span>
              {nuclear.nuclear2Unicode} #{String(nuclear.nuclear2Number).padStart(2, '0')}
            </span>
            <span className="text-[10px] text-slate-500">
              {nuclear.isInNuclear16 ? 'In N-16' : `Step ${nuclear.convergenceSteps}`}
            </span>
          </div>

          {activation && (
            <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1.5 text-[10px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Inputs (Nuc · Cyc · Ctx)</span>
                <span className="space-x-1.5">
                  <span className={tritColorClass(activation.trits.nuclear)}>
                    {tritShort(activation.trits.nuclear)}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={tritColorClass(activation.trits.cyclical)}>
                    {tritShort(activation.trits.cyclical)}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={tritColorClass(activation.trits.context)}>
                    {tritShort(activation.trits.context)}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Ops (AND · OR · STI)</span>
                <span className="space-x-1.5">
                  <span className={tritColorClass(activation.trits.gateAnd)}>
                    {tritShort(activation.trits.gateAnd)}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={tritColorClass(activation.trits.gateOr)}>
                    {tritShort(activation.trits.gateOr)}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={tritColorClass(activation.trits.stiResolved)}>
                    {tritShort(activation.trits.stiResolved)}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                <span className="text-slate-400">Verdict</span>
                <span className={`font-semibold ${tritColorClass(activation.trits.final)}`}>
                  {tritLabel(activation.trits.final)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-500">
                <span>Cycles {activation.cycleEval.fingerprint}</span>
                <span>LCM {activation.cycleEval.roundPeriod}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3-Tree Compositional GP RGB Expressions */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400">Compositional GP RGB Trees</span>
            <span
              className="inline-block h-3 w-3 rounded-xs border border-slate-600"
              style={{ backgroundColor: swatchHex }}
              title={swatchHex}
            />
          </div>
          <button
            type="button"
            onClick={() => onMutateColor(selectedNode.id)}
            className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Mutate RGB
          </button>
        </div>

        <div className="space-y-1 rounded bg-slate-900/90 p-2 font-mono text-[10px] border border-slate-800/80">
          <div className="flex gap-2">
            <span className="text-rose-400 shrink-0">R =</span>
            <span className="text-slate-300 truncate" title={formatGPTree(g.colorGenome.trees.r, 120)}>
              {formatGPTree(g.colorGenome.trees.r, 42)}
            </span>
          </div>
          <div className="flex gap-2">
            <span className="text-emerald-400 shrink-0">G =</span>
            <span className="text-slate-300 truncate" title={formatGPTree(g.colorGenome.trees.g, 120)}>
              {formatGPTree(g.colorGenome.trees.g, 42)}
            </span>
          </div>
          <div className="flex gap-2">
            <span className="text-sky-400 shrink-0">B =</span>
            <span className="text-slate-300 truncate" title={formatGPTree(g.colorGenome.trees.b, 120)}>
              {formatGPTree(g.colorGenome.trees.b, 42)}
            </span>
          </div>
        </div>
      </div>

      {/* Phenotype Geometry, CSG & Form -> Function Sensory Feedback */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">Phenotype · SDF & Feedback</span>
          <button
            type="button"
            onClick={() => onDamageNode(selectedNode.id)}
            className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/20"
          >
            Damage & Repair
          </button>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px] tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-500">Primitive</span>
            <span className="text-slate-200">{p.sdfPrimitive}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">CSG Op</span>
            <span className={p.csgOp === 'smoothSubtract' ? 'text-amber-300' : 'text-slate-200'}>
              {p.csgOp === 'smoothSubtract' ? 'Subtract' : 'Union'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Length / R</span>
            <span className="text-slate-200">
              {p.currentLength.toFixed(2)} / {p.currentRadius.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Blend k</span>
            <span className="text-slate-200">{p.blendK.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Joint Angle</span>
            <span className="text-slate-200">{(p.jointAngle * 57.3).toFixed(1)}°</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Growth</span>
            <span className="text-slate-200">{Math.round(p.growthProgress * 100)}%</span>
          </div>
        </div>

        {/* Mechanical Strain Meter (Triggers Phenotype -> Genotype Mutation above 52%) */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-slate-500">Mechanical Strain (Feedback &gt; 52%)</span>
            <span className="font-mono tabular-nums text-slate-300">{Math.round(p.strain * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-xs bg-slate-800">
            <div
              className={`h-full transition-all ${p.strain > 0.52 ? 'bg-rose-400' : 'bg-sky-400'}`}
              style={{ width: `${Math.min(100, Math.round(p.strain * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Recursive Scale Hierarchy Navigator */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">Recursive Scale Hierarchy</span>
          <span className="font-mono text-[10px] tabular-nums text-slate-500">{allNodes.length} nodes</span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {parentNode && (
            <button
              type="button"
              onClick={() => onSelectNode(parentNode.id)}
              className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-300 hover:border-slate-500"
            >
              ↑ {parentNode.id} ({parentNode.role})
            </button>
          )}
          {childNodes.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelectNode(ch.id)}
              className="rounded border border-slate-800 bg-slate-900/70 px-2 py-0.5 text-slate-300 hover:border-sky-500/60"
            >
              ↓ {ch.id} ({ch.role})
            </button>
          ))}
        </div>

        <div className="lab-scroll max-h-36 overflow-y-auto rounded border border-slate-800/80 bg-slate-950/60 divide-y divide-slate-800/50">
          {allNodes.map((n) => {
            const active = n.id === selectedNode.id;
            const dMeta = DIMENSIONS[n.dimensionId] || DIMENSIONS.D1;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNode(n.id)}
                className={`flex w-full items-center justify-between px-2 py-1 text-left text-[11px] transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
                style={{ paddingLeft: `${8 + n.depth * 11}px` }}
              >
                <span className="truncate">
                  <span style={{ color: dMeta.colorHex }} className="mr-1.5 font-mono">
                    {n.dimensionId}
                  </span>
                  {n.role}
                </span>
                <span className="font-mono text-[10px] text-slate-500 shrink-0 ml-2">
                  {n.id}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Append-Only Provenance Ledger */}
      <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
        <span className="text-[11px] font-medium text-slate-400">Provenance Ledger (Recent)</span>
        <div className="lab-scroll max-h-32 overflow-y-auto space-y-1 font-mono text-[10px] text-slate-400">
          {provenance.slice(0, 10).map((entry) => (
            <div key={entry.seq} className="leading-snug border-b border-slate-900 pb-1">
              <span className="text-slate-500">t{entry.tick}</span>{' '}
              <span className="text-sky-400">{entry.eventType}</span>{' '}
              <span className="text-slate-300">{entry.summary}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
