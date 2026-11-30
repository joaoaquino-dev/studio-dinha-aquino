-- Studio Dinha Aquino — Schema inicial, RLS e RPCs públicas seguras

create extension if not exists pgcrypto;

-- 1. Configurações globais do studio (registro único id = 1)
create table if not exists public.studio_settings (
  id smallint primary key default 1 check (id = 1),
  studio_name text not null default 'Studio Dinha Aquino',
  professional_name text not null default 'Dinha Aquino',
  subtitle text not null default 'Beleza & Estética',
  address text not null default '',
  whatsapp_number text not null default '',
  pix_key text not null default '',
  pix_recipient_name text not null default 'Studio Dinha Aquino',
  pix_city text not null default 'BRASILIA',
  slot_interval_minutes integer not null default 30 check (slot_interval_minutes in (15, 20, 30, 60)),
  cancellation_hours integer not null default 48 check (cancellation_hours >= 0),
  business_hours jsonb not null default '{
    "0": {"enabled": false, "start": "09:00", "end": "18:00"},
    "1": {"enabled": false, "start": "09:00", "end": "18:00"},
    "2": {"enabled": true,  "start": "09:00", "end": "19:00", "break_start": "12:00", "break_end": "13:00"},
    "3": {"enabled": true,  "start": "09:00", "end": "19:00", "break_start": "12:00", "break_end": "13:00"},
    "4": {"enabled": true,  "start": "09:00", "end": "19:00", "break_start": "12:00", "break_end": "13:00"},
    "5": {"enabled": true,  "start": "09:00", "end": "19:00", "break_start": "12:00", "break_end": "13:00"},
    "6": {"enabled": true,  "start": "09:00", "end": "17:00"}
  }'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Serviços oferecidos (com % de sinal configurável por serviço)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default 'Procedimentos',
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 600),
  price_cents integer not null check (price_cents >= 0),
  deposit_percent integer not null default 30 check (deposit_percent >= 0 and deposit_percent <= 100),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_services_active_order on public.services (active, sort_order, name);

-- 3. Bloqueios e folgas da agenda
create table if not exists public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  block_date date not null,
  all_day boolean not null default false,
  start_time time,
  end_time time,
  reason text not null default '',
  created_at timestamptz not null default now(),
  constraint blocked_slots_time_valid check (
    all_day = true or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

create index if not exists idx_blocked_slots_date on public.blocked_slots (block_date);

-- 4. Agendamentos
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_whatsapp text not null,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  service_ids uuid[] not null,
  services_snapshot jsonb not null,
  total_duration_minutes integer not null check (total_duration_minutes > 0),
  total_price_cents integer not null check (total_price_cents >= 0),
  deposit_cents integer not null check (deposit_cents >= 0),
  status text not null default 'awaiting_deposit'
    check (status in ('awaiting_deposit', 'confirmed', 'completed', 'cancelled')),
  policy_accepted_at timestamptz not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_time_valid check (end_time > start_time)
);

create index if not exists idx_appointments_date_status on public.appointments (appointment_date, status);

-- Trigger de updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_studio_settings_updated_at on public.studio_settings;
create trigger trg_studio_settings_updated_at
  before update on public.studio_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.studio_settings enable row level security;
alter table public.services enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.appointments enable row level security;

-- studio_settings: leitura pública (necessária para horários e Pix), escrita só admin
create policy "studio_settings_public_read"
  on public.studio_settings for select
  to anon, authenticated
  using (true);

create policy "studio_settings_admin_write"
  on public.studio_settings for all
  to authenticated
  using (true)
  with check (true);

-- services: público vê apenas ativos; admin gerencia todos
create policy "services_public_read_active"
  on public.services for select
  to anon
  using (active = true);

create policy "services_admin_all"
  on public.services for all
  to authenticated
  using (true)
  with check (true);

-- blocked_slots: acesso direto apenas para admin (público consulta via RPC)
create policy "blocked_slots_admin_all"
  on public.blocked_slots for all
  to authenticated
  using (true)
  with check (true);

-- appointments: acesso direto apenas para admin (protege PII dos clientes)
create policy "appointments_admin_all"
  on public.appointments for all
  to authenticated
  using (true)
  with check (true);

-- ============================================================================
-- RPCs públicas (SECURITY DEFINER) — sem expor dados de clientes
-- ============================================================================

-- Retorna apenas intervalos ocupados (agendamentos ativos + bloqueios) de uma data
create or replace function public.get_busy_intervals(p_date date)
returns table (
  start_time time,
  end_time time,
  all_day boolean,
  source text
)
language sql
security definer
set search_path = public
as $$
  select a.start_time, a.end_time, false as all_day, 'appointment'::text as source
  from public.appointments a
  where a.appointment_date = p_date
    and a.status in ('awaiting_deposit', 'confirmed')
  union all
  select
    coalesce(b.start_time, time '00:00') as start_time,
    coalesce(b.end_time, time '23:59') as end_time,
    b.all_day,
    'blocked'::text as source
  from public.blocked_slots b
  where b.block_date = p_date;
