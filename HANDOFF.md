# 🔄 Handoff entre IAs (Claude ⇄ Gemini/Antigravity ⇄ Codex)
Entradas mais recentes no topo. Formato: `### 2026-12-01 17:20 — Claude
- **Feito:** Testes novos para `format`, `scheduling` e `whatsapp` (bordas de horário, antecedência de 15 min, fuso de Brasília, passo mínimo, sinal arredondado, mensagens de WhatsApp). Nenhum código de produção alterado. Branch `test/lib-coverage`.
- **Arquivos:** `src/lib/format.test.ts`, `src/lib/scheduling.test.ts`, `src/lib/whatsapp.test.ts`, `HANDOFF.md`
- **Próximo passo:** conferir o CI do PR e fazer o merge.

### AAAA-MM-DD HH:MM — [IA]` → Feito / Arquivos / Próximo passo

### 2026-12-01 15:30 — Claude
- **Feito:** CLAUDE.md e GEMINI.md passam a ler só as 3 primeiras entradas do HANDOFF.md (economia de tokens). Nenhum código alterado.
- **Arquivos:** CLAUDE.md, GEMINI.md, HANDOFF.md
- **Próximo passo:** —

### 2026-12-01 12:45 — Claude
- **Feito:** Redesenho editorial da página de agendamento (PR #2, já em produção): abertura tipográfica com próxima vaga em tempo real, faixa de categorias, carta em estilo menu, "Onde & quando", Salvar na agenda/Como chegar e Open Graph. Variáveis do Supabase na Vercel liberadas também para Preview. Repositório organizado: CI no GitHub Actions, `.nvmrc`, `.editorconfig`, `.gitattributes`, scripts `typecheck`/`check`, README com prints e estes arquivos de agentes versionados.
- **Arquivos:** `src/components/booking/*`, `src/pages/BookingPage.tsx`, `src/index.css`, `index.html`, `README.md`, `.github/workflows/ci.yml`, `package.json`, `docs/screenshots/*`.
- **Próximo passo:** receber fotos reais (Dinha, espaço, antes/depois) e encaixar uma faixa de fotos logo após a abertura; evitar visual "template de IA" (ver histórico do PR #2).

### 2026-12-01 12:40 — Claude
- **Feito:** Configurado protocolo multi-IA (AGENTS.md, CLAUDE.md, GEMINI.md, HANDOFF.md). Nenhum código alterado.
- **Próximo passo:** —
