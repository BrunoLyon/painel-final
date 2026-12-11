# 📘 Documentação Técnica e Operacional Oficial: Plataforma 4MALL Solutions v3.0

> **DOCUMENTO MESTRE DE ARQUITETURA E OPERAÇÃO**  
> **Versão:** 3.0.FINAL (Produção)  
> **Plataforma:** 4MALL Solutions — Monitoramento Térmico, Umidade e Rastreio de Ativos  
> **Acesso Web Oficial:** `https://dasa.4mallsolutions.com.br`  
> **Versão Mobile PWA:** `https://dasa.4mallsolutions.com.br/mobile.html`  

---

## 🏛️ 1. Arquitetura da Infraestrutura e Nuvem

A plataforma **4MALL Solutions** é construída sobre uma arquitetura híbrida de altíssima disponibilidade, projetada para atender rigorosamente às normas regulatórias **ANVISA (RDC 430 e RDC 653)** e **ISO 17025**.

```
[ Beacons BLE 5.0 ] ──> [ Gateways KKM KG04 ] ──> [ Deno Edge Function (SP) ]
  (Tags & Sondas)         (Infraestrutura)             │
                                                       ▼
[ Web App / Mobile ] <── [ Supabase Realtime DB ] <── [ Ingestão e Processamento ]
 (Painel & Laudos)         (Região São Paulo)          │
                                                       ▼
                                             [ Robô Resend V3 ] ──> [ E-mails de Alerta ]
```

### 💻 Stack Tecnológica:
- **Banco de Dados:** PostgreSQL Gerenciado no Supabase (Região **São Paulo / América do Sul**, latência < 50ms).
- **Hospedagem Web:** Vercel Global Edge Network.
- **Engine de E-mails:** Resend V3 API com disparo via Trigger Postgres em tempo real (`fila_emails`).
- **Ingestão IoT:** Supabase Deno Edge Function (`kg04-ingest`) com parsing em milissegundos (< 5ms) de pacotes Bluetooth KKM.
- **Dispositivos Bluetooth:** BLE 5.0 Low Energy (Modelos: `Tag Digital`, `Tag Fixa`, `T SONDA`, `TH SONDA` e `Padrão Sonda`).

---

## 🤖 2. Robôs de Automação e Triggers em Segundo Plano

A inteligência da plataforma opera através de 4 robôs autônomos no banco de dados:

### 2.1. Robô Sentinela de Infraestrutura (`limpar_gateways_offline()`)
- **Frequência:** Execução automatizada via `pg_cron` no Postgres a cada 5 a 10 minutos.
- **Regra de Funcionamento:** Varre a tabela `gateways_kkm`. Se um receptor passar mais de **10 minutos** sem enviar sinal (*heartbeat*):
  1. Atualiza o status visual para `online = false` no banco de dados.
  2. Verifica se o **Sino do Gateway** (`alarm_enabled`) está ativado pelo usuário Master.
  3. Se ativado, insere um e-mail de alerta de queda de infraestrutura na tabela `fila_emails`.
  4. Mantém rotina de insistência de notificação a cada 10 minutos enquanto o Gateway permanecer offline.

### 2.2. Robô de Disparo Instantâneo de E-mails (`trigger_envio_resend_oficial`)
- **Frequência:** Trigger em tempo real ativado em todo `INSERT` na tabela `fila_emails`.
- **Regra de Funcionamento:** Captura os dados da fila, monta o payload e faz um HTTP POST seguro para a API do **Resend V3**, entregando alertas de desvio térmico, quedas de Gateway e chamados do Mallo em menos de 3 segundos na caixa de entrada do cliente.

### 2.3. Robô de Gestão de Usuários Mestre (`criar_usuario_mestre` e `atualizar_senha_mestre`)
- **Procedures SQL (`rpc`):** Permitem ao usuário de nível `Master` cadastrar novos logins diretamente na tabela de autenticação nativa do Supabase (`auth.users`) e redefinir senhas de acesso de qualquer operador sem necessidade de e-mails de confirmação.

### 2.4. Robô Ingestor IoT (`kg04-ingest` — Deno Edge Function)
- **Função:** Recebe os pacotes HTTP POST dos Gateways KKM.
- **Proteção Isolada por Item (`try / catch`):** Cada tag ou sonda do lote é processada dentro de um bloco de proteção individual. Se um sensor enviar dados corrompidos, ele é isolado e as outras tags continuam sendo gravadas normalmente, eliminando o erro 500 que derrubava equipamentos.
- **Deduplicação Inteligente (SHA-256):** Gera um *fingerprint* único por leitura (`kkm_insert_leitura`), impedindo duplicidade de registros no histórico.

