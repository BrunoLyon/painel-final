# Especificação Técnica de Requisitos (ETR): Seção "Leitura após ação corretiva" (TRACKER CT)

**Versão:** 1.0.0  
**Módulo:** Relatórios e Auditoria (TRACKER CT / Tracker CT)  
**Destinatário:** Equipe de Desenvolvimento / Desenvolvedor Full-Stack  

---

## 1. Objetivo do Requisito
Automatizar o preenchimento da seção **"Leitura após ação corretiva"** no relatório mensal de monitoramento contínuo (TRACKER CT), garantindo rastreabilidade regulatória (ANVISA / CAP / ONA) para o acompanhamento de estabilização térmica após desvios de temperatura.

---

## 2. Regras de Negócio e Critérios de Aceite

### Critério 1: Inibição em Dias Conformes (Regra Anti-Falso Positivo)
- Se um determinado dia $D$ do mês apresentou **100% de leituras dentro da faixa segura** (ou seja, nenhum registro de temperatura ultrapassou o teto máximo ou o piso mínimo do range de calibração do ativo), a tabela de **"Leitura após ação corretiva"** para aquele dia deve permanecer **estritamente em branco (`--`)**.
- Sob hipótese alguma dias sem desvios térmicos devem gerar entradas na pós-ação.

### Critério 2: Gatilho de Desvio com Apontamento Humano
- Para que a seção de pós-ação seja acionada em um dia $D$, é obrigatório que ocorram **duas condições simultâneas**:
  1. Houve pelo menos uma leitura de telemetria com **desvio térmico real** (`temp < minRef || temp > maxRef`).
  2. O operador/analista realizou o **apontamento de status ou conferência** no sistema (`conferido === true` OU preencheu uma justificativa válida como códigos `AC-xx` ou descrições no histórico).
- Sem o apontamento ativo do operador, o sistema não gera a pós-ação.

### Critério 3: Janela de Estabilização (1 Hora Após a Ação)
- Identificado o ponto de desvio e tratativa ($T_{acao}$), o sistema deve filtrar as leituras de telemetria do mesmo dia que ocorreram estritamente após $T_{acao}$ ($T > T_{acao}$).
- O sistema deve buscar a leitura mais próxima situada **exatamente 1 hora após** ($T_{acao} + 60\text{ minutos}$).
- **Trava de Qualidade:** A temperatura dessa leitura pós-ação **deve estar obrigatoriamente dentro da faixa segura** (`minRef <= temp <= maxRef`). Caso o equipamento ainda esteja fora da faixa (não estabilizado), o preenchimento deve ser abortado (retornando `--`).

### Critério 4: Atribuição Correta do Responsável
- O campo **Responsável** deve exibir o nome exato do usuário logado que efetuou a conferência ou salvou a justificativa (`pontoAcao.justificativa_usuario || pontoAcao.conferido_por`).
- É terminantemente proibido exibir rótulos genéricos (como `"Operador"`) ou deixar o nome em branco caso haja tratativa registrada.

---

## 3. Mapeamento das Colunas da Seção

| Coluna | Regra de Preenchimento |
| :--- | :--- |
| **HORA** | Horário formatado (`HH:MM`) da leitura de estabilização (capturada ~1 hora após o desvio tratado). |
| **ATUAL** | Temperatura exata registrada no momento da estabilização. |
| **MÍN.** | Menor temperatura registrada em todo o dia $D$. |
| **MÁX.** | Maior temperatura registrada em todo o dia $D$. |
| **RESPONSÁVEL** | Nome do analista/responsável que executou a conferência ou o apontamento da ação corretiva. |
