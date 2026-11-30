-- Studio Dinha Aquino — Schema isolado (studio_dinha), RLS com admin_users e RPCs públicas seguras

create extension if not exists pgcrypto;
create schema if not exists studio_dinha;

grant usage on schema studio_dinha to anon, authenticated, service_role;

-- 0. Administradoras autorizadas do Studio Dinha Aquino (isola acesso mesmo em projetos compartilhados)
create table if not exists studio_dinha.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function studio_dinha.is_admin()
returns boolean
language sql
stable
security definer
set search_path = studio_dinha
as $$
  select exists (
    select 1 from studio_dinha.admin_users where user_id = auth.uid()
  );
$$;

-- 1. Configurações globais do studio (registro único id = 1)
create table if not exists studio_dinha.studio_settings (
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
create table if not exists studio_dinha.services (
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

create index if not exists idx_services_active_order
  on studio_dinha.services (active, sort_order, name);

-- 3. Bloqueios e folgas da agenda
create table if not exists studio_dinha.blocked_slots (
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

create index if not exists idx_blocked_slots_date
  on studio_dinha.blocked_slots (block_date);

-- 4. Agendamentos
create table if not exists studio_dinha.appointments (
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

create index if not exists idx_appointments_date_status
  on studio_dinha.appointments (appointment_date, status);

-- Trigger de updated_at
create or replace function studio_dinha.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_studio_settings_updated_at on studio_dinha.studio_settings;
create trigger trg_studio_settings_updated_at
  before update on studio_dinha.studio_settings
  for each row execute function studio_dinha.set_updated_at();

drop trigger if exists trg_services_updated_at on studio_dinha.services;
create trigger trg_services_updated_at
  before update on studio_dinha.services
  for each row execute function studio_dinha.set_updated_at();

drop trigger if exists trg_appointments_updated_at on studio_dinha.appointments;
create trigger trg_appointments_updated_at
  before update on studio_dinha.appointments
  for each row execute function studio_dinha.set_updated_at();

-- Grants no schema isolado
grant select on studio_dinha.studio_settings to anon;
grant select on studio_dinha.services to anon;
grant all on all tables in schema studio_dinha to authenticated, service_role;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table studio_dinha.admin_users enable row level security;
alter table studio_dinha.studio_settings enable row level security;
alter table studio_dinha.services enable row level security;
alter table studio_dinha.blocked_slots enable row level security;
alter table studio_dinha.appointments enable row level security;

drop policy if exists "admin_users_self_read" on studio_dinha.admin_users;
create policy "admin_users_self_read"
  on studio_dinha.admin_users for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "studio_settings_public_read" on studio_dinha.studio_settings;
create policy "studio_settings_public_read"
  on studio_dinha.studio_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "studio_settings_admin_write" on studio_dinha.studio_settings;
create policy "studio_settings_admin_write"
  on studio_dinha.studio_settings for all
  to authenticated
  using (studio_dinha.is_admin())
  with check (studio_dinha.is_admin());

drop policy if exists "services_public_read_active" on studio_dinha.services;
create policy "services_public_read_active"
  on studio_dinha.services for select
  to anon
  using (active = true);

drop policy if exists "services_admin_all" on studio_dinha.services;
create policy "services_admin_all"
  on studio_dinha.services for all
  to authenticated
  using (studio_dinha.is_admin())
  with check (studio_dinha.is_admin());

drop policy if exists "blocked_slots_admin_all" on studio_dinha.blocked_slots;
create policy "blocked_slots_admin_all"
  on studio_dinha.blocked_slots for all
  to authenticated
  using (studio_dinha.is_admin())
  with check (studio_dinha.is_admin());

drop policy if exists "appointments_admin_all" on studio_dinha.appointments;
create policy "appointments_admin_all"
  on studio_dinha.appointments for all
  to authenticated
  using (studio_dinha.is_admin())
  with check (studio_dinha.is_admin());

-- ============================================================================
-- RPCs públicas (SECURITY DEFINER) — sem expor dados de clientes
-- ============================================================================

create or replace function studio_dinha.get_busy_intervals(p_date date)
returns table (
  start_time time,
  end_time time,
  all_day boolean,
  source text
)
language sql
security definer
set search_path = studio_dinha
as $$
  select a.start_time, a.end_time, false as all_day, 'appointment'::text as source
  from studio_dinha.appointments a
  where a.appointment_date = p_date
    and a.status in ('awaiting_deposit', 'confirmed')
  union all
  select
    coalesce(b.start_time, time '00:00') as start_time,
    coalesce(b.end_time, time '23:59') as end_time,
    b.all_day,
    'blocked'::text as source
  from studio_dinha.blocked_slots b
  where b.block_date = p_date;
$$;

grant execute on function studio_dinha.get_busy_intervals(date) to anon, authenticated;

create or replace function studio_dinha.create_public_appointment(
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
set search_path = studio_dinha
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
  v_created studio_dinha.appointments;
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
  from studio_dinha.services s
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
    from studio_dinha.appointments a
    where a.appointment_date = p_appointment_date
      and a.status in ('awaiting_deposit', 'confirmed')
      and a.start_time < v_end_time
      and a.end_time > p_start_time
  ) or exists (
    select 1
    from studio_dinha.blocked_slots b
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

  insert into studio_dinha.appointments (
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

grant execute on function studio_dinha.create_public_appointment(text, text, date, time, uuid[], boolean, text) to anon, authenticated;
