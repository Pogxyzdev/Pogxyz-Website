import type { ReactNode } from 'react';

/** Číslovaný kicker sekce — „01 ─── FUNKCE" (mono číslo + linka + label). */
export function Eyebrow({ n, children }: { n: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="font-mono text-xs font-medium text-brand-400">{n}</span>
      <span className="h-px w-8 bg-gradient-to-r from-brand-400/60 to-transparent" aria-hidden />
      <span className="text-sm font-semibold uppercase tracking-widest text-brand-300">{children}</span>
    </span>
  );
}
