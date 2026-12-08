import React from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neon' | 'graphite' | 'muted' | 'deep' | 'danger';

const TONES: Record<Tone, string> = {
  neon: 'bg-neon-primary',
  deep: 'bg-neon-muted text-neon-deep border border-neon-deep/30',
  graphite: 'bg-brand-graphite text-surface-white',
  muted: 'bg-surface-muted text-brand-graphite border border-line',
  danger: 'bg-red-50 text-red-800 border border-red-200',
};

/** Badge de status. `pulse` = badge pulsante na cor de destaque (orçamento aguardando decisão). */
export function Badge({ tone = 'muted', pulse, className, children }: { tone?: Tone; pulse?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap',
        TONES[tone],
        pulse && 'animate-neon-pulse',
        className,
      )}
    >
      {pulse && <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
