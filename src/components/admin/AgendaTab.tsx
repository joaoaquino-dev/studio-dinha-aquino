import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  addDays,
  formatBRL,
  formatDateBR,
  formatPhoneInput,
  formatWeekdayShort,
  getStudioTodayISO,
  shortTime,
} from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { buildWhatsAppUrl } from '../../lib/whatsapp';
import { STATUS_META, type Appointment, type AppointmentStatus } from '../../types/studio';
import { Button } from '../ui/Button';
import { InlineConfirm } from '../ui/InlineConfirm';

export function AgendaTab() {
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [anchorDate, setAnchorDate] = useState<string>(() => getStudioTodayISO());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const endDate = viewMode === 'day' ? anchorDate : addDays(anchorDate, 6);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .gte('appointment_date', anchorDate)
      .lte('appointment_date', endDate)
      .order('appointment_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) {
      setErrorMsg('Não foi possível carregar a agenda. Verifique sua conexão.');
    } else if (data) {
      setAppointments(data as Appointment[]);
    }
    setLoading(false);
  }, [anchorDate, endDate]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function updateStatus(id: string, status: AppointmentStatus) {
    setUpdatingId(id);
    setErrorMsg(null);
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
    if (error) {
      setErrorMsg('Não foi possível atualizar o status agora. Tente novamente.');
    } else {
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      setConfirmCancelId(null);
    }
    setUpdatingId(null);
  }

  const awaitingCount = appointments.filter((a) => a.status === 'awaiting_deposit').length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-studio-border bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex rounded-xl bg-studio-bg p-1">
            <button
              type="button"
              aria-pressed={viewMode === 'day'}
              onClick={() => setViewMode('day')}
              className={`min-h-11 rounded-lg px-3.5 text-xs font-semibold transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                viewMode === 'day'
                  ? 'bg-studio-primary text-white'
                  : 'text-studio-muted hover:text-studio-ink'
              }`}
            >
              Dia
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'week'}
              onClick={() => setViewMode('week')}
              className={`min-h-11 rounded-lg px-3.5 text-xs font-semibold transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                viewMode === 'week'
                  ? 'bg-studio-primary text-white'
                  : 'text-studio-muted hover:text-studio-ink'
              }`}
            >
              7 dias
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'day' ? -1 : -7))}
              aria-label="Período anterior"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-studio-border bg-studio-card text-studio-ink transition-[border-color,background-color] duration-150 hover:border-studio-rose/70 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>

            <input
              type="date"
              aria-label="Selecionar data da agenda"
              value={anchorDate}
              onChange={(e) => e.target.value && setAnchorDate(e.target.value)}
              className="h-11 rounded-xl border border-studio-border bg-studio-card px-2.5 text-xs font-medium text-studio-ink tabular-nums focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            />

            <button
              type="button"
              onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'day' ? 1 : 7))}
              aria-label="Próximo período"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-studio-border bg-studio-card text-studio-ink transition-[border-color,background-color] duration-150 hover:border-studio-rose/70 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAnchorDate(getStudioTodayISO())}
              className="min-h-11 rounded-xl border border-studio-border bg-white px-3 text-xs font-semibold text-studio-primary transition-[border-color,background-color] duration-150 hover:border-studio-rose/70 hover:bg-studio-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              Hoje
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-studio-border/80 pt-3 text-xs tabular-nums">
          <p className="font-semibold text-studio-ink">
            {viewMode === 'day'
              ? `${formatWeekdayShort(anchorDate)}, ${formatDateBR(anchorDate)}`
              : `${formatDateBR(anchorDate)} – ${formatDateBR(endDate)}`}
          </p>
          <div className="flex items-center gap-3 text-studio-muted">
            <span>
              <strong className="font-semibold text-[#8A5314]">{awaitingCount}</strong> aguardando
              sinal
            </span>
            <span aria-hidden="true" className="text-studio-rose">
              ·
            </span>
            <span>
              <strong className="font-semibold text-[#1F6A43]">{confirmedCount}</strong>{' '}
              {confirmedCount === 1 ? 'confirmado' : 'confirmados'}
            </span>
          </div>
        </div>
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
              className="h-32 animate-pulse rounded-2xl border border-studio-border/60 bg-white"
            />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-studio-border bg-white p-8 text-center">
          <p className="font-display text-xl font-semibold text-studio-primary">
            Agenda livre neste período
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Nenhum atendimento marcado para{' '}
            {viewMode === 'day' ? formatDateBR(anchorDate) : 'estes 7 dias'}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((apt) => {
            const meta = STATUS_META[apt.status];
            const isBusy = updatingId === apt.id;
            const isConfirmingCancel = confirmCancelId === apt.id;
            const waUrl = buildWhatsAppUrl(
              apt.client_whatsapp,
              `Olá, ${apt.client_name}! Tudo bem? Sobre seu agendamento do dia ${formatDateBR(apt.appointment_date)} às ${shortTime(apt.start_time)}:`,
            );

            return (
              <article
                key={apt.id}
                className="rounded-2xl border border-studio-border bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-studio-primary tabular-nums">
                        {shortTime(apt.start_time)} – {shortTime(apt.end_time)}
                      </span>
                      {viewMode === 'week' && (
                        <span className="text-xs font-medium text-studio-mauve-deep tabular-nums">
                          {formatWeekdayShort(apt.appointment_date)},{' '}
                          {formatDateBR(apt.appointment_date)}
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-[15px] font-semibold text-studio-ink">
                      {apt.client_name}
                    </h3>
                    <p className="text-xs text-studio-muted tabular-nums">
                      {formatPhoneInput(apt.client_whatsapp)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-semibold text-studio-primary">
                      {formatBRL(apt.total_price_cents)}
                    </p>
                    <p className="text-[11px] text-studio-muted">
                      Sinal {formatBRL(apt.deposit_cents)}
                    </p>
                  </div>
                </div>

                <p className="mt-2.5 border-t border-studio-border/70 pt-2.5 text-xs text-studio-ink">
                  {apt.services_snapshot.map((s) => s.name).join(' · ')}
                </p>

                {apt.notes && (
                  <p className="mt-1 text-xs text-studio-muted">Obs.: {apt.notes}</p>
                )}

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  {apt.status === 'awaiting_deposit' && (
                    <Button
                      type="button"
                      variant="primary"
                      loading={isBusy}
                      onClick={() => updateStatus(apt.id, 'confirmed')}
                      className="px-3.5 text-xs"
                    >
                      <Check aria-hidden="true" className="h-4 w-4" /> Confirmar sinal
                    </Button>
                  )}

                  {apt.status === 'confirmed' && (
                    <Button
                      type="button"
                      variant="secondary"
                      loading={isBusy}
                      onClick={() => updateStatus(apt.id, 'completed')}
                      className="px-3.5 text-xs"
                    >
                      <CheckCheck aria-hidden="true" className="h-4 w-4" /> Concluir
                    </Button>
                  )}

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#CBE3D4] bg-[#EEF6F1] px-3.5 text-xs font-semibold text-[#1F6A43] transition-[background-color] duration-150 hover:bg-[#E1F0E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6A43]/35"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4" /> WhatsApp
                  </a>

                  {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                    isConfirmingCancel ? (
                      <InlineConfirm
                        confirmLabel="Confirmar cancelamento"
                        loading={isBusy}
                        onConfirm={() => updateStatus(apt.id, 'cancelled')}
                        onCancel={() => setConfirmCancelId(null)}
                      />
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setConfirmCancelId(apt.id)}
                        className="px-3 text-xs text-[#9A2E44] hover:bg-[#FDF0F2] hover:text-[#9A2E44]"
                      >
                        <XCircle aria-hidden="true" className="h-4 w-4" /> Cancelar
                      </Button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
