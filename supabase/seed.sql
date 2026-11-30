-- Dados iniciais de exemplo para o Studio Dinha Aquino

insert into public.studio_settings (
  id,
  studio_name,
  professional_name,
  subtitle,
  address,
  whatsapp_number,
  pix_key,
  pix_recipient_name,
  pix_city,
  slot_interval_minutes,
  cancellation_hours
)
values (
  1,
  'Studio Dinha Aquino',
  'Dinha Aquino',
  'Beleza & Estética • Atendimento exclusivo',
  'Gama, Brasília - DF',
  '5561999999999',
  'contato@studiodinhaaquino.com.br',
  'Studio Dinha Aquino',
  'BRASILIA',
  30,
  48
)
on conflict (id) do nothing;

insert into public.services (name, description, category, duration_minutes, price_cents, deposit_percent, active, sort_order)
values
  ('Design de Sobrancelhas', 'Mapeamento facial completo e finalização personalizada.', 'Sobrancelhas', 40, 6000, 30, true, 1),
  ('Design com Henna', 'Design personalizado com aplicação de henna de longa duração.', 'Sobrancelhas', 50, 8000, 30, true, 2),
  ('Brow Lamination', 'Alinhamento e volume natural dos fios com nutrição.', 'Sobrancelhas', 60, 15000, 40, true, 3),
  ('Lash Lifting', 'Curvatura, alinhamento e tintura dos cílios naturais.', 'Cílios', 60, 14000, 40, true, 4),
  ('Limpeza de Pele Profunda', 'Higienização, extração suave, máscara calmante e proteção solar.', 'Facial', 90, 18000, 50, true, 5);
