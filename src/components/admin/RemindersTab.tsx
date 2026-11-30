import { BellRing, Check, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  addDays,
  formatDateBR,
  formatPhoneInput,
  formatWeekdayShort,
  shortTime,
  toISODate,
} from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { buildTomorrowReminderMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import { STATUS_META, type Appointment, type StudioSettings } from '../../types/studio';

interface RemindersTabProps {
  settings: StudioSettings;
}

export function RemindersTab({ settings }: RemindersTabProps) {
  const tomorrowISO = addDays(toISODate(new Date()), 1);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sentIds, setSentIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadTomorrow() {
      setLoading(true);
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('appointment_date', tomorrowISO)
        .in('status', ['awaiting_deposit', 'confirmed'])
        .order('start_time', { ascending: true });

      if (!cancelled) {
        setAppointments(!error && data ? (data as Appointment[]) : []);
        setLoading(false);
      }
    }

    loadTomorrow();
    return () => {
      cancelled = true;
    };
  }, [tomorrowISO]);

  function markSent(id: string) {
    setSentIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between rounded-2xl border border-studio-border bg-white p-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-studio-rose/20 text-studio-primary">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-studio-ink">Lembretes de amanhã</h2>
            <p className="text-xs text-studio-muted">
              {formatWeekdayShort(tomorrowISO)}, {formatDateBR(tomorrowISO)} •{' '}
              {appointments.length}{' '}
              {appointments.length === 1 ? 'cliente agendada' : 'clientes agendadas'}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-studio-card" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-studio-border bg-white p-6 text-center text-sm text-studio-muted">
          Nenhum atendimento ativo para amanhã ({formatDateBR(tomorrowISO)}).
        </div>
      ) : (
        <div className="space-y-2.5">
          {appointments.map((apt) => {
            const url = buildWhatsAppUrl(
              apt.client_whatsapp,
              buildTomorrowReminderMessage(apt, settings.studio_name, settings.address),
            );
            const alreadySent = sentIds.includes(apt.id);
            const meta = STATUS_META[apt.status];

            return (
              <div
                key={apt.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-studio-border bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-studio-primary px-2 py-0.5 text-xs font-bold text-white">
                      {shortTime(apt.start_time)}
                    </span>
                    <span className="text-sm font-bold text-studio-ink">{apt.client_name}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-studio-muted">
                    {apt.services_snapshot.map((s) => s.name).join(' • ')} •{' '}
                    {formatPhoneInput(apt.client_whatsapp)}
                  </p>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markSent(apt.id)}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    alreadySent
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                  }`}
                >
                  {alreadySent ? (
                    <>
                      <Check className="h-4 w-4" /> Lembrete aberto
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" /> Enviar lembrete
                    </>
                  )}
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
