# Análise da Estrutura — Painelfinal / 4MALL Solutions

## Visão geral
SPA (Vite) + Supabase (PostgreSQL/Realtime) + Edge Functions Deno, com legado Firebase. Frontend em JS Vanilla (ESM) + Tailwind via CDN. Deploy Vercel (static + serverless bridge).

## Pontos fortes
- Separação por serviços (`js/services/*`), componentes reutilizáveis, roteamento por hash com lazy import.
- RLS implícito via filtro por `unidades_ids` no `api.js`.
- Realtime via Supabase channels; notificações de versão.
- Edge Function com isolamento por item e dedup (documentado).

## Problemas e melhorias sugeridas

### 1. Segurança / Autenticação
- **Duas camadas de auth convivendo**: `login.js`/`login.html` usam Firebase Firestore (senha em texto na coleção `usuarios`); `loginService.js`/`index.html` usam Supabase. Consolidar em Supabase Auth (ou RLS + JWT) e remover Firebase.
- Senhas armazenadas em texto no Firestore (login.js compara `usuarioEncontrado.senha === senhaInput`). Migrar para hash (bcrypt) ou Supabase Auth.
- `supabase-config.js` expõe anon key (ok, é pública) mas `firebase-config.js` expõe apiKey (ok, pública por design). Remover arquivos Firebase se não usados.
- XSS: `enviarChamadoSuporte` interpola `dados.*` direto em HTML sem escape. Sanitizar.
- `api/kkm.js` retorna 200 mesmo em erro → mascara falhas. Logar e retornar 5xx para monitoramento.

### 2. Performance
- Tailwind via CDN em produção (sem purge) → bundle grande. Migrar para build com PostCSS/Vite.
- `buscarPainelCompleto` faz N+1 (find por unidade/setor/range por equipamento) e cache em memória (`_unidades` etc.) que nunca invalida. Invalidar no realtime ou refetch.
- `ouvirTudo` cria canal por chamada; ok, mas sem cleanup/unsubscribe → leak em navegação.
- Dashboard usa polling implícito via realtime; ok.

### 3. Backend / Edge Function
- `kkm-receiver` (atual) ≠ documentado `kg04-ingest`: sem dedup SHA-256, sem try/catch por item, não atualiza `equipamentos.last_*`, não atualiza heartbeat do gateway, não dispara alertas. Implementar conforme doc.
- Timezone hack `Date.now() - 3h` é frágil; usar `timestamptz` e deixar o DB converter.
- Vercel bridge (`api/kkm.js`) adiciona hop; apontar gateway direto para Supabase Edge Function se possível.
- `gestao-usuarios` edge function: revisar (não li em detalhe).

### 4. Dados / Consistência
- Cache stale em `api.js` (`_unidades`, `_setores`, `_ranges`). Adicionar invalidação ou TTL.
- `buscarTodosUsuarios` tem fallback silencioso que mascara erro de coluna. Resolver schema.
- `salvarUsuario` força `nivel` lowercase; inconsistente com UI que usa uppercase (MASTER/COORDENADOR). Padronizar.
- `salvarMassaPorTipo` atualiza por `tipo` string sem validação.

### 5. Qualidade de código
- Sem testes, sem lint, sem CI. Adicionar Vitest + ESLint.
- Muitos `console.log` em produção; remover ou condicionar a DEV.
- Tratamento de erro inconsistente (alguns `throw`, outros retornam `[]`).
- `login.js` e `loginService.js` duplicam lógica; consolidar.

### 6. Documentação
- `DOCS.md` desatualizado (menciona Firebase como principal, mas app migrou para Supabase). Atualizar.
- `DOCUMENTACAO_TECNICA_4MALL_V3.md` descreve `kg04-ingest`, mas função real é `kkm-receiver`. Alinhar nomes.

### 7. Infra / Deploy
- `vercel.json` com catch-all para index.html → SPA ok, mas sem headers de cache/security. Adicionar.
- `node_modules` presente no repo; adicionar `.gitignore`.
- Sem variáveis de ambiente; chaves hardcoded. Usar env vars no Vercel/Supabase.

## Prioridade sugerida (ordem)
1. Consolidar auth (Supabase) + remover Firebase + hash de senha.
2. Implementar edge function conforme doc (dedup, last_*, heartbeat).
3. Sanitizar HTML (XSS) e validar inputs.
4. Migrar Tailwind para build + purge.
5. Invalidação de cache + cleanup de channels.
6. Testes + lint + CI.
7. Atualizar documentação.