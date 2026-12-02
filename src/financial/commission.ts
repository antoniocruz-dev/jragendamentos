import { Prisma, WorkOrderItemType } from '@prisma/client';
import { COMMISSION_RATE, D, type Dec } from './financial-calc.js';

type Db = Prisma.TransactionClient | { user: Prisma.TransactionClient['user'] };

/** % atual de comissão de cada mecânico (users.commission_rate), para prévias de OS não faturadas. */
export async function currentCommissionRates(db: Db): Promise<Map<string, Dec>> {
  const users = await db.user.findMany({ where: { role: { not: 'CLIENT' } }, select: { id: true, commissionRate: true } });
  return new Map(users.map((u) => [u.id, D(u.commissionRate)]));
}

/**
 * Congela no faturamento a % de comissão de cada serviço: a do mecânico do serviço (ou do responsável).
 * Mudar a % do mecânico depois não altera OS já faturadas. Devolve a % do responsável (vai em work_orders).
 */
export async function freezeCommissionRates(tx: Prisma.TransactionClient, workOrderId: string, operatorId: string | null) {
  const items = await tx.workOrderItem.findMany({
    where: { workOrderId, itemType: WorkOrderItemType.SERVICE },
    select: { id: true, mechanicId: true },
  });
  const ids = [...new Set([operatorId, ...items.map((i) => i.mechanicId)].filter((id): id is string => !!id))];
  const users = await tx.user.findMany({ where: { id: { in: ids } }, select: { id: true, commissionRate: true } });
  const rateOf = new Map(users.map((u) => [u.id, u.commissionRate]));

  for (const item of items) {
    const who = item.mechanicId || operatorId;
    // Serviço sem mecânico e OS sem responsável: sem comissão
    await tx.workOrderItem.update({
      where: { id: item.id },
      data: { commissionRate: who ? (rateOf.get(who) ?? COMMISSION_RATE) : null },
    });
  }
  return operatorId ? (rateOf.get(operatorId) ?? COMMISSION_RATE) : null;
}

/** Estorno do faturamento: a % volta a ser a atual até o próximo faturamento. */
export async function clearCommissionRates(tx: Prisma.TransactionClient, workOrderId: string) {
  await tx.workOrderItem.updateMany({ where: { workOrderId }, data: { commissionRate: null } });
}
