import type { ReactNode } from 'react';

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'red',
}: {
  label: string;
  value: string;
  subtext?: string;
  icon?: ReactNode;
  accent?: 'red' | 'blue';
}) {
  return (
    <div
      className={`rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur-xl ring-1 ring-white/60 ${
        accent === 'blue'
          ? 'border-blue-200/80 shadow-blue-950/5'
          : 'border-rose-200/75 shadow-rose-950/5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={`text-[11px] font-bold uppercase tracking-wider ${
            accent === 'blue' ? 'text-blue-800/80' : 'text-rose-900/70'
          }`}
        >
          {label}
        </p>
        {icon && (
          <div
            className={`rounded-lg p-1.5 ${
              accent === 'blue'
                ? 'bg-blue-500/10 text-blue-600'
                : 'bg-rose-500/10 text-rose-700'
            }`}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {value}
      </p>
      {subtext && (
        <p className="mt-1 text-xs text-slate-600">{subtext}</p>
      )}
    </div>
  );
}
