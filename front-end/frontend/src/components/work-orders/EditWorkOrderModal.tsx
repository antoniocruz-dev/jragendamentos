'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Field, FormError, Modal, ModalActions, errorMessage, inputCls } from '@/components/crud';
import { fetchApi } from '@/services/api';
import type { MechanicOption } from '@/components/mechanic/MechanicSelect';
import { CatalogPicker, QtyStepper, RemoveButton, brlCents, toCents, useCatalog, type CatalogOption } from './item-controls';

export interface EditableOrder {
  id: string;
  code: number;
  finalAmount: string;
  discount: string;
  reportedIssue?: string | null;
  technicalNotes?: string | null;
  operator?: { id: string; name: string } | null;
  items: Array<{
    id: string;
    itemType: 'SERVICE' | 'PRODUCT';
    quantity: number;
    unitPrice: string;
    service?: { id: string; name: string };
    product?: { id: string; name: string };
    mechanic?: { id: string; name: string } | null;
  }>;
}

interface Line {
  key: string;
  /** Item que já estava na OS (mantém o preço congelado); vazio: item novo do catálogo */
  id?: string;
  itemType: 'SERVICE' | 'PRODUCT';
  refId: string;
  name: string;
  quantity: number;
  unitCents: number;
  mechanicId: string;
}

/**
 * Edição de peças e serviços de uma OS não faturada (Administrador e Gerente Geral), com relato, notas e desconto.
 * Ao salvar, a OS volta para Orçamento (Rascunho continua rascunho) e o cliente precisa aprovar de novo.
 */
