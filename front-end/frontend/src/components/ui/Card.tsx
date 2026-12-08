import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

export type Accent = 'neon' | 'graphite' | 'muted' | 'deep' | 'danger' | 'none';

const ACCENT: Record<Accent, string> = {
  neon: 'border-l-neon-primary',
  deep: 'border-l-neon-deep',
  graphite: 'border-l-brand-graphite',
  muted: 'border-l-brand-steel/50',
  danger: 'border-l-red-600',
  none: '',
};

const SURFACE = 'bg-surface-white border border-line-soft rounded-2xl p-4 elev-1 animate-fade-up';

/** Card padrão: superfície do tema, sombra em camadas, entrada fade-in + slide-up e borda esquerda de status. */
export function Card({
  accent = 'none',
  className,
  children,
  as: Tag = 'div',
  delay = 0,
}: {
  accent?: Accent;
  className?: string;
  children: React.ReactNode;
  as?: 'div' | 'section' | 'li' | 'article';
  /** Atraso da animação (ms) para listas em cascata */
  delay?: number;
}) {
  return (
    <Tag
      className={cn(SURFACE, accent !== 'none' && 'border-l-4', ACCENT[accent], className)}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

/** Card inteiro clicável (lista de O.S). */
export function CardLink({
  href,
  accent = 'none',
  className,
  children,
  delay = 0,
}: {
  href: string;
  accent?: Accent;
  className?: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <Link
      href={href}
      className={cn(
        SURFACE,
        'block transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:elev-2 hover:border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-deep',
        accent !== 'none' && 'border-l-4',
        ACCENT[accent],
        className,
      )}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Link>
  );
}
