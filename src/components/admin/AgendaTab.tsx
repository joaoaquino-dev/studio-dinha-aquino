import { Check, CheckCheck, ChevronLeft, ChevronRight, MessageCircle, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  addDays,
  formatBRL,
  formatDateBR,
  formatPhoneInput,
  formatWeekdayShort,
  shortTime,
  toISODate,
} from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { buildWhatsAppUrl } from '../../lib/whatsapp';
import { STATUS_META, type Appointment, type AppointmentStatus } from '../../types/studio';
import { Button } from '../ui/Button';

export function AgendaTab() {
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [anchorDate, setAnchorDate] = useState<string>(toISODate(new Date()));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const endDate = viewMode === 'day' ? anchorDate : addDays(anchorDate, 6);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .gte('appointment_date', anchorDate)
      .lte('appointment_date', endDate)
      .order('appointment_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (!error && data) {
      setAppointments(data as Appointment[]);
    }
    setLoading(false);
  }, [anchorDate, endDate]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function updateStatus(id: string, status: AppointmentStatus) {
    setUpdatingId(id);
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
    if (!error) {
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
    }
    setUpdatingId(null);
  }

  const awaitingCount = appointments.filter((a) => a.status === 'awaiting_deposit').length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-studio-border bg-white p-3">
        <div className="inline-flex rounded-xl bg-studio-bg p-1">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${
              viewMode === 'day'
                ? 'bg-studio-primary text-white shadow-sm'
                : 'text-studio-muted hover:text-studio-ink'
            }`}
          >
            Dia
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${
              viewMode === 'week'
                ? 'bg-studio-primary text-white shadow-sm'
                : 'text-studio-muted hover:text-studio-ink'
            }`}
          >
            Semana (7 dias)
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'day' ? -1 : -7))}
            aria-label="Período anterior"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border bg-studio-card text-studio-ink hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="date"
            value={anchorDate}
            onChange={(e) => e.target.value && setAnchorDate(e.target.value)}
            className="h-9 rounded-lg border border-studio-border bg-studio-card px-2 text-xs font-medium text-studio-ink"
          />

          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'day' ? 1 : 7))}
            aria-label="Próximo período"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border bg-studio-card text-studio-ink hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAnchorDate(toISODate(new Date()))}
            className="h-9 rounded-lg border border-studio-border px-2.5 text-xs font-semibold text-studio-primary hover:bg-studio-card"
          >
            Hoje
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-studio-border bg-white p-3">
          <p className="text-[11px] font-medium text-studio-muted">Período</p>
          <p className="mt-0.5 text-xs font-semibold text-studio-ink">
            {viewMode === 'day'
              ? `${formatWeekdayShort(anchorDate)}, ${formatDateBR(anchorDate)}`
              : `${formatDateBR(anchorDate)} – ${formatDateBR(endDate)}`}
          </p>
        </div>
        <div className="rounded-xl border border-studio-border bg-white p-3">
          <p className="text-[11px] font-medium text-studio-muted">Aguardando sinal</p>
          <p className="mt-0.5 text-lg font-bold text-amber-700">{awaitingCount}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-studio-border bg-white p-3 sm:col-span-1">
          <p className="text-[11px] font-medium text-studio-muted">Sinal confirmado</p>
          <p className="mt-0.5 text-lg font-bold text-emerald-700">{confirmedCount}</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-studio-card" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-studio-border bg-white p-6 text-center text-sm text-studio-muted">
          Nenhum agendamento encontrado para este período.
        </div>
      ) : (
        <div className="space-y-2.5">
          {appointments.map((apt) => {
            const meta = STATUS_META[apt.status];
            const isBusy = updatingId === apt.id;
            const waUrl = buildWhatsAppUrl(
              apt.client_whatsapp,
              `Olá, ${apt.client_name}! Tudo bem? Sobre seu agendamento do dia ${formatDateBR(apt.appointment_date)} às ${shortTime(apt.start_time)}:`,
            );

            return (
              <article
                key={apt.id}
                className="rounded-2xl border border-studio-border bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-studio-primary px-2 py-0.5 text-xs font-bold text-white">
                        {shortTime(apt.start_time)} – {shortTime(apt.end_time)}
                      </span>
                      {viewMode === 'week' && (
                        <span className="text-xs font-medium text-studio-mauve">
                          {formatWeekdayShort(apt.appointment_date)}, {formatDateBR(apt.appointment_date)}
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-studio-ink">{apt.client_name}</h3>
                    <p className="text-xs text-studio-muted">
                      {formatPhoneInput(apt.client_whatsapp)}
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <p className="font-bold text-studio-primary">
                      {formatBRL(apt.total_price_cents)}
                    </p>
                    <p className="text-[11px] text-studio-muted">
                      Sinal: {formatBRL(apt.deposit_cents)}
                    </p>
                  </div>
                </div>

                <p className="mt-2 rounded-lg bg-studio-card px-2.5 py-1.5 text-xs text-studio-ink">
                  {apt.services_snapshot.map((s) => s.name).join(' • ')}
                </p>

                {apt.notes && (
                  <p className="mt-1.5 text-xs text-studio-muted">Obs.: {apt.notes}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {apt.status === 'awaiting_deposit' && (
                    <Button
                      type="button"
                      variant="primary"
                      loading={isBusy}
                      onClick={() => updateStatus(apt.id, 'confirmed')}
                      className="min-h-9 px-3 py-1.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" /> Confirmar sinal
                    </Button>
                  )}

                  {apt.status === 'confirmed' && (
                    <Button
                      type="button"
                      variant="secondary"
                      loading={isBusy}
                      onClick={() => updateStatus(apt.id, 'completed')}
                      className="min-h-9 px-3 py-1.5 text-xs"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Concluir
                    </Button>
                  )}

                  {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                    <Button
                      type="button"
                      variant="outline"
                      loading={isBusy}
                      onClick={() => updateStatus(apt.id, 'cancelled')}
                      className="min-h-9 px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancelar
                    </Button>
                  )}

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
