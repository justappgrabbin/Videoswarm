import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X } from 'lucide-react';

export interface HelpTipProps {
  title: string;
  body: string;
  tryThis?: string;
  size?: 'xs' | 'sm';
  label?: string;
}

/**
 * Tap-friendly "?" explainer button that opens a mobile-safe bottom sheet / centered card
 * via React Portal (never clipped by overflow-hidden containers or sidebars).
 */
export const HelpTip: React.FC<HelpTipProps> = ({
  title,
  body,
  tryThis,
  size = 'xs',
  label,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Explain: ${title}`}
        title={`What is ${title}?`}
        className="inline-flex items-center justify-center gap-1 rounded-full text-slate-400 hover:text-amber-300 active:text-amber-200 transition-colors cursor-pointer shrink-0 p-1 -m-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
      >
        <HelpCircle className={iconSize} />
        {label && <span className="text-[11px] font-medium">{label}</span>}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div
              className="w-full max-w-md rounded-lg border border-amber-500/35 bg-[#0D121C] text-slate-100 shadow-2xl p-4 sm:p-5 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="font-display text-sm sm:text-base font-semibold text-slate-100 leading-snug">
                    {title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close explanation"
                  className="p-1.5 -m-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{body}</p>

              {tryThis && (
                <div className="rounded border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
                  <span className="font-semibold text-amber-300">Try this: </span>
                  {tryThis}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

/**
 * Full-app plain-English orientation sheet triggered from the top bar "?" button.
 */
export const AppGuideButton: React.FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sections = [
    {
      name: 'Dual Swarm',
      desc: 'Your main live 3D swarm. Watch cells grow from rules on the left, and see their underlying 6-bit logic network on the right. Upload a photo or draw a doodle to teach it a shape.',
    },
    {
      name: 'Factory & Lab',
      desc: 'Your Swarm Store, custom unit builder, GitHub Pure-JS importer, Non-Neural Ingest & Learn trainer, A/B testing lab, and direct download links for TinyLlama, Qwen, Wan, Chitra, and Ditya weights.',
    },
    {
      name: '3D Morph',
      desc: 'Sculpts smooth 3D shapes (organisms, figures, vessels) from swarm rules and lets you save/recall designs in memory.',
    },
    {
      name: 'Calculator',
      desc: 'The pure-math workbench underneath everything: 6-bit binary hexagrams, Maya calendars, Klein analogies, MESSY rules, and sound/color projections.',
    },
    {
      name: 'Composite / Pure Video / Blueprint / 2D Split',
      desc: 'Live 2D visualizers and video/photo makers driven by 5 swarm dimensions. Tap or drag on the canvas to push waves, mutate units, or pull them together.',
    },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="What is all this? Open plain-English guide"
        title="What is everything here?"
        className="px-2.5 py-2 text-xs font-medium rounded border border-slate-700 hover:border-amber-500/60 hover:text-amber-200 bg-slate-900/80 text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
        <span className="hidden sm:inline">What is this?</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="HexaSwarm Plain-English Guide"
          >
            <div
              className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-lg border border-amber-500/35 bg-[#0D121C] text-slate-100 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-400" />
                  <h2 className="font-display text-sm sm:text-base font-semibold">
                    Quick Guide: What Everything Does
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close guide"
                  className="p-1.5 -m-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto lab-scroll space-y-3 text-xs sm:text-sm">
                <p className="text-slate-300 leading-relaxed">
                  HexaSwarm is a playground for building, teaching, testing, and filming swarms made of tiny 6-bit rule units. Tap any small <strong className="text-amber-300">(?)</strong> icon anywhere in the app to see what that exact button or setting does!
                </p>

                <div className="space-y-2.5">
                  {sections.map((s) => (
                    <div
                      key={s.name}
                      className="rounded border border-slate-800 bg-[#07090E] p-3 space-y-1"
                    >
                      <div className="font-display font-semibold text-amber-300 text-xs sm:text-sm">
                        {s.name}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-800 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                >
                  Got it, let’s explore
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
