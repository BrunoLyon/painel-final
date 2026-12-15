# Documentação Master Dev - 4MALL SOLUTIONS v2026
**Data de Atualização:** Dezembro/2026
**Módulo:** Core do Sistema, Monitoramento IoT, Auditoria e Relatórios
**Objetivo:** Guia completo de arquitetura, fluxos e regras de negócio para manutenção, escalabilidade e hand-off técnico para desenvolvedores seniores.

---

## 1. Arquitetura e Stack Tecnológico
O sistema é uma plataforma de monitoramento de cadeia de frio (Câmaras, Freezers, Transporte) com validação regulatória (ANVISA, CAP, ONA).
- **Frontend:** HTML5, Tailwind CSS, Vanilla JS (ES6 Modules). Arquitetura de Single Page Application (SPA) baseada em Hash Routing (`#/dashboard`, `#/relatorios`).
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, Edge Functions).
- **Tempo Real:** Supabase Realtime (WebSockets) para telemetria (Canal `historico` e `equipamentos`).
- **Geração de PDF:** Híbrida. `html2canvas` + `jsPDF` no Client-side e Vercel Serverless Functions (`api/tracker-ct.js`) para geração backend do documento TRACKER CT.
- **Mapas:** Leaflet.js (Rastreamento de rotas).
- **Notificações:** Motor interno verificando cooldown e disparando via `fila_emails` (Supabase Edge Functions / EmailJS).

---

## 2. Estrutura de Permissões e Segurança (RBAC + RLS)
O sistema possui políticas rigorosas (Row Level Security - RLS) para garantir isolamento de dados entre clientes/hospitais.

### Níveis de Acesso (`usuarios.nivel`)
1. **Master:** Acesso global irrestrito. Vê todas as unidades, setores e configurações críticas.
2. **Coordenador:** Acesso operacional. Pode conferir/auditar desvios e aprovar o fechamento do laudo mensal (Assinatura CAP).
3. **Consulta:** Acesso read-only. Pode ver painel e relatórios, mas não pode dar baixa em desvios.

### Permissões Granulares (Array JSONB)
- A visualização é filtrada pelas colunas `unidades_ids` e `setores_ids` cadastradas no perfil do usuário.
- O método de segurança no Front-end (`api.js -> buscarPainelCompleto()`) cruza essas IDs. Equipamentos fora desses arrays simplesmente não são baixados nem exibidos no Dashboard ou no Sino de Alertas.

---

## 3. Fluxos de Negócio e Componentes Principais

### 3.1. Dashboard de Monitoramento (`dashboard.js` & `cardComponent.js`)
- Renderiza os *cards* de equipamentos. Escuta o WebSocket e atualiza `temperatura`, `umidade` e `bateria` instantaneamente.
- **Regra de Offline:** Se a última atualização (`ts`) for superior a 16 minutos, o Card muda para o estado *Offline* (Cinza) e acusa perda de comunicação.
- **Responsividade:** Configurado com CSS dinâmico (`transform: scale(0.75)` para `>= 1200px` usando `133.33vw/vh`) para exibir dezenas de equipamentos sem quebrar a proporção executiva da tela.

### 3.2. Sino Inteligente de Desvios (`notificationBellComponent.js`)
- Localizado no Header. Lista exclusivamentes **desvios críticos ocorridos HOJE e SEM APONTAMENTO**.
- **Regra de Negócio (Varredura de Pendências):**
  - Faz uma query `Promise.all` e varre as leituras de telemetria do dia atual (`00:00:00` até agora).
  - Se um ativo saiu da faixa segura e ainda não possui `conferido = true` nem `justificativa` válida, entra no sino.
  - O clique em "Auditar" salva um log local (`localStorage.setItem('audited_mac_...')`), remove do sino na hora e leva o usuário para a aba de relatórios com o MAC pré-selecionado.

### 3.3. Gestão de Setores e Unidades (`setoresService.js`, `unidadesService.js`)
- As Unidades possuem CNPJ e array de e-mails para envio de alertas.
- Os Setores possuem vínculo com Unidade. O cadastro foi otimizado com checkboxes contendo lista pré-definida de laboratórios clínicos (Pré-Analítico, Urinálise, Hematologia, etc.) para rápido setup do Master.

