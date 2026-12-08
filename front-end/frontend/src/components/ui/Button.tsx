'use client';

import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

/**
 * Hierarquia de ações (igual em todas as telas):
 * - primary: a ação principal da tela/modal (Salvar, Criar, Entrar). Uma por contexto.
 * - secondary: ações de apoio (Cancelar, Exportar, Filtrar).
 * - ghost: ações discretas (Voltar, links de texto).
 * - danger: ações que apagam, cancelam ou estornam.
 * Toque mínimo de 44x44px.
 */
const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-neon-primary font-bold elev-1 transition-[background-color,transform,box-shadow] duration-200 ease-out hover:bg-neon-soft hover:-translate-y-px hover:elev-2 active:translate-y-0 active:scale-[0.98]',
  secondary:
    'bg-surface-white border border-line text-brand-ink font-semibold transition-colors duration-200 hover:bg-surface-muted hover:border-brand-steel/50 active:scale-[0.98]',
  ghost: 'text-brand-graphite font-semibold transition-colors duration-200 hover:bg-surface-muted hover:text-brand-ink active:scale-[0.98]',
  danger:
    'bg-surface-white border border-red-200 text-red-700 font-semibold transition-colors duration-200 hover:bg-red-50 hover:border-red-300 active:scale-[0.98]',
};

const BASE =
  'inline-flex items-center justify-center gap-2 min-h-11 min-w-11 px-4 rounded-xl text-sm select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-deep focus-visible:ring-offset-2 focus-visible:ring-offset-surface-white disabled:opacity-50 disabled:pointer-events-none';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  block?: boolean;
  icon?: React.ReactNode;
}

export function Button({ variant = 'primary', loading, block, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(BASE, VARIANTS[variant], block && 'w-full', className)}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = 'primary',
  block,
  icon,
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  block?: boolean;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={cn(BASE, VARIANTS[variant], block && 'w-full', className)}>
      {icon}
      {children}
    </Link>
  );
}
