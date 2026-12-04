'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { fetchApi } from '@/services/api';
import { Field, FormError, Modal, ModalActions, errorMessage, inputCls } from '@/components/crud';
import { PROFILE_LABELS, type StaffProfile } from '@/services/permissions';
import {
  PAYMENT_OPTIONS,
  VALE_CATEGORY,
  brl,
  type ExpenseRow,
  type MechanicBalance,
  type StaffOption,
} from '@/services/financial';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Meio-dia local: a data não muda de dia ao converter para UTC. */
const noon = (v: string) => {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
};

/** Gera o recibo do vale (PDF para imprimir e assinar). Usado ao lançar e ao reimprimir pela lista. */
export async function printValeReceipt(
  vale: { id: string; beneficiary: string; role?: string | null; amount: number; date: string; paymentLabel: string; description?: string | null },
  companyName: string,
) {
  await (await import('@/lib/export-pdf')).exportValeReceiptPdf({ ...vale, companyName });
}

/**
 * Lançamento de vale (adiantamento) para mecânico ou funcionário da equipe.
 * Vira uma despesa da categoria "Vale", é descontado da comissão a receber de quem pediu
 * e, ao salvar um vale novo, já abre o recibo para as assinaturas.
 */
export function ValeModal({
  expense,
  staff,
  companyName,
  onClose,
}: {
  expense?: ExpenseRow | null;
  staff: StaffOption[];
  companyName: string;
  onClose: (changed: boolean) => void;
}) {
  // Mecânicos primeiro, depois o restante da equipe
  const options = useMemo(() => {
    const isMech = (s: StaffOption) => s.profile === 'MECANICO' || s.profile === 'MECANICO_CHEFE';
    return [...staff.filter(isMech), ...staff.filter((s) => !isMech(s))];
  }, [staff]);

  const [form, setForm] = useState({
    beneficiaryId: expense?.beneficiaryId ?? '',
    date: expense?.date ?? ymd(new Date()),
    amount: expense ? String(expense.amount) : '',
    paymentMethod: expense?.paymentMethod ?? 'CASH',
    paidBy: expense?.paidBy ?? 'CAIXA',
    notes: expense?.notes ?? '',
  });
  const [balances, setBalances] = useState<MechanicBalance[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    let alive = true;
    fetchApi<MechanicBalance[]>('/financial/balances', { errorToast: false })
      .then((b) => alive && setBalances(b))
      .catch(() => alive && setBalances([]));
    return () => {
      alive = false;
    };
  }, []);

  const person = options.find((s) => s.id === form.beneficiaryId);
  const amount = Number(form.amount) || 0;
  // Ao editar, o saldo do servidor já tem este vale descontado: devolve o valor antigo para comparar
  const current = (balances?.find((b) => b.mechanicId === form.beneficiaryId)?.balance ?? 0) + (expense && expense.beneficiaryId === form.beneficiaryId ? expense.amount : 0);
  const after = Math.round((current - amount) * 100) / 100;
  const overBalance = !!person && amount > 0 && balances !== null && after < 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!person) {
      setError('Selecione quem pediu o vale.');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      const description = `Vale - ${person.name}`;
      const saved = await fetchApi<{ id: string }>(expense ? `/financial/expenses/${expense.id}` : '/financial/expenses', {
        method: expense ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...(expense ? {} : { status: 'PAID' }),
          paidAt: noon(form.date),
          description,
          category: VALE_CATEGORY,
          amount,
          paymentMethod: form.paymentMethod,
          paidBy: form.paidBy,
          beneficiaryId: person.id,
          notes: form.notes.trim() || null,
        }),
      });
      if (!expense) {
        // Vale novo: abre o recibo para imprimir e assinar assim que é lançado
        await printValeReceipt(
          {
            id: saved.id,
            beneficiary: person.name,
            role: person.profile ? PROFILE_LABELS[person.profile as StaffProfile] : null,
            amount,
            date: form.date,
            paymentLabel: PAYMENT_OPTIONS.find((p) => p.key === form.paymentMethod)?.label ?? form.paymentMethod,
            description: form.notes.trim() || null,
          },
          companyName,
        ).catch(() => undefined); // o vale já foi lançado; se o PDF falhar, dá para reimprimir pela lista
      }
      onClose(true);
    } catch (err: unknown) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={expense ? 'Editar vale' : 'Novo vale'} onClose={() => onClose(false)}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Mecânico / funcionário que pediu o vale">
          <select required value={form.beneficiaryId} onChange={(e) => set('beneficiaryId', e.target.value)} className={inputCls}>
            <option value="">Selecione...</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.profile ? ` (${PROFILE_LABELS[s.profile as StaffProfile] ?? s.profile})` : ''}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <input type="date" required value={form.date} onChange={(e) => set('date', e.target.value)} className={`${inputCls} [color-scheme:light]`} />
          </Field>
          <Field label="Valor (R$)">
            <input type="number" required min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} className={inputCls} />
          </Field>
        </div>
        {person && balances !== null && (
          <div className="rounded-xl border border-line-soft bg-surface-offwhite/60 px-3 py-2 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <span className="text-brand-graphite">Comissão a receber agora</span>
              <b className="text-brand-ink">{brl(current)}</b>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-brand-graphite">Depois deste vale</span>
              <b className={after < 0 ? 'text-rose-700' : 'text-brand-ink'}>{brl(after)}</b>
            </div>
          </div>
        )}
        {overBalance && (
          <div role="alert" className="flex gap-2 rounded-xl border border-gold/40 bg-gold-muted/60 px-3 py-2 text-sm text-brand-ink">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
            <span>
              O vale é maior que a comissão a receber. O saldo de {person?.name} ficará negativo ({brl(after)}) e será descontado das próximas comissões.
            </span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quem pagou">
            <select required value={form.paidBy} onChange={(e) => set('paidBy', e.target.value)} className={inputCls}>
              <option value="CAIXA">Caixa da oficina</option>
              <option value="SOCIO">Sócio</option>
            </select>
          </Field>
          <Field label="Forma de pagamento">
            <select required value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)} className={inputCls}>
              {PAYMENT_OPTIONS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Observações">
          <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} />
        </Field>
        <p className="text-xs text-brand-steel">O valor é descontado da comissão a receber de quem pediu e aparece em Despesas. Ao lançar, o recibo abre para imprimir e assinar.</p>
        <FormError message={error} />
        <ModalActions onCancel={() => onClose(false)} saving={saving} label={expense ? 'Salvar' : 'Lançar e gerar recibo'} />
      </form>
    </Modal>
  );
}
