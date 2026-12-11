# Documentação do Projeto Painelfinal

## 1. Visão Geral
O **Painelfinal** é um sistema de monitoramento desenvolvido para a **4mall Solutions**. Ele utiliza uma arquitetura de Single Page Application (SPA) baseada em JavaScript Vanilla (ESM) e Tailwind CSS, integrado ao Firebase (Firestore) para persistência de dados.

## 2. Estrutura de Pastas e Arquivos

### Raiz do Projeto
- `index.html`: Ponto de entrada principal da aplicação após o login. Contém o layout (Sidebar, Topbar, Conteúdo Principal) e o roteador básico.
- `login.html`: Interface de autenticação do usuário.
- `package.json`: Configurações do Vite (Build Tool) e dependências de desenvolvimento.
- `firebase.json` & `.firebaserc`: Configurações de deploy e hosting do Firebase.

### Diretório `js/`
- `firebase-config.js`: Configuração e inicialização da instância principal do Firebase (banco de usuários e unidades).
- `firebase-leituras-config.js`: Configuração da instância secundária do Firebase (específica para leituras de sensores/tags).
- **`js/components/`**: Componentes de UI reutilizáveis.
  - `cardComponent.js`: Templates para cartões de informação.
  - `modalComponent.js`: Templates para janelas modais.
- **`js/services/`**: Lógica de negócio e serviços de dados.
  - `login.js`: Gerencia a sessão, validação de usuários e eventos da tela de login.
  - `sidebarTreeService.js`: Reconstrói dinamicamente a árvore de navegação na sidebar com base nas unidades e equipamentos cadastrados.
  - `dashboard.js`: Lógica de renderização e processamento de dados para a visão principal.
  - `unidadesService.js`, `usuarios.js`, `equipamentosService.js`, `relatoriosService.js`, `alarmesService.js`: Módulos responsáveis por renderizar suas respectivas views e interagir com o Firestore.
  - `tagDetailService.js`: Detalhamento específico de um equipamento/tag (gráficos, histórico).

## 3. Fluxo de Funcionamento
1. **Autenticação**: O usuário acessa `login.html`. Ao autenticar, os dados são salvos no `localStorage` sob a chave `usuarioLogado`.
2. **Inicialização**: `index.html` chama `iniciarSistema()` (de `login.js`), que verifica a sessão. Se inválida, redireciona para `login.html`.
3. **Roteamento**: O sistema utiliza um roteador simples baseado em `window.location.pathname`. Ao clicar em itens do menu, a função `navigateTo()` atualiza a URL e o `router()` carrega o módulo JS correspondente dinamicamente usando `import()`.
4. **Sidebar**: É carregada de forma assíncrona, buscando dados de duas fontes diferentes do Firebase para montar a hierarquia Unidade -> Equipamento.

## 4. Tecnologias Utilizadas
- **Frontend**: HTML5, Tailwind CSS, JavaScript (ES6 Modules).
- **Bibliotecas Externas**:
  - FontAwesome (Ícones)
  - Chart.js (Gráficos)
  - EmailJS (Notificações)
  - Firebase SDK (Banco de Dados NoSQL)
- **Tooling**: Vite (Servidor de desenvolvimento e build).

## 5. Guia de Manutenção e Melhorias
- **Adicionar Nova View**:
  1. Crie o arquivo de serviço em `js/services/nomeService.js`.
  2. Implemente a função de renderização (ex: `renderNomeView()`).
  3. Adicione a rota no objeto `views` dentro do `<script>` do `index.html`.
- **Alterar Configurações do Firebase**: As chaves de API estão localizadas em `js/firebase-config.js` e `js/firebase-leituras-config.js`.

---
*Documentação gerada automaticamente para o projeto Painelfinal.*