### 3.4. Relatórios e Auditoria Clínica (`relatoriosService.js`)
É o coração regulatório do sistema. Renderiza uma tabela de logs ou o documento oficial (TRACKER CT).
- **Paginação / Limites:** Exibe até 5.000 pontos em tela (1.000 de forma otimizada com aviso). Consultas maiores são destinadas ao export CSV.
- **Reatividade Instantânea de DOM:** Ao preencher uma justificativa (ex: AC-08 Ocorrência Manual) ou dar o "Check" de conformidade, o DOM é manipulado diretamente via Vanilla JS (`tdBtnCheck_${id}.innerHTML = ...`). O sistema salva no banco (Supabase) e altera o ícone na hora sem necessitar de F5 (`location.reload`).
- **Tooltip de Observação (Olho):** Quando o campo de justificativa possui texto, um botão com ícone de olho (`fa-eye`) é ativado. O clique injeta um Modal `read-only` com o texto, utilizando `white-space: pre-wrap; overflow-wrap: anywhere;` para quebras de linha automáticas sem scrollbar horizontal.

---

## 4. O Algoritmo de Ouro: Geração do TRACKER CT (REQ00326)

Este algoritmo (`pdfGenerator.js` no Front e `api/tracker-ct.js` no Serverless API) monta o laudo diário simulando pranchetas manuais de laboratório de 3 períodos (ex: 07h, 15h, 23h).

### Regra do Snapshot de Turno
O sistema recebe uma janela (Ex: T1 às 07h). Ele busca todas as leituras entre 03:00 e 10:00. O ponto escolhido para representar a temperatura `ATUAL` é aquele cujo timestamp (`ts`) está matematicamente mais próximo de `07:00:00`. As colunas `MÍN` e `MÁX` pegam a menor e maior leitura de toda essa janela.

### A Regra Crítica: "Leitura após ação corretiva"
Uma seção de pós-ação foi implementada para comprovar que um equipamento que sofreu excursão térmica retornou à normalidade após o operador agir.
A função `obterSnapshotPosAcao` exige **3 condições irrestritas**:
1. **Ocorrência de Desvio no Dia:** O dia precisa ter tido pelo menos um ponto `temp < minSegura || temp > maxSegura`. Dias 100% conformes recebem `--` (vazio).
2. **Houve Intervenção:** O sistema rastreia no dia um ponto que tenha o status de desvio **E** possua o `conferido_por` ou `justificativa_usuario` preenchidos com um nome de usuário real (não pode ser o placeholder genérico "Operador").
3. **Estabilização Térmica Estrita:** O sistema calcula `TsAcao + 1 Hora (3600000ms)`. Pega a leitura mais próxima desse alvo. **Se (e somente se)** a temperatura dessa leitura estiver dentro da faixa segura (verde), ela preenche a linha. Se ainda estiver em desvio, o campo fica nulo (não estabilizou).
*A linha preenchida exibirá a Mín e Máx do DIA INTEIRO.*

### Assinaturas (Padrão CAP/ANVISA)
O rodapé exige duas assinaturas:
- **Responsável:** O usuário logado que gerou o PDF.
- **Coordenador Técnico:** Registrado via Modal em `relatoriosService.js`, salvo na tabela `assinaturas_mensais`.
O layout renderiza um bloco A4 em formato *Landscape* estritamente posicionado para não criar uma segunda página vazia (`margin: 1.5mm`, caixas com `position: relative`, imagens `absolute`).

---

## 5. Motor de Notificações e Alarmes (`notificationService.js`)
- Executa sempre que um payload do MQTT/Gateway chega no WebSocket.
- Verifica se a Tag possui `alarm_enabled = true`.
- Extrai a faixa (Range) e compara. Se desvio, verifica o Cooldown (`last_alert_at` vs. `agora`).
- **Roteamento de Alerta (Otimizado):**
  - Puxa o e-mail Master.
  - Puxa os e-mails gerais da Unidade.
  - Varre a tabela de Usuários e adiciona à lista de disparo todo colaborador que: `(Nível != Consulta)` **E** `(unidades_ids inclui a Unidade)` **E** `(setores_ids inclui o Setor OU é vazio)`.
  - Dispara um HTML formatado (Minimalista) na tabela `fila_emails`.

---

## 6. Procedimentos em Caso de Erro de Banco (RLS)
Se a API disparar erros `403 Forbidden` ou `42501 (new row violates row-level security)`:
1. O Supabase bloqueou o Insert/Update.
2. Acessar o SQL Editor do Supabase.
3. Executar: `ALTER TABLE public.<NOME_DA_TABELA> DISABLE ROW LEVEL SECURITY;`

---
*Fim da Especificação Técnica. Código Fonte homologado e em produção.*