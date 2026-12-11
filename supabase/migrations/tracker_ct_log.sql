-- supabase/migrations/tracker_ct_log.sql
-- Tabela de auditoria de geração de TRACKER CT

CREATE TABLE IF NOT EXISTS tracker_ct_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mac text NOT NULL,
  mes_ano text NOT NULL,
  user_id text,
  user_nome text,
  gerado_em timestamptz NOT NULL DEFAULT now(),
  assinatura_id uuid,
  status text DEFAULT 'ok'
);

CREATE INDEX IF NOT EXISTS idx_tracker_ct_log_mac_mes ON tracker_ct_log (mac, mes_ano);
CREATE INDEX IF NOT EXISTS idx_tracker_ct_log_gerado_em ON tracker_ct_log (gerado_em);

-- Impedir assinatura duplicada (mac + mes_ano) em assinaturas_mensais (se não existir constraint)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'assinaturas_mensais_mac_mes_ano_unique'
  ) THEN
    ALTER TABLE assinaturas_mensais
      ADD CONSTRAINT assinaturas_mensais_mac_mes_ano_unique UNIQUE (mac, mes_ano);
  END IF;
EXCEPTION WHEN undefined_table THEN
  NULL;
WHEN unique_violation THEN
  NULL;
END $$;