---

## 🏢 3. Estrutura Multi-Unidades e Níveis de Permissão

A plataforma suporta gestão isolada ou multi-unidades através do campo `unidades_ids` no cadastro do usuário:

| Nível de Acesso | Abrangência | Permissões |
| :--- | :--- | :--- |
| **`MASTER`** | Global (Todas as Unidades) | Acesso irrestrito a todos os módulos, criação/edição de usuários, alteração de ranges, edição de gateways e silenciamento de sinos. |
| **`COORDENADOR`** | Unidades Selecionadas (`unidades_ids`) | Visualização e gestão dos ativos das unidades atribuídas. Pode alterar motorista/rota, responder justificativas ANVISA, exportar relatórios e abrir chamados. |
| **`CONSULTA`** | Unidades Selecionadas (`unidades_ids`) | Apenas leitura e consulta dos ativos das unidades atribuídas. Pode exportar relatórios e visualizar gráficos. |

> **Filtro Nativo no Banco (`api.js`):** Todas as consultas (`equipamentos`, `unidades`, `setores`, `gateways_kkm`) aplicam a cláusula `.in('unidade_id', unidadesPermitidas)`, garantindo isolamento total entre clientes.

---

## 📦 4. Tipos e Modelos de Equipamentos Suportados

A plataforma diferencia a usabilidade e a exibição de acordo com a aplicação do sensor:

| Modelo | Aplicação | Exibição da Telemetria | Rota / Motorista | Rastreio de Rota |
| :--- | :--- | :---: | :---: | :---: |
| **`Tag Digital`** | Maletas / Caixas de Transporte | Temperatura + Umidade (`% HR`) | ✅ Sim (Editável) | ✅ Ativo no Mapa |
| **`Tag Fixa`** | Bicos de Salas / Salas Limpas | Temperatura + Umidade (`% HR`) | ❌ Oculto (`—`) | ❌ Oculto |
| **`T SONDA`** | Geladeiras / Freezers Fixos | Apenas Temperatura (`°C`) | ❌ Oculto (`—`) | ❌ Oculto |
| **`TH SONDA`** | Câmaras Frias / Estufas Fixas | Temperatura + Umidade (`% HR`) | ❌ Oculto (`—`) | ❌ Oculto |
| **`Padrão Sonda`**| Modelo Sonda Legado | Apenas Temperatura (`°C`) | ❌ Oculto (`—`) | ❌ Oculto |

---

## 💻 5. Módulos do Painel Web (`index.html`)

### 5.1. Dashboard em Tempo Real (`dashboard.js` & `cardComponent.js`)
- **Sintonização Realtime:** Atualização automática dos cards via WebSockets sem piscar a tela ou precisar de F5.
- **Classificação de Status (16 Minutos):**
  - 🟢 **Online:** Comunicação recebida nos últimos **16 minutos**.
  - 🔴 **Offline:** Sem comunicação há mais de **16 minutos**.
- **Cards Interativos:** Exibição do Nome do Ativo, **Local de Instalação** (*ex: "Câmara de Vacinas #02"*), Modelo, Série, Nível de Bateria, Temperatura e Umidade.
- **Sino de Alerta por Card:** Permite silenciar o aviso sonoro/visual de uma tag específica.

### 5.2. Gestão de Equipamentos (`equipamentosService.js`)
- Cadastramento individual ou em massa de ativos.
- Vinculação de Unidade, Setor de Operação, Responsável, Rota Oficial e **Local de Instalação**.
- Controle de **Certificados de Calibração RBC**, Data de Vencimento e Padrões de Calibração (Padrão 01, 02 e 03).
- Exportação da frota completa em planilha CSV com 22 colunas.

### 5.3. Central de Relatórios & Auditoria ANVISA (`relatoriosService.js`)
- **Filtros por Período:** Atalhos rápidos `12H`, `24H`, `48H`, `7D`, `15D` e `30D` com sincronização automática das caixas de data/hora.
- **Tabela de Auditoria:** Identificação de pontos `OK` (verde) e `DESVIO` (vermelho).
- **Justificativa do Desvio (ANVISA):** Campo de digitação direta na linha do desvio (limite de 90 caracteres) com salvamento no banco.
- **Coluna do Responsável:** Grava automaticamente o Nome do Usuário Logado que digitou a justificativa.
- **Exportação CSV:** Planilha com 15 colunas incluindo Justificativa e Responsável.

