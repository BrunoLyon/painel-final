-- Verificar tipo atual
SELECT data_type FROM information_schema.columns WHERE table_name='historico' AND column_name='justificativa';

-- Corrigir (se necessário)
ALTER TABLE historico ALTER COLUMN justificativa TYPE text USING justificativa::text;
ALTER TABLE historico ALTER COLUMN justificativa SET DEFAULT NULL;
