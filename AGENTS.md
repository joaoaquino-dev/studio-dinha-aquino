# Studio Dinha Aquino — contexto para agentes de IA
Agendamento online mobile-first + painel admin, com sinal por procedimento, Pix Copia e Cola (BR Code) e confirmação via WhatsApp. Detalhes em `README.md`.

## Stack e comandos
- React 19 + TypeScript + Vite 6 + Tailwind 4; Supabase (schema `studio_dinha`, Auth, RLS); deploy na Vercel (https://studio-dinha-aquino.vercel.app).
- `npm run dev` · `npm run typecheck` · `npm test` (Vitest) · `npm run lint` · `npm run build` · `npm run check` (lint + testes + build, igual ao CI)
- CI no GitHub Actions (`.github/workflows/ci.yml`) roda em todo PR e na `main`; Vercel publica a `main` em produção e cria prévia por PR.

## Regras
- Disponibilidade e reservas passam pelas RPCs `get_busy_intervals` e `create_public_appointment` (validação, lock e preços no banco). Não mover essa lógica para o frontend.
- Anônimos não podem ler `appointments`/`blocked_slots`; preservar RLS e isolamento de PII.
- Não editar `dist/`. Não expor valores de `.env`/`.env.local`. Não aplicar migrations nem fazer deploy sem pedido explícito do João.

## Protocolo Multi-IA (Claude + Gemini/Antigravity + Codex)
O João usa várias IAs ao mesmo tempo neste projeto. Este `AGENTS.md` é a fonte única de verdade para todas.
- **Ao iniciar:** leia `HANDOFF.md` (entradas do topo) e o `C:\dev\AGENTS.md` (visão geral de todos os projetos).
- **Ao encerrar ou após mudança relevante:** adicione uma entrada no topo do `HANDOFF.md` (data/hora, qual IA, o que foi feito, arquivos, próximo passo).
- Não desfaça trabalho de outra IA sem registrar no `HANDOFF.md`. Na dúvida, pergunte ao João.
- Nunca registre secrets, tokens ou conteúdo de `.env` no `HANDOFF.md`.
