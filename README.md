# Studio Dinha Aquino

Sistema web *mobile-first* de agendamento online e painel administrativo para o **Studio Dinha Aquino**, com cálculo de sinal configurável por procedimento, geração de **Pix Copia e Cola (EMV / BR Code)** e confirmação via WhatsApp.

**Produção:** https://studio-dinha-aquino.vercel.app

## Funcionalidades

- **Agendamento público (`/`):** seleção múltipla de serviços, consulta de disponibilidade em tempo real, aceite da política de cancelamento, geração automática do Pix Copia e Cola (CRC16-CCITT) com o valor exato do sinal e envio do comprovante pelo WhatsApp.
- **Painel administrativo (`/admin`):** agenda por dia ou 7 dias com confirmação de sinal/conclusão/cancelamento, lista de lembretes para o dia seguinte em 1 clique no WhatsApp, catálogo de serviços com % de sinal individual, expediente semanal, bloqueios/folgas e configurações de Pix.

## Arquitetura e segurança

- **Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Supabase (PostgreSQL + Auth + RLS) e Vercel.
- **Isolamento de schema e PII:** todas as tabelas vivem no schema `studio_dinha` com controle de acesso por `studio_dinha.admin_users`. Clientes anônimos não têm `SELECT` em `appointments` nem `blocked_slots`.
- **Concorrência e integridade no servidor:** a disponibilidade vem da RPC `get_busy_intervals(p_date)` e as reservas passam por `create_public_appointment(...)` (`SECURITY DEFINER`), que valida expediente/pausa no fuso `America/Sao_Paulo`, recalcula duração/preço/sinal no banco, aplica `pg_advisory_xact_lock` por data contra reservas simultâneas e expira bloqueios de pré-reservas não pagas após 60 minutos.

## Rodando localmente

Requer **Node.js 20+** e um projeto no [Supabase](https://supabase.com).

```bash
npm install
cp .env.example .env   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

No Supabase:
1. Execute as migrations em `supabase/migrations/` em ordem cronológica (e opcionalmente `supabase/seed.sql`).
2. Em **Settings → API → Exposed schemas**, adicione `studio_dinha`.
3. Crie a conta administradora em **Authentication → Users** e autorize o `id` em `studio_dinha.admin_users`:

```sql
insert into studio_dinha.admin_users (user_id) values ('SEU-USER-UUID');
```

## Scripts

```bash
npm run dev     # servidor de desenvolvimento
npm test        # testes unitários (Vitest)
npm run lint    # verificação ESLint
npm run build   # type-check + build de produção
```

---

Desenvolvido por [João Aquino](https://github.com/joaoaquino-dev).
