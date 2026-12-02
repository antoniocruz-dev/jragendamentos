-- Comissão (%) congelada por serviço no faturamento
ALTER TABLE "work_order_items" ADD COLUMN "commission_rate" DECIMAL(5,2);

-- Histórico de alteração de peças/serviços de OS reaberta
ALTER TYPE "ObservationType" ADD VALUE 'ALTERACAO_ORCAMENTO';
