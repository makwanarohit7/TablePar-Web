import type { ReactNode } from 'react';

type BadgeTone =
  | 'slate'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet';

const toneClasses: Record<BadgeTone, string> = {
  slate: 'bg-slate-100/90 text-slate-700 border-slate-200/80',
  emerald: 'bg-emerald-500/12 text-emerald-800 border-emerald-300/70',
  amber: 'bg-amber-500/12 text-amber-800 border-amber-300/70',
  rose: 'bg-rose-500/12 text-rose-800 border-rose-300/70',
  sky: 'bg-blue-500/12 text-blue-700 border-blue-300/80',
  violet: 'bg-blue-600/12 text-blue-800 border-blue-400/70',
};

export function Badge({
  children,
  tone = 'slate',
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