### 5.4. Motor de Impressão Nativa Ultrarrápida (< 0.5s) (`pdfGenerator.js`)
- **Velocidade Extrema:** Montagem do laudo A4 em memória e disparo da janela de impressão nativa em **menos de 0.5 segundos** (mesmo para relatórios de 30 a 60 dias com milhares de pontos).
- **Desvínculo de Processo (`noopener,noreferrer`):** A aba principal do site **NUNCA trava ou congela** enquanto a janela de impressão permanece aberta.
- **Nomes Sanitizados:** Arquivos sem acentos ou símbolos de graus (`°`), eliminando o bloqueio de *"Download não seguro"* do Chrome.
- **Laudo A4 Oficial:** Inclui Logo da 4MALL, Dados do Solicitante, Ficha do Instrumento, Tolerância Mín/Máx/Média, Registros de Telemetria, Justificativas, Assinatura do Responsável e Carimbo da Unidade.

### 5.5. Central de Alarmes (`alarmesService.js` / `notificationService.js`)
- Configuração de Range Global de Temperatura (Mínima e Máxima).
- Tempo de Cooldown (intervalo de pausa entre e-mails de alerta repetidos).
- Lista de e-mails para envio de alertas de emergência.
- Alerta sonoro (*beep*) no navegador durante desvios térmicos.

### 5.6. Rastreamento de Rota (`rotaService.js`)
- Mapa interativo (OpenStreetMap / Satélite Esri) via Leaflet.js.
- Exibe o histórico de trajeto, paradas e temperaturas das **Tags Digitais (Móveis)** em trânsito.
- Oculta automaticamente equipamentos fixos do seletor de rotas.

### 5.7. Infraestrutura Gateways (`gatewaysService.js`)
- Tabela com status dos receptores KKM (MAC, IP Local, Porta, Firmware, Última Comunicação e Status Online/Offline).
- **Sino de Alerta Exclusivo Master (`alarm_enabled`):** Permite ligar ou desligar os alertas de e-mail de queda de um Gateway específico.

### 5.8. Mallo Assistente 4MALL (`assistantService.js`)
- Widget flutuante de atendimento com a mascote do Mallo (raposa cibernética).
- Abertura de chamados em 3 categorias (*Equipamento com Problema, Solicitar Acesso/Unidade, Dúvidas*).
- Validação obrigatória de **Nome do Solicitante** e **Telefone/WhatsApp** `(11) 9xxxx-xxxx` com máscara contra digitação de letras.
- Seletor de equipamentos interno por cards scrolláveis.
- Envio automático de e-mail HTML formatado para `chamados@4mallsolutions.com.br`.

---

## 📱 6. Aplicativo Mobile PWA (`mobile.html`)

- **Interface Mobile Nativa:** Layout responsivo otimizado para celulares e tablets.
- **Navegação por Abas Inferiores:**
  - 📊 **Painel:** Cards de ativos com botão de atualizar e busca por nome/MAC.
  - 🔔 **Alertas:** Lista isolada contendo apenas os equipamentos que estão em desvio.
  - 📡 **Infra:** Status de conexão de todos os Gateways da unidade.
  - 👤 **Perfil:** Dados do usuário logado, link direto para WhatsApp Suporte e botão de Logout.
- **Modo Escuro Industrial (Dark Mode):** Alternador Sol/Lua com salvamento de preferência no `localStorage`.
- **Cards Anticansaço Visual:** Destaque de alerta em borda vermelha suave sem fundo agressivo.

---

## 🎨 7. Identidade Visual & Usabilidade

- **Favicon Oficial SVG:** Ícone com o número **`4`** em branco em negrito sobre quadrado arredondado verde-água (`#00a4a6`).
- **Botão "Voltar ao Dashboard":** Padronizado no canto superior direito de **todas** as páginas secundárias do sistema.
- **Navegação Segura:** Redirecionamento inteligente ao deslogar mantendo o fluxo entre Web e Mobile.

---

> **Conclusão:** A plataforma **4MALL Solutions v3.0** está **100% pronta, auditada e em produção**, entregando velocidade, segurança regulatória e autonomia para operações críticas da cadeia de frio.
