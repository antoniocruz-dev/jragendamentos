# Business Rules & Domain Knowledge

Rules the code must never violate. The "Known gaps" section lists where the current code
still diverges from them; do not "fix" those silently, they are tracked as separate work.

## Work order (O.S.) flow

- Status flow: DRAFT → QUOTE → APPROVED → IN_PROGRESS ⇄ WAITING_PARTS / TESTING → COMPLETED → BILLED. BILLED and CANCELLED are final.
  Valid transitions: `allowedTransitions` in `src/work-orders/work-orders.service.ts`.
- **Only the client approves a quote, through the client portal.** Staff never approve on the client's behalf.
- Stock is deducted only at approval. Missing parts send the O.S. to WAITING_PARTS.
- **Editing parts and services** (approved by the owner on 2026-12-02, extended to every status the same day): any O.S. not BILLED or CANCELLED (DRAFT, QUOTE, APPROVED, IN_PROGRESS, WAITING_PARTS, TESTING, COMPLETED) can have reported issue, technical notes, discount, parts and services edited by Administrador/Gerente Geral (`PUT /work-orders/:id`, `updateItems`). Existing items keep their frozen price and cost; new items take the current catalog price. DRAFT stays DRAFT; every other status goes back to QUOTE (`budgetStatus` PENDING) so the client approves again in the portal; editing a COMPLETED O.S. counts as a reopen (`reopenCount + 1`). Reserved parts return to stock until the new approval, and an `ALTERACAO_ORCAMENTO` observation is logged. A BILLED O.S. must be reversed first.
- **PIX paid with an outdated amount:** if the Mercado Pago webhook reports an approved payment whose amount differs from the O.S.'s current `finalAmount` (Pix generated before an edit), the payment is logged but the O.S. is NOT billed, and a Dashboard alert asks the staff to check and register it manually.
- Cancelling requires a reason. Cancelling a BILLED O.S. is Administrator-only with explicit confirmation; cash and stock are NOT reverted automatically (a manual refund pendency is created for audit).

## Financial and fiscal

- **Discount applies only to products (parts).** It never reduces labor, ISS base, or mechanic commission, and it can never exceed the parts total (creating or billing an O.S. with a larger discount is rejected).
- Per billed O.S.: parts sale = parts total − discount; labor = services total (no discount); total billed = parts sale + labor; gross profit = billed − parts cost.
- ISS = labor × ISS rate (parts are outside the ISS base, they fall under ICMS).
- **Commission is per mechanic** (`users.commission_rate`, default 50%), editable on the Team screen by Administrador and Gerente Geral only (approved by the owner on 2026-12-02). At billing, each service item freezes its mechanic's rate in `work_order_items.commission_rate` (`freezeCommissionRates` in `src/financial/commission.ts`, called by manual billing and the PIX webhook); changing a rate later only affects O.S.s billed afterwards. Reversing a billing clears the frozen rates. Billed O.S.s from before this change have no frozen rate and keep using `COMMISSION_RATE` (50%).
- **Several mechanics per O.S.:** each service item can have its own mechanic (`work_order_items.mechanic_id`); the O.S. `operator` is the responsible mechanic and keeps the services without one. Each mechanic gets their own % of the value of their own services. `computeOrder` returns the split in `byMechanic` (with each `rate`); the O.S. commission is the sum of the parts.
- **Vale (adiantamento)** (approved by the owner on 2026-12-04): Despesas > "Novo vale" lets the Financeiro register an advance to a mechanic or any active staff member (`cash_transactions`, category `VALE`, `beneficiaryId` = who asked). It is always created already PAID (never a payable) and is subtracted from that person's commission balance: `balance = commission − commission payments − vales` (`mechanicBalances` in `src/financial/financial.service.ts`). It shows in Despesas and in the expenses total, but, like a commission payment, does NOT reduce the result again (the commission is already a cost of the O.S.). A vale larger than the balance is allowed with a warning: the balance goes negative and is discounted from the next commissions. Saving a new vale opens the receipt (`exportValeReceiptPdf`) to be signed by the employee and by the Financeiro; it can be reprinted from the expense row.
- **O.S. result = gross profit − ISS − commission.**
- Values must be exact: `Prisma.Decimal` only, rounded to cents (half up) per O.S. and only then summed. Values are frozen at billing; later edits to rates or costs never rewrite billed O.S.s. One exception was approved by the owner on 2026-11-26: when "discount only on parts" and the fixed 50% commission were adopted, already billed O.S.s started being calculated by the new rule (labor, ISS and commission are derived by `computeOrder`, not stored). If a legacy O.S. has a discount larger than its parts total, the excess still comes out of labor so the billed total keeps matching the cash received.
- The system does NOT issue fiscal documents (no NFS-e/NF-e); it only calculates taxes for control.
- Tax regime (SIMPLES_NACIONAL, LUCRO_PRESUMIDO, LUCRO_REAL, MEI) is set in the fiscal settings and must follow current Brazilian legislation. Never hardcode a rate or invent one: ISS is municipal (shop is in Parauapebas, PA; LC 116/2003 allows 2%-5%), Simples Nacional collects ISS inside the DAS, MEI pays a fixed amount. Rates are configurable and must be confirmed with the shop's accountant.

## Payments

- Payment is via Mercado Pago PIX (migrating to Nubank) or recorded manually. Receiving payment moves the O.S. to BILLED and posts the cash entry in one transaction.

## No duplicate records (global)

- The system never accepts a duplicate record; the API answers 409 with a message in Portuguese and the screen shows it (error toast from `fetchApi`). Approved by the owner on 2026-11-27.
- What counts as a duplicate (checks in `src/common/duplicates.ts` and in each service):
  - Client: same CPF/CNPJ, same phone (digits only, with or without 55) or same e-mail (case-insensitive). The client portal "Primeiro acesso" links to the existing client instead of creating another.
  - Vehicle: same license plate. Staff user: same e-mail.
  - Service / part: same name ignoring accents, case and extra spaces (an inactive one also counts: reactivate it instead). Part: also same SKU.
  - Appointment: any active appointment overlapping the same time slot.
- On edit the check only runs when the field changes, so an old duplicate stays editable in its other fields.

## Known gaps between rules and code (pending fixes)

1. Staff profiles (Administrador, Gerente Geral, Auxiliar Administrativo) can still approve quotes: `PATCH /work-orders/:id/approve` and the status update path (`src/work-orders/work-orders.service.ts`, `APPROVER_PROFILES`). Should be client-only via the portal.
