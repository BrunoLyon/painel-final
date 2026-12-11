-- ============================================================
-- ALL_MIGRATIONS.sql — Consolidado Painelfinal/4MALL
-- Execute manualmente no painel do Supabase (SQL Editor).
-- Idempotente: pode ser executado múltiplas vezes.
-- ============================================================

-- 1) Tabela tracker_ct_log
CREATE TABLE IF NOT EXISTS tracker_ct_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mac text NOT NULL,
  mes_ano text NOT NULL,
  user_id uuid,
  user_nome text,
  gerado_em timestamptz NOT NULL DEFAULT now(),
  assinatura_id uuid
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'idx_tracker_ct_log_mac_mes'
  ) THEN
    CREATE INDEX idx_tracker_ct_log_mac_mes ON tracker_ct_log (mac, mes_ano);
  END IF;
EXCEPTION WHEN duplicate_table THEN NULL;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tracker_ct_log_mac_mes_ano_unique'
  ) THEN
    ALTER TABLE tracker_ct_log ADD CONSTRAINT tracker_ct_log_mac_mes_ano_unique UNIQUE (mac, mes_ano);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2) Corrigir tipo da coluna justificativa em historico
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'historico' AND column_name = 'justificativa'
  ) THEN
    ALTER TABLE historico ALTER COLUMN justificativa TYPE text USING justificativa::text;
    ALTER TABLE historico ALTER COLUMN justificativa SET DEFAULT NULL;
  END IF;
EXCEPTION WHEN others THEN
  -- ignora se já for text ou erro de conversão
  NULL;
END $$;

-- 3) Garantir tabela assinaturas_mensais e constraint UNIQUE(mac, mes_ano)
CREATE TABLE IF NOT EXISTS assinaturas_mensais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mac text NOT NULL,
  mes_ano text NOT NULL,
  user_id uuid,
  user_nome text,
  user_cargo text,
  user_setor text,
  assinatura_url text,
  signed_at bigint
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'assinaturas_mensais_mac_mes_ano_unique'
  ) THEN
    ALTER TABLE assinaturas_mensais ADD CONSTRAINT assinaturas_mensais_mac_mes_ano_unique UNIQUE (mac, mes_ano);
  END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Fim
