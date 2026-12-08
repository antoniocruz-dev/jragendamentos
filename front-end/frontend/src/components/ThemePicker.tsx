'use client';

import React, { useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { THEMES, setTheme, useTheme, type ThemeOption } from '@/lib/theme';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

/** Miniatura do tema: menu lateral, página, um cartão com texto e o botão de destaque. */
function ThemePreview({ theme }: { theme: ThemeOption }) {
  const { chrome, page, card, accent, ink, dark } = theme.preview;
  const line = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)';
  return (
    <span aria-hidden className="flex h-20 w-full overflow-hidden rounded-xl" style={{ background: page, boxShadow: `inset 0 0 0 1px ${line}` }}>
      <span className="flex w-1/4 flex-col items-center gap-1.5 pt-2" style={{ background: chrome, boxShadow: `inset -1px 0 0 ${line}` }}>
        <span className="h-2.5 w-2.5 rounded-[4px]" style={{ background: accent }} />
        <span className="h-1 w-4 rounded-full opacity-50" style={{ background: chrome === '#ffffff' ? ink : '#ffffff' }} />
        <span className="h-1 w-4 rounded-full opacity-30" style={{ background: chrome === '#ffffff' ? ink : '#ffffff' }} />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="h-1.5 w-1/2 rounded-full" style={{ background: ink, opacity: 0.85 }} />
        <span className="flex flex-1 flex-col justify-between rounded-lg p-1.5" style={{ background: card, boxShadow: `0 0 0 1px ${line}` }}>
          <span className="h-1 w-3/4 rounded-full" style={{ background: ink, opacity: 0.35 }} />
          <span className="h-3 w-1/2 rounded-md" style={{ background: accent }} />
        </span>
      </span>
    </span>
  );
}

/**
 * Escolha do tema em grade de miniaturas (radiogroup): clique ou setas do teclado aplicam na hora,
 * para a pessoa ver o resultado antes de fechar.
 */
export function ThemePicker({ className }: { className?: string }) {
  const current = useTheme();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, THEMES.findIndex((t) => t.id === current));

  function onKeyDown(e: React.KeyboardEvent) {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + THEMES.length) % THEMES.length;
    setTheme(THEMES[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label="Tema de cores" onKeyDown={onKeyDown} className={cn('grid grid-cols-2 sm:grid-cols-3 gap-3', className)}>
      {THEMES.map((t, i) => {
        const selected = t.id === current;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => setTheme(t.id)}
            className={cn(
              'group relative flex flex-col gap-2 rounded-2xl border p-2 text-left transition-[border-color,box-shadow,transform] duration-200 active:scale-[0.98]',
              selected
                ? 'border-neon-deep ring-2 ring-neon-primary/60 bg-neon-muted/40'
                : 'border-line hover:border-brand-steel/60 bg-surface-white',
            )}
          >
            <ThemePreview theme={t} />
            <span className="flex items-start justify-between gap-2 px-1 pb-0.5">
              <span className="min-w-0">
                <span className="block text-sm font-bold text-brand-ink">{t.label}</span>
                <span className="block text-[11px] leading-tight text-brand-steel">{t.description}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors',
                  selected ? 'border-neon-deep bg-neon-deep text-surface-white' : 'border-line',
                )}
              >
                {selected && <Check className="h-3 w-3" strokeWidth={3.5} />}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Modal "Aparência" com o seletor de tema. */
export function ThemeDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Aparência" onClose={onClose} size="lg">
      <p className="-mt-2 mb-4 text-sm text-brand-steel">Escolha as cores do sistema. Vale para este aparelho e muda na hora.</p>
      <ThemePicker />
      <div className="mt-5 flex justify-end">
        <Button onClick={onClose} className="w-full sm:w-auto">
          Pronto
        </Button>
      </div>
    </Modal>
  );
}

/**
 * Botão que abre a escolha de tema. `tone="chrome"` para o menu/cabeçalho (cores da moldura);
 * `iconOnly` mostra só a paleta (o nome fica no title e no leitor de tela).
 */
export function ThemeButton({
  tone = 'chrome',
  iconOnly = false,
  className,
}: {
  tone?: 'chrome' | 'surface';
  iconOnly?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={iconOnly ? 'Aparência: escolher o tema de cores' : undefined}
        title={iconOnly ? 'Aparência' : undefined}
        className={cn(
          'inline-flex items-center gap-2 rounded-xl text-sm font-semibold transition-colors',
          iconOnly ? 'h-10 w-10 justify-center' : 'min-h-10 px-3',
          tone === 'chrome'
            ? 'text-chrome-muted hover:text-chrome-fg hover:bg-chrome-fg/10'
            : 'text-brand-graphite hover:text-brand-ink hover:bg-surface-muted',
          className,
        )}
      >
        <Palette className="h-4 w-4 shrink-0" />
        {!iconOnly && <span>Aparência</span>}
      </button>
      {open && <ThemeDialog onClose={() => setOpen(false)} />}
    </>
  );
}
