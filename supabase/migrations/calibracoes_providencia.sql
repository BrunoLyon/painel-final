ALTER TABLE public.equipamentos
ADD COLUMN IF NOT EXISTS calibracao_providencia text,
ADD COLUMN IF NOT EXISTS calibracao_responsavel text,
ADD COLUMN IF NOT EXISTS calibracao_data_agendada date,
ADD COLUMN IF NOT EXISTS calibracao_observacao text,
ADD COLUMN IF NOT EXISTS calibracao_ultimo_alerta_ts bigint;