$$;

grant execute on function public.get_busy_intervals(date) to anon, authenticated;

-- Cria agendamento público recalculando preço, duração e sinal no servidor e travando conflitos
create or replace function public.create_public_appointment(
  p_client_name text,
  p_client_whatsapp text,
  p_appointment_date date,
  p_start_time time,
  p_service_ids uuid[],
  p_policy_accepted boolean,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_name text := btrim(coalesce(p_client_name, ''));
  v_clean_whatsapp text := regexp_replace(coalesce(p_client_whatsapp, ''), '\D', '', 'g');
  v_total_duration integer;
  v_total_price integer;
  v_deposit_cents integer;
  v_services_snapshot jsonb;
  v_service_count integer;
  v_end_time time;
  v_has_conflict boolean;
  v_created public.appointments;
begin
  if not coalesce(p_policy_accepted, false) then
    raise exception 'É obrigatório aceitar a política de sinal e cancelamento.';
  end if;

  if char_length(v_clean_name) < 2 then
    raise exception 'Informe seu nome completo.';
  end if;

  if char_length(v_clean_whatsapp) < 10 then
    raise exception 'Informe um WhatsApp válido com DDD.';
  end if;

  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'Selecione ao menos um serviço.';
  end if;

  -- Lock por data para evitar dois agendamentos simultâneos no mesmo horário
  perform pg_advisory_xact_lock(hashtext('studio_dinha_aquino_' || p_appointment_date::text));

  select
    count(*),
    coalesce(sum(s.duration_minutes), 0),
    coalesce(sum(s.price_cents), 0),
    coalesce(sum(round(s.price_cents * s.deposit_percent / 100.0)::integer), 0),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'name', s.name,
          'duration_minutes', s.duration_minutes,
          'price_cents', s.price_cents,
          'deposit_percent', s.deposit_percent,
          'deposit_cents', round(s.price_cents * s.deposit_percent / 100.0)::integer
        )
        order by s.sort_order, s.name
      ),
      '[]'::jsonb
    )
  into v_service_count, v_total_duration, v_total_price, v_deposit_cents, v_services_snapshot
  from public.services s
  where s.id = any(p_service_ids)
    and s.active = true;

  if v_service_count = 0 or v_total_duration <= 0 then
    raise exception 'Serviços selecionados não estão disponíveis.';
  end if;

  v_end_time := p_start_time + make_interval(mins => v_total_duration);
  if v_end_time <= p_start_time then
    raise exception 'Horário inválido para a duração selecionada.';
  end if;

  select exists (
    select 1
    from public.appointments a
    where a.appointment_date = p_appointment_date
      and a.status in ('awaiting_deposit', 'confirmed')
      and a.start_time < v_end_time
      and a.end_time > p_start_time
  ) or exists (
    select 1
    from public.blocked_slots b
    where b.block_date = p_appointment_date
      and (
        b.all_day = true
        or (b.start_time < v_end_time and b.end_time > p_start_time)
      )
  )
  into v_has_conflict;

  if v_has_conflict then
    raise exception 'Este horário acabou de ser ocupado. Por favor, escolha outro horário.';
  end if;

  insert into public.appointments (
    client_name,
    client_whatsapp,
    appointment_date,
    start_time,
    end_time,
    service_ids,
    services_snapshot,
    total_duration_minutes,
    total_price_cents,
    deposit_cents,
    status,
    policy_accepted_at,
    notes
  )
  values (
    v_clean_name,
    v_clean_whatsapp,
    p_appointment_date,
    p_start_time,
    v_end_time,
    p_service_ids,
    v_services_snapshot,
    v_total_duration,
    v_total_price,
    v_deposit_cents,
    'awaiting_deposit',
    now(),
    btrim(coalesce(p_notes, ''))
  )
  returning * into v_created;

  return jsonb_build_object(
    'id', v_created.id,
    'client_name', v_created.client_name,
    'appointment_date', v_created.appointment_date,
    'start_time', to_char(v_created.start_time, 'HH24:MI'),
    'end_time', to_char(v_created.end_time, 'HH24:MI'),
    'total_duration_minutes', v_created.total_duration_minutes,
    'total_price_cents', v_created.total_price_cents,
    'deposit_cents', v_created.deposit_cents,
    'status', v_created.status,
    'services_snapshot', v_created.services_snapshot
  );
end;
$$;

grant execute on function public.create_public_appointment(text, text, date, time, uuid[], boolean, text) to anon, authenticated;