export function EditWorkOrderModal({
  order,
  status,
  mechanics,
  onClose,
  onSaved,
}: {
  order: EditableOrder;
  status: string;
  mechanics: MechanicOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const catalog = useCatalog();
  const [lines, setLines] = useState<Line[]>(() =>
    order.items.map((it) => ({
      key: it.id,
      id: it.id,
      itemType: it.itemType,
      refId: (it.itemType === 'SERVICE' ? it.service?.id : it.product?.id) ?? '',
      name: (it.itemType === 'SERVICE' ? it.service?.name : it.product?.name) ?? 'Item',
      quantity: it.quantity,
      unitCents: toCents(it.unitPrice),
      mechanicId: it.mechanic?.id ?? '',
    })),
  );
  const [reportedIssue, setReportedIssue] = useState(order.reportedIssue ?? '');
  const [technicalNotes, setTechnicalNotes] = useState(order.technicalNotes ?? '');
  const [discountInput, setDiscountInput] = useState(Number(order.discount) ? Number(order.discount).toFixed(2).replace('.', ',') : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = (itemType: Line['itemType'], o: CatalogOption) =>
    setLines((prev) => [...prev, { key: crypto.randomUUID(), itemType, refId: o.id, name: o.name, quantity: 1, unitCents: o.cents, mechanicId: '' }]);
  const update = (key: string, patch: Partial<Line>) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key));

  const services = lines.filter((l) => l.itemType === 'SERVICE');
  const products = lines.filter((l) => l.itemType === 'PRODUCT');
  const sum = (list: Line[]) => list.reduce((acc, l) => acc + l.unitCents * l.quantity, 0);
  const totalServices = sum(services);
  const totalProducts = sum(products);
  const discount = Math.max(0, toCents(discountInput.replace(/\./g, '').replace(',', '.') || '0') || 0);
  const newTotal = Math.max(0, totalServices + totalProducts - discount);
  const oldTotal = toCents(order.finalAmount);
  const isDraft = status === 'DRAFT';
  const responsibleLabel = order.operator ? `Responsável da OS (${order.operator.name})` : 'Responsável da OS';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (lines.length === 0) return setError('A O.S. precisa de ao menos um serviço ou peça.');
    // Desconto só nas peças (regra da oficina)
    if (discount > totalProducts) return setError(`O desconto vale só para peças e não pode passar de ${brlCents(totalProducts)}.`);
    setSaving(true);
    try {
      await fetchApi(`/work-orders/${order.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          reportedIssue,
          technicalNotes,
          discount: discount / 100,
          items: lines.map((l) => ({
            ...(l.id ? { id: l.id } : {}),
            itemType: l.itemType,
            ...(l.itemType === 'SERVICE' ? { serviceId: l.refId } : { productId: l.refId }),
            quantity: l.quantity,
            ...(l.itemType === 'SERVICE' && l.mechanicId ? { mechanicId: l.mechanicId } : {}),
          })),
        }),
        successToast: isDraft ? 'O.S. alterada.' : 'O.S. alterada: voltou para Orçamento e aguarda a aprovação do cliente.',
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const list = (items: Line[], empty: string) =>
    items.length === 0 ? (
      <p className="p-4 text-center text-brand-steel border border-dashed border-line rounded-xl text-sm">{empty}</p>
    ) : (
      <ul className="space-y-2">
        {items.map((l) => (
          <li key={l.key} className="rounded-xl border border-line bg-surface-offwhite/70 p-3 grid gap-2 items-center grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="font-semibold text-brand-ink truncate">
                {l.name}
                {!l.id && <span className="ml-2 text-[11px] font-bold uppercase text-neon-deep">novo</span>}
              </p>
              <p className="text-xs text-brand-steel">{brlCents(l.unitCents)} un.</p>
            </div>
            <RemoveButton onClick={() => remove(l.key)} name={l.name} />
            {l.itemType === 'SERVICE' && (
              <select
                value={l.mechanicId}
                onChange={(e) => update(l.key, { mechanicId: e.target.value })}
                aria-label={`Mecânico do serviço ${l.name}`}
                className={`${inputCls} col-span-2`}
              >
                <option value="">{responsibleLabel}</option>
                {mechanics.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
            <QtyStepper value={l.quantity} onChange={(n) => update(l.key, { quantity: n })} label={`Quantidade de ${l.name}`} />
            <p className="text-right font-bold text-brand-ink tabular-nums">{brlCents(l.unitCents * l.quantity)}</p>
          </li>
        ))}
      </ul>
    );

  return (
    <Modal title={`Editar O.S #${order.code}`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-5">
        <div role="note" className="flex gap-2 rounded-xl border border-gold/50 bg-gold-muted p-3 text-sm text-brand-ink">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-gold-deep" aria-hidden />
          {isDraft ? (
            <span>A O.S. continua em <strong>Rascunho</strong> até ser enviada ao cliente.</span>
          ) : (
            <span>
              {status === 'COMPLETED' && <>A O.S. concluída será <strong>reaberta</strong>. </>}
              Ao salvar, a O.S. <strong>volta para Orçamento</strong> e o cliente precisa aprovar de novo no portal. As peças voltam ao
              estoque até a nova aprovação. Se já havia um Pix gerado, gere um novo com o valor atualizado.
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Relato do cliente">
            <textarea rows={3} value={reportedIssue} onChange={(e) => setReportedIssue(e.target.value)} className={`${inputCls} py-2 resize-y`} />
          </Field>
          <Field label="Notas técnicas">
            <textarea rows={3} value={technicalNotes} onChange={(e) => setTechnicalNotes(e.target.value)} className={`${inputCls} py-2 resize-y`} />
          </Field>
        </div>

        <section className="space-y-3">
          <h4 className="text-sm font-bold text-brand-ink">Serviços</h4>
          <CatalogPicker
            label="Adicionar serviço"
            placeholder="Selecione um serviço..."
            options={catalog.services}
            onPick={(o) => add('SERVICE', o)}
            describe={(o) => `${o.name} (${brlCents(o.cents)})`}
          />
          {list(services, 'Nenhum serviço.')}
        </section>

        <section className="space-y-3">
          <h4 className="text-sm font-bold text-brand-ink">Peças e materiais</h4>
          <CatalogPicker
            label="Adicionar peça"
            placeholder="Selecione uma peça..."
            options={catalog.products}
            onPick={(o) => add('PRODUCT', o)}
            describe={(o) => `${o.name} (${brlCents(o.cents)} · estoque ${o.stock ?? 0})`}
          />
          {list(products, 'Nenhuma peça.')}
        </section>

        <div className="grid gap-4 sm:grid-cols-2 items-end">
          <Field label="Desconto (R$, só nas peças)" hint={`Máximo: ${brlCents(totalProducts)}`}>
            <input inputMode="decimal" value={discountInput} onChange={(e) => setDiscountInput(e.target.value)} placeholder="0,00" className={inputCls} />
          </Field>
          <div className="rounded-xl bg-surface-muted p-3 text-sm space-y-1 tabular-nums">
            <p className="flex justify-between text-brand-graphite"><span>Total anterior</span><span>{brlCents(oldTotal)}</span></p>
            <p className="flex justify-between font-bold text-brand-ink"><span>Novo total</span><span>{brlCents(newTotal)}</span></p>
          </div>
        </div>

        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving} label={isDraft ? 'Salvar' : 'Salvar e enviar para aprovação'} />
      </form>
    </Modal>
  );
}
