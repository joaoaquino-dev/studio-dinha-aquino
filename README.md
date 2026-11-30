# Studio Dinha Aquino — Agendamento Online

Aplicação web **mobile-first** de agendamento online e painel administrativo para o **Studio Dinha Aquino**, inspirada na experiência direta de vitrines de agendamento (estilo AppBarber), com cálculo de sinal configurável por serviço, geração de **Pix Copia e Cola (EMV/BR Code)** e confirmação via WhatsApp.

## ✨ Funcionalidades

### Fluxo Público (`/`)
- **Seleção múltipla de serviços** agrupados por categoria, exibindo duração, preço e percentual de sinal individual.
- **Agenda sem conflitos**: consulta horários ocupados e bloqueios em tempo real via RPC pública do Supabase, respeitando expediente, pausas e duração somada dos serviços.
- **Política de sinal e cancelamento**: resumo transparente de valor total, sinal e restante no dia, com aceite obrigatório da política (cancelamento com menos de 48h sem estorno).
- **Pagamento via Pix + WhatsApp**: gera código **Pix Copia e Cola** válido (padrão Banco Central com CRC16-CCITT) já com o valor exato do sinal e botão direto para enviar o comprovante no WhatsApp. O agendamento entra como **Aguardando sinal**.

### Painel Administrativo (`/admin`)
- **Autenticação via Supabase Auth** (acesso restrito à profissional).
- **Agenda (Dia / Semana)**: visão compacta com confirmação de sinal, conclusão, cancelamento e atalho para WhatsApp.
- **Lembretes de amanhã**: lista automática dos atendimentos do dia seguinte com envio de lembrete personalizado em **1 clique no WhatsApp**.
- **Gestão de serviços**: cadastro, edição, ativação/inativação e configuração de **% de sinal por serviço**.
- **Horários & Bloqueios**: configuração de expediente semanal, intervalo da grade e bloqueios/folgas (dia inteiro ou faixa horária).
- **Pix & Studio**: gestão da chave Pix, nome/cidade do recebedor, WhatsApp, endereço e prazo de cancelamento.

## 🧱 Arquitetura e Segurança

- **Front-end**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router e Lucide Icons.
- **Back-end / Banco**: Supabase (PostgreSQL + Auth + RLS + RPCs `SECURITY DEFINER`).
- **Isolamento de PII (Row Level Security)**:
  - Clientes não autenticados (`anon`) **não** têm permissão de `SELECT` na tabela `appointments` nem em `blocked_slots`.
  - A disponibilidade é consultada exclusivamente via RPC `get_busy_intervals(p_date)`, que expõe apenas janelas ocupadas (`start_time`, `end_time`, `all_day`), sem nome ou telefone de terceiros.
  - A criação de agendamentos passa pela RPC `create_public_appointment(...)`, que recalcula duração, preço e sinal no servidor a partir da tabela `services` e usa `pg_advisory_xact_lock` por data para impedir agendamentos duplicados concorrentes.

## 📁 Estrutura do Projeto

```text
├── public/
│   └── logo.jpg                           # Identidade visual do Studio Dinha Aquino
├── supabase/
│   ├── migrations/
│   │   └── 20261130000000_initial_schema.sql  # Tabelas, RLS e RPCs seguras
│   └── seed.sql                           # Configurações iniciais e serviços de exemplo
└── src/
    ├── components/
    │   ├── admin/                         # Login e abas do painel /admin
    │   ├── booking/                       # Etapas do fluxo público de agendamento
    │   └── ui/                            # Componentes base reutilizáveis
    ├── lib/                               # Regras de domínio (slots, Pix EMV, WhatsApp) + testes
    ├── pages/                             # Containers das rotas / e /admin
    └── types/                             # Tipagem TypeScript alinhada ao schema SQL
```

## 🚀 Como executar localmente

### 1. Pré-requisitos
- Node.js 20+
- Uma conta e projeto criado no [Supabase](https://supabase.com)

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar o banco no Supabase
1. No SQL Editor do Supabase, execute as migrations em ordem (`supabase/migrations/20261130000000_initial_schema.sql` e `supabase/migrations/20261130120000_harden_scheduling_rls.sql`).
2. Em **Settings → API → Exposed schemas**, adicione `studio_dinha`.
3. *(Opcional)* Execute [`supabase/seed.sql`](supabase/seed.sql) para popular configurações iniciais e serviços de exemplo.
4. Em **Authentication → Users**, crie o usuário administrador (e-mail e senha) e autorize o `id` dele na tabela `studio_dinha.admin_users`:
   ```sql
   insert into studio_dinha.admin_users (user_id) values ('SEU-USER-UUID');
   ```

### 4. Configurar variáveis de ambiente
```bash
cp .env.example .env
```
Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com as chaves do seu projeto Supabase.

### 5. Rodar a aplicação e testes
```bash
npm run dev      # Servidor local de desenvolvimento
npm test         # Testes unitários (Vitest)
npm run lint     # Verificação ESLint
npm run build    # Type-check + build de produção
```

## 🎨 Identidade Visual

| Papel | Hex |
| :--- | :--- |
| Fundo | `#F5EFE8` |
| Cards | `#FAF7F3` / `#FFFFFF` |
| Primária (Vinho) | `#521D38` |
| Rosé Gold | `#C58E7A` |
| Malva | `#965567` |

## 📄 Licença

Projeto desenvolvido por **João Aquino** (`@joaoaquino-dev`).
