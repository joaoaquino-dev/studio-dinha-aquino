# Studio Dinha Aquino

[![CI](https://github.com/joaoaquino-dev/studio-dinha-aquino/actions/workflows/ci.yml/badge.svg)](https://github.com/joaoaquino-dev/studio-dinha-aquino/actions/workflows/ci.yml)

Agendamento online *mobile-first* e painel administrativo do **Studio Dinha Aquino**. A cliente escolhe os procedimentos, o dia e o horário, paga o sinal com **Pix Copia e Cola** gerado na hora e envia o comprovante pelo WhatsApp.

**Produção:** https://studio-dinha-aquino.vercel.app

<p align="center">
  <img src="docs/screenshots/inicio-celular.png" alt="Abertura no celular" width="260" />
  <img src="docs/screenshots/carta-celular.png" alt="Carta de procedimentos" width="260" />
  <img src="docs/screenshots/pix-celular.png" alt="Pré-reserva com Pix" width="260" />
</p>

## Funcionalidades

**Agendamento público (`/`)**
- Abertura editorial com a próxima vaga livre consultada em tempo real.
- Carta de procedimentos com seleção múltipla, duração e sinal por serviço.
- Datas e horários livres calculados a partir do expediente, pausas, bloqueios e reservas.
- Aceite da política de sinal e cancelamento.
- Pix Copia e Cola (EMV/BR Code com CRC16-CCITT) com o valor exato do sinal.
- Comprovante pelo WhatsApp, atalho para Google Agenda e rota no mapa.

**Painel administrativo (`/admin`)**
- Agenda por dia ou 7 dias, com confirmação de sinal, conclusão e cancelamento.
- Lembretes do dia seguinte em 1 clique no WhatsApp.
- Catálogo de serviços com % de sinal individual.
- Expediente semanal, bloqueios/folgas e configurações de Pix.

## Stack e arquitetura

| Camada | Tecnologia |
| --- | --- |
| Front-end | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Back-end | Supabase (PostgreSQL, Auth, RLS, RPCs) |
| Hospedagem | Vercel (produção na `main`, prévia por PR) |
| Qualidade | ESLint, Vitest, GitHub Actions |

- **Isolamento de schema e dados pessoais:** as tabelas ficam no schema `studio_dinha`, com acesso administrativo controlado por `studio_dinha.admin_users`. Visitantes anônimos não leem `appointments` nem `blocked_slots`.
- **Regras no servidor:** a disponibilidade vem da RPC `get_busy_intervals(p_date)` e as reservas passam por `create_public_appointment(...)` (`SECURITY DEFINER`). Ela valida expediente e pausa no fuso `America/Sao_Paulo`, recalcula duração, preço e sinal no banco, usa `pg_advisory_xact_lock` por data contra reservas simultâneas e libera pré-reservas não pagas após 60 minutos.

## Estrutura

```text
src/
├── pages/              # BookingPage (público) e AdminPage
├── components/
│   ├── booking/        # Etapas do agendamento, abertura e informações do studio
│   ├── admin/          # Abas do painel
│   └── ui/             # Botão, logo e confirmação inline
├── lib/                # Agenda, Pix, WhatsApp, formatação e cliente Supabase (+ testes)
└── types/              # Tipos do domínio
supabase/
├── migrations/         # Schema, RLS e RPCs, em ordem cronológica
└── seed.sql            # Dados de exemplo
docs/screenshots/       # Imagens usadas neste README
```

## Rodando localmente

Requer **Node.js 20+** (veja `.nvmrc`) e um projeto no [Supabase](https://supabase.com).

```bash
npm install
cp .env.example .env   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

No Supabase:
1. Execute as migrations de `supabase/migrations/` em ordem (e, se quiser, `supabase/seed.sql`).
2. Em **Settings → API → Exposed schemas**, adicione `studio_dinha`.
3. Crie a conta administradora em **Authentication → Users** e autorize o `id` dela:

```sql
insert into studio_dinha.admin_users (user_id) values ('SEU-USER-UUID');
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run typecheck` | Checagem de tipos |
| `npm run lint` | ESLint |
| `npm test` | Testes unitários (Vitest) |
| `npm run build` | Type-check + build de produção |
| `npm run check` | Lint, testes e build de uma vez (o mesmo que o CI roda) |

## Deploy

Cada push na `main` publica em produção pela integração Vercel ↔ GitHub, e cada PR ganha uma prévia. As variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_SUPABASE_SCHEMA` precisam estar configuradas na Vercel para **Production** e **Preview**.

## Contribuindo

Abra um PR seguindo o template em `.github/pull_request_template.md`. O CI precisa passar antes do merge. Agentes de IA encontram o contexto do projeto em `AGENTS.md` (com `CLAUDE.md` e `GEMINI.md` para cada ferramenta) e o estado atual em `HANDOFF.md`.

---

Desenvolvido por [João Aquino](https://github.com/joaoaquino-dev).
