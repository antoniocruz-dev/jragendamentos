'use client';

import React, { useEffect, useId, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { fetchApi } from '@/services/api';
import { Field, fieldCls } from '@/components/ui';

/** Item do catálogo (serviço ou peça) com o preço em centavos. */
export interface CatalogOption {
  id: string;
  name: string;
  cents: number;
  stock?: number;
}

export const toCents = (v: string | number) => Math.round(Number(v) * 100);
export const brlCents = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Serviços e peças ativos do catálogo (tela Peças & Serviços). */
export function useCatalog() {
  const [services, setServices] = useState<CatalogOption[]>([]);
  const [products, setProducts] = useState<CatalogOption[]>([]);
  useEffect(() => {
    fetchApi<{ id: string; name: string; basePrice: string }[]>('/catalog/services')
      .then((list) => setServices(list.map((x) => ({ id: x.id, name: x.name, cents: toCents(x.basePrice) }))))
      .catch(() => setServices([]));
    fetchApi<{ id: string; name: string; salePrice: string; stockQuantity: number }[]>('/catalog/products')
      .then((list) => setProducts(list.map((p) => ({ id: p.id, name: p.name, cents: toCents(p.salePrice), stock: p.stockQuantity }))))
      .catch(() => setProducts([]));
  }, []);
  return { services, products };
}

/** Quantidade com botões − / + (alvo de toque de 44px). */
export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-11 items-stretch rounded-xl border border-line bg-surface-white" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        className="w-10 grid place-items-center text-brand-graphite disabled:opacity-40"
        aria-label="Diminuir quantidade"
      >
        <Minus className="w-4 h-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        value={value}
        onChange={(e) => onChange(Math.max(1, parseInt(e.target.value) || 1))}
        className="w-12 bg-transparent text-center text-sm font-semibold text-brand-ink focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        aria-label={label}
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="w-10 grid place-items-center text-brand-graphite"
        aria-label="Aumentar quantidade"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

export function RemoveButton({ onClick, name }: { onClick: () => void; name: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 w-11 shrink-0 grid place-items-center rounded-xl text-red-700 hover:bg-red-500/10 transition-colors"
      title={`Remover ${name}`}
      aria-label={`Remover ${name}`}
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

/** Seletor "adicionar do catálogo": escolheu, adiciona e volta para o placeholder. */
export function CatalogPicker({
  label,
  placeholder,
  options,
  onPick,
  describe,
}: {
  label: string;
  placeholder: string;
  options: CatalogOption[];
  onPick: (o: CatalogOption) => void;
  describe: (o: CatalogOption) => string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <select
        id={id}
        value=""
        onChange={(e) => {
          const o = options.find((x) => x.id === e.target.value);
          if (o) onPick(o);
        }}
        className={fieldCls}
      >
        <option value="" disabled>
          {options.length ? placeholder : 'Nada cadastrado no catálogo'}
        </option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {describe(o)}
          </option>
        ))}
      </select>
    </Field>
  );
}
