export interface DayHours {
  enabled: boolean;
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  break_start?: string;
  break_end?: string;
}

export type DayKey = '0' | '1' | '2' | '3' | '4' | '5' | '6';
export type BusinessHoursMap = Record<DayKey, DayHours>;

export interface StudioSettings {
  id: number;
  studio_name: string;
  professional_name: string;
  subtitle: string;
  address: string;
  whatsapp_number: string;
  pix_key: string;
  pix_recipient_name: string;
  pix_city: string;
  slot_interval_minutes: number;
  cancellation_hours: number;
  business_hours: BusinessHoursMap;
  updated_at?: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  category: string;
  duration_minutes: number;
  price_cents: number;
  deposit_percent: number;
  active: boolean;
  sort_order: number;
}

export interface ServiceSnapshot {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
  deposit_percent: number;
  deposit_cents: number;
}

export interface BlockedSlot {
  id: string;
  block_date: string; // "YYYY-MM-DD"
  all_day: boolean;
  start_time: string | null; // "HH:MM:SS" or "HH:MM"
  end_time: string | null;
  reason: string;
}

export type AppointmentStatus =
  | 'awaiting_deposit'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface Appointment {
  id: string;
  client_name: string;
  client_whatsapp: string;
  appointment_date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM:SS"
  end_time: string; // "HH:MM:SS"
  service_ids: string[];
  services_snapshot: ServiceSnapshot[];
  total_duration_minutes: number;
  total_price_cents: number;
  deposit_cents: number;
  status: AppointmentStatus;
  policy_accepted_at: string;
  notes: string;
  created_at: string;
}

export interface BusyInterval {
  start_time: string;
  end_time: string;
  all_day: boolean;
  source: 'appointment' | 'blocked';
}

export interface PublicBookingResult {
  id: string;
  client_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  total_duration_minutes: number;
  total_price_cents: number;
  deposit_cents: number;
  status: AppointmentStatus;
  services_snapshot: ServiceSnapshot[];
}

export const DAY_LABELS: Record<DayKey, { short: string; full: string }> = {
  '0': { short: 'Dom', full: 'Domingo' },
  '1': { short: 'Seg', full: 'Segunda-feira' },
  '2': { short: 'Ter', full: 'Terça-feira' },
  '3': { short: 'Qua', full: 'Quarta-feira' },
  '4': { short: 'Qui', full: 'Quinta-feira' },
  '5': { short: 'Sex', full: 'Sexta-feira' },
  '6': { short: 'Sáb', full: 'Sábado' },
};

export const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  awaiting_deposit: {
    label: 'Aguardando sinal',
    badgeClass: 'bg-[#FDF4E7] text-[#8A5314] border-[#EED6B3]',
  },
  confirmed: {
    label: 'Confirmado',
    badgeClass: 'bg-[#EEF6F1] text-[#1F6A43] border-[#CBE3D4]',
  },
  completed: {
    label: 'Concluído',
    badgeClass: 'bg-studio-card text-studio-muted border-studio-border',
  },
  cancelled: {
    label: 'Cancelado',
    badgeClass: 'bg-[#FDF0F2] text-[#9A2E44] border-[#F0CCD4]',
  },
};
