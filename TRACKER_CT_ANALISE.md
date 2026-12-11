# Análise TRACKER CT (Tracker CT) — Relatórios

## 1. Funções/módulos envolvidos

- `js/services/relatoriosService.js`
  - `abrirModalTracker CT()`: monta modal de seleção de mês/ano/turnos (h1/h2/h3) e botões TRACKER CT e Assinar Mês (CAP).
  - `atrelarEventosJustificativa()`: onchange dos inputs `.input-justificativa-rel`; salva via `DataService.salvarJustificativaHistorico`; AC-08 abre modal customizado.
  - Renderização da tabela de histórico com filtros (período, equipamento, TODOS/individual).
- `js/services/pdfGenerator.js`
  - `gerarRelatorioTracker CT(mac, dados, configAlarme, mesAnoStr, horariosTurnos, existingWindow)`: gera HTML do laudo (frontend legado) e abre em popup.
  - `gerarRelatorio(...)`: laudo simples (não afetado).
- `api/tracker-ct.js`: endpoint serverless que recebe {mac, mes, ano, h1, h2, h3}, valida, consulta Supabase, renderiza HTML completo, registra auditoria.
- `js/api.js` (DataService): `buscarHistoricoPeriodo`, `buscarEquipamento`, `buscarUnidade`, `buscarAssinaturaMensal`, `salvarAssinaturaMensal`, `salvarJustificativaHistorico`.

## 2. Bugs conhecidos / potenciais

- Frontend ainda usa geração local em popup (bloqueio de popup, performance) — migração para backend parcial.
- `relatoriosService.js` ainda chama `PDFGenerator.gerarRelatorioTracker CT` localmente (não usa endpoint) após tentativa de refatoração que falhou por mismatch de whitespace.
- Limites de exibição: 5000 (TODOS) / 10000 (individual) — pode sobrecarregar DOM em períodos longos.
- Timezone: frontend usa `getHours()` do navegador (ok local), backend usa `America/Sao_Paulo` via Intl.
- Formato de MAC: validação no backend aceita 12 hex sem separador ou 17 com colons; pode aceitar inválidos.
- Coluna `justificativa` pode ser INTEGER no Supabase (migration criada, não executada).
- `assinatura_url` validado no backend (http/https); frontend não valida antes de enviar.
- Popup-blocker: frontend abre `window.open('about:blank')` sincronamente; pode ser bloqueado.
- Dados ausentes: histórico vazio retorna 200 com mensagem (não 204).
- Auditoria: insert em tracker_ct_log loga erro mas não falha a resposta.
- Cache de URL não implementado (Map sugerido, não aplicado).
- AC-08 texto livre: modal customizado implementado; limite 50 chars.

## 3. Fluxo completo do usuário

1. Seleciona equipamento na aba Relatórios.
2. Clica em 'TRACKER CT' (btnImprimirREQ) → verifica modo TODOS → abre modal.
3. Modal: seleciona mês/ano e horários dos 3 turnos.
4. Opcional: 'Assinar Mês (CAP)' (Master/Coordenador) salva assinatura em assinaturas_mensais.
5. Clica 'TRACKER CT' → abre popup about:blank → busca histórico → (legado) gera HTML local e escreve no popup; (backend) fetch /api/tracker-ct e renderiza.
6. Laudo exibe tabela por dia/turno, subtotais, assinatura CAP, legenda AC.

## 4. Tabelas Supabase envolvidas

- `historico` (mac, temp, hum, ts, justificativa, conferido, conferido_por, conferido_ts, justificativa_usuario)
- `equipamentos` (mac, nome, tipo, modelo, setor_nome, local_instalacao, numero_serie, unidade_id, range_especifico, data_venc_cal)
- `unidades` (nome_unidade, cnpj)
- `assinaturas_mensais` (mac, mes_ano, user_nome, user_cargo, user_setor, assinatura_url, signed_at)
- `tracker_ct_log` (auditoria: mac, mes_ano, user_id, user_nome, gerado_em, assinatura_id)
- `config_alarmes` (temp_min, temp_max) — usado no frontend legado.

## 5. Pontos de falha

- Popup-blocker no navegador.
- Timeout em consultas Supabase (mitigado com limit 10000).
- Dados ausentes (equipamento não encontrado → 404; histórico vazio → 200 mensagem).
- Mês futuro → 400.
- Turnos inválidos → 400.
- Variáveis de ambiente ausentes → 500.
- Execução de migrations não aplicada (usuário deve rodar manualmente).
- Incompatibilidade frontend/backend (frontend ainda legado).
