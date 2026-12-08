'use client';

import React, { useRef } from 'react';
import { cn } from '@/lib/cn';

export interface TabItem<K extends string> {
  key: K;
  label: string;
  icon?: React.ReactNode;
}

/**
 * Abas em controle segmentado: a aba ativa é uma "pílula" que desliza (largura igual por aba).
 * Teclado: setas esquerda/direita trocam de aba (padrão WAI-ARIA tabs).
 */
export function Tabs<K extends string>({
  items,
  value,
  onChange,
  className,
  label,
}: {
  items: TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
  label: string;
}) {
  const index = Math.max(0, items.findIndex((i) => i.key === value));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    onChange(items[next].key);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('relative grid p-1 bg-surface-muted border border-line-soft rounded-2xl', className)}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {/* Pílula da aba ativa (desliza entre as abas) */}
      <span
        aria-hidden
        className="absolute top-1 bottom-1 left-1 rounded-xl bg-surface-white elev-1 ring-1 ring-line-soft transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ width: `calc((100% - 0.5rem) / ${items.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {items.map((it, i) => {
        const active = i === index;
        return (
          <button
            key={it.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(it.key)}
            className={cn(
              'relative z-10 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition-colors duration-200',
              active ? 'text-brand-ink [&_svg]:text-neon-deep' : 'text-brand-steel hover:text-brand-ink',
            )}
          >
            {it.icon}
            <span className="truncate">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
