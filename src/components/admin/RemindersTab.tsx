import { Check, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  addDays,
  formatDateBR,
  formatPhoneInput,
  formatWeekdayShort,
  getStudioTodayISO,
  shortTime,
} from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { buildTomorrowReminderMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import { STATUS_META, type Appointment, type StudioSettings } from '../../types/studio';

interface RemindersTabProps {
  settings: StudioSettings;
}

function readSentIds(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function RemindersTab({ settings }: RemindersTabProps) {
  const tomorrowISO = addDays(getStudioTodayISO(), 1);
  const storageKey = `studio_dinha_reminders_${tomorrowISO}`;
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<string[]>(() => readSentIds(storageKey));

  useEffect(() => {
    let cancelled = false;
    async function loadTomorrow() {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('appointment_date', tomorrowISO)
        .in('status', ['awaiting_deposit', 'confirmed'])
        .order('start_time', { ascending: true });

      if (!cancelled) {
        if (error) {
          setErrorMsg('Não foi possível carregar os lembretes de amanhã.');
          setAppointments([]);
        } else {
          setAppointments((data as Appointment[]) || []);
        }
        setLoading(false);
      }
    }

    loadTomorrow();
    return () => {
      cancelled = true;
    };
  }, [tomorrowISO]);

  function markSent(id: string) {
    setSentIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // localStorage indisponível em modo privado restrito
      }
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-studio-border bg-white p-4">
        <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
          Lembretes de amanhã
        </h2>
        <p className="mt-1 text-xs text-studio-muted tabular-nums">
          {formatWeekdayShort(tomorrowISO)}, {formatDateBR(tomorrowISO)} ·{' '}
          {appointments.length}{' '}
          {appointments.length === 1 ? 'cliente agendada' : 'clientes agendadas'}
        </p>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] px-3.5 py-2.5 text-xs font-medium text-[#9A2E44]"
        >
          {errorMsg}
        </p>
      )}

      {loading ? (
        <div className="space-y-2.5" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-studio-border/60 bg-white"
            />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-studio-border bg-white p-8 text-center">
          <p className="font-display text-xl font-semibold text-studio-primary">
            Sem lembretes para amanhã
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Nenhum atendimento ativo em {formatDateBR(tomorrowISO)}.
          </p>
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
                className="flex flex-col justify-between gap-3 rounded-2xl border border-studio-border bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-studio-primary tabular-nums">
                      {shortTime(apt.start_time)}
                    </span>
                    <span className="text-sm font-semibold text-studio-ink">{apt.client_name}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-studio-muted tabular-nums">
                    {apt.services_snapshot.map((s) => s.name).join(' · ')} ·{' '}
                    {formatPhoneInput(apt.client_whatsapp)}
                  </p>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markSent(apt.id)}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-[background-color,border-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A4C]/35 ${
                    alreadySent
                      ? 'border border-[#CBE3D4] bg-[#EEF6F1] text-[#1F6A43]'
                      : 'bg-[#1F7A4C] text-white hover:bg-[#19643E]'
                  }`}
                >
                  {alreadySent ? (
                    <>
                      <Check aria-hidden="true" className="h-4 w-4" /> Lembrete aberto
                    </>
                  ) : (
                    <>
                      <MessageCircle aria-hidden="true" className="h-4 w-4" /> Enviar lembrete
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
