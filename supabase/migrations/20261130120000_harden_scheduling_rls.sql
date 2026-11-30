-- Blindagem de agenda, RLS e validações de entrada no schema studio_dinha

-- 1. Permite que usuários autenticados não-admin também vejam serviços ativos na página pública
drop policy if exists "services_public_read_active" on studio_dinha.services;
create policy "services_public_read_active"
  on studio_dinha.services for select
  to anon, authenticated
  using (active = true);

-- 2. Pré-reservas aguardando sinal só bloqueiam a agenda por 60 minutos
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
    and (
      a.status = 'confirmed'
      or (a.status = 'awaiting_deposit' and a.created_at > now() - interval '60 minutes')
    )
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

-- 3. Valida expediente, pausa, data/hora em Brasília, limites de entrada e pré-reservas pendentes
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
  v_clean_notes text := btrim(coalesce(p_notes, ''));
  v_now_sp timestamp := now() at time zone 'America/Sao_Paulo';
  v_unique_ids uuid[];
  v_valid_service_ids uuid[];
  v_total_duration integer;
  v_total_price integer;
  v_deposit_cents integer;
  v_services_snapshot jsonb;
  v_service_count integer;
  v_end_time time;
  v_business_hours jsonb;
  v_day_cfg jsonb;
  v_open_time time;
  v_close_time time;
  v_break_start time;
  v_break_end time;
  v_pending_count integer;
  v_has_conflict boolean;
  v_initial_status text;
  v_created studio_dinha.appointments;
begin
  if not coalesce(p_policy_accepted, false) then
    raise exception 'É obrigatório aceitar a política de sinal e cancelamento.';
  end if;

  if char_length(v_clean_name) < 2 or char_length(v_clean_name) > 120 then
    raise exception 'Informe seu nome completo.';
  end if;

  if char_length(v_clean_whatsapp) < 10 or char_length(v_clean_whatsapp) > 15 then
    raise exception 'Informe um WhatsApp válido com DDD.';
  end if;

  if char_length(v_clean_notes) > 500 then
    raise exception 'A observação pode ter no máximo 500 caracteres.';
  end if;

  if p_appointment_date is null or p_start_time is null then
    raise exception 'Escolha uma data e um horário válidos.';
  end if;

  if (p_appointment_date + p_start_time) < (v_now_sp + interval '15 minutes') then
    raise exception 'Este horário não está mais disponível. Escolha outra data ou horário.';
  end if;

  select array_agg(distinct id)
  into v_unique_ids
  from unnest(coalesce(p_service_ids, '{}'::uuid[])) as id
  where id is not null;

  if v_unique_ids is null or array_length(v_unique_ids, 1) is null then
    raise exception 'Selecione ao menos um serviço.';
  end if;

  -- Lock por data para evitar dois agendamentos simultâneos no mesmo horário
  perform pg_advisory_xact_lock(hashtext('studio_dinha_aquino_' || p_appointment_date::text));

  select business_hours
  into v_business_hours
  from studio_dinha.studio_settings
  where id = 1;

  v_day_cfg := coalesce(v_business_hours, '{}'::jsonb) -> (extract(dow from p_appointment_date)::integer::text);
  if v_day_cfg is null or not coalesce((v_day_cfg ->> 'enabled')::boolean, false) then
    raise exception 'O studio não atende nesta data. Escolha outro dia.';
  end if;

  v_open_time := (v_day_cfg ->> 'start')::time;
  v_close_time := (v_day_cfg ->> 'end')::time;

  if nullif(btrim(coalesce(v_day_cfg ->> 'break_start', '')), '') is not null
     and nullif(btrim(coalesce(v_day_cfg ->> 'break_end', '')), '') is not null then
    v_break_start := (v_day_cfg ->> 'break_start')::time;
    v_break_end := (v_day_cfg ->> 'break_end')::time;
  end if;

  select
    count(*),
    coalesce(array_agg(s.id order by s.sort_order, s.name), '{}'::uuid[]),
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
  into v_service_count, v_valid_service_ids, v_total_duration, v_total_price, v_deposit_cents, v_services_snapshot
  from studio_dinha.services s
  where s.id = any(v_unique_ids)
    and s.active = true;

  if v_service_count <> array_length(v_unique_ids, 1) or v_total_duration <= 0 then
    raise exception 'Um ou mais serviços selecionados não estão mais disponíveis.';
  end if;

  v_end_time := p_start_time + make_interval(mins => v_total_duration);
  if v_end_time <= p_start_time then
    raise exception 'Horário inválido para a duração selecionada.';
  end if;

  if p_start_time < v_open_time or v_end_time > v_close_time then
    raise exception 'Este horário está fora do expediente do studio.';
  end if;

  if v_break_start is not null and v_break_end is not null and v_break_end > v_break_start then
    if p_start_time < v_break_end and v_end_time > v_break_start then
      raise exception 'Este horário conflita com o intervalo de pausa do studio.';
    end if;
  end if;

  select count(*)
  into v_pending_count
  from studio_dinha.appointments a
  where a.client_whatsapp = v_clean_whatsapp
    and a.status = 'awaiting_deposit'
    and a.created_at > now() - interval '60 minutes';

  if v_pending_count >= 2 then
    raise exception 'Você já possui pré-reservas aguardando sinal. Envie o comprovante no WhatsApp ou aguarde alguns minutos.';
  end if;

  select exists (
    select 1
    from studio_dinha.appointments a
    where a.appointment_date = p_appointment_date
      and (
        a.status = 'confirmed'
        or (a.status = 'awaiting_deposit' and a.created_at > now() - interval '60 minutes')
      )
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

  v_initial_status := case when v_deposit_cents > 0 then 'awaiting_deposit' else 'confirmed' end;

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
    v_valid_service_ids,
    v_services_snapshot,
    v_total_duration,
    v_total_price,
    v_deposit_cents,
    v_initial_status,
    now(),
    v_clean_notes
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
