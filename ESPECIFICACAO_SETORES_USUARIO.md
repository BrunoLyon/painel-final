# Especificação Técnica e Plano de Execução: Permissões Granulares por Setor no Cadastro de Usuários

**Versão:** 1.0.0 (Produção Safe)  
**Objetivo:** Substituir digitação livre de setores por entidades cadastradas e implementar restrição granular de acesso por **Setores por Unidade** no cadastro de usuários, garantindo que operadores/consultas visualizem apenas ativos das unidades e setores delegados a eles.

---

## 1. Arquitetura da Solução

### 1.1. Alterações no Banco de Dados (Supabase)
- **Tabela `usuarios`:** Adicionar a coluna `setores_ids` (tipo `jsonb` ou `text[]`) para armazenar os IDs/nomes dos setores permitidos para aquele usuário.
- **Tabela `setores`:** Garantir que todos os setores estejam devidamente cadastrados vinculados às suas respectivas unidades (`unidade_id`).

---

## 2. Plano de Execução em 4 Fases (Zero Downtime / Produção Safe)

### **Fase 1: Preparação do Banco de Dados**
1. Verificar e garantir a existência da coluna `setores_ids` na tabela `usuarios`.
2. Garantir integridade da tabela `setores` (`id`, `nome_setor`, `unidade_id`).

### **Fase 2: Atualização da Camada de Dados (`api.js`)**
1. Implementar o método helper `_getSetoresPermitidos(user)` em `DataService`:
   - Se o usuário for `master`, retorna `null` (sem restrição de setor).
   - Se possuir `setores_ids` preenchido, extrai e retorna a lista de IDs permitidos.
2. Atualizar `buscarPainelCompleto()` e demais buscas de ativos para filtrar opcionalmente por `setores_ids` quando o usuário não for master.

### **Fase 3: Interface de Gestão de Usuários (`usuarios.js`)**
1. Atualizar o modal de cadastro/edição de usuários para exibir checkboxes ou multi-select de **Setores** organizados por Unidade.
2. Salvar o array `setores_ids` no payload de criação/atualização do usuário.

### **Fase 4: Validação e Testes em Produção**
1. Testar acesso com usuário restrito a uma unidade e setor específico (validar Dashboard, Alarmes e Relatórios).
2. Validar acesso irrestrito do perfil `master`.

---

## 3. Sugestões de Melhorias de Usabilidade
- **Seleção Dinâmica por Unidade:** Ao marcar uma Unidade no cadastro do usuário, o sistema expande automaticamente os setores pertencentes àquela unidade para que o Master possa tichá-los individualmente.
- **Herança Inteligente:** Se nenhum setor for marcado em uma unidade permitida, o sistema pode opcionalmente permitir todos os setores daquela unidade (comportamento legado), ou exigir seleção explícita para maior segurança clínica.
