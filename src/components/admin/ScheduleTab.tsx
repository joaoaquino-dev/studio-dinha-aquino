import { Plus, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { formatDateBR, getStudioTodayISO, shortTime } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import {
  DAY_LABELS,
  type BlockedSlot,
  type BusinessHoursMap,
  type DayKey,
  type StudioSettings,
} from '../../types/studio';
import { Button } from '../ui/Button';
import { InlineConfirm } from '../ui/InlineConfirm';

interface ScheduleTabProps {
  settings: StudioSettings;
  onSettingsUpdated: (next: StudioSettings) => void;
}

const DAY_KEYS: DayKey[] = ['1', '2', '3', '4', '5', '6', '0'];

const timeInputClass = 'studio-input !w-auto h-11 px-2.5 text-xs font-medium tabular-nums';

function validateBusinessHours(hours: BusinessHoursMap): string | null {
  for (const key of DAY_KEYS) {
    const cfg = hours[key];
    if (!cfg?.enabled) continue;
    const dayName = DAY_LABELS[key].full;
    if (!cfg.start || !cfg.end || cfg.end <= cfg.start) {
      return `${dayName}: o horário de término deve ser maior que o de início.`;
    }
    const hasBreakStart = Boolean(cfg.break_start);
    const hasBreakEnd = Boolean(cfg.break_end);
    if (hasBreakStart !== hasBreakEnd) {
      return `${dayName}: preencha início e fim da pausa (ou deixe ambos vazios).`;
    }
    if (cfg.break_start && cfg.break_end) {
      if (cfg.break_end <= cfg.break_start || cfg.break_start <= cfg.start || cfg.break_end >= cfg.end) {
        return `${dayName}: a pausa deve estar dentro do expediente (${cfg.start}–${cfg.end}).`;
      }
    }
  }
  return null;
}

export function ScheduleTab({ settings, onSettingsUpdated }: ScheduleTabProps) {
  const [hours, setHours] = useState<BusinessHoursMap>(settings.business_hours);
  const [slotInterval, setSlotInterval] = useState<number>(settings.slot_interval_minutes);
  const [savingHours, setSavingHours] = useState(false);
  const [hoursMessage, setHoursMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const [blocks, setBlocks] = useState<BlockedSlot[]>([]);
  const [blockDate, setBlockDate] = useState<string>(() => getStudioTodayISO());
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [reason, setReason] = useState('');
  const [savingBlock, setSavingBlock] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [confirmDeleteBlockId, setConfirmDeleteBlockId] = useState<string | null>(null);

  const loadBlocks = useCallback(async () => {
    const today = getStudioTodayISO();
    const { data, error } = await supabase
      .from('blocked_slots')
      .select('*')
      .gte('block_date', today)
      .order('block_date', { ascending: true })
      .order('start_time', { ascending: true });
    if (error) {
      setBlockError('Não foi possível carregar os bloqueios.');
    } else if (data) {
      setBlocks(data as BlockedSlot[]);
    }
  }, []);

  useEffect(() => {
    loadBlocks();
  }, [loadBlocks]);

  function updateDay(dayKey: DayKey, patch: Partial<BusinessHoursMap[DayKey]>) {
    setHours((prev) => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], ...patch },
    }));
  }

  async function saveBusinessHours() {
    setHoursMessage(null);
    const validationError = validateBusinessHours(hours);
    if (validationError) {
      setHoursMessage({ type: 'err', text: validationError });
      return;
    }

    setSavingHours(true);
    const { data, error } = await supabase
      .from('studio_settings')
      .update({
        business_hours: hours,
        slot_interval_minutes: slotInterval,
      })
      .eq('id', 1)
      .select()
      .single();
    setSavingHours(false);

    if (error || !data) {
      setHoursMessage({ type: 'err', text: 'Não foi possível salvar os horários.' });
      return;
    }

    onSettingsUpdated(data as StudioSettings);
    setHoursMessage({ type: 'ok', text: 'Horários de atendimento atualizados.' });
    setTimeout(() => setHoursMessage(null), 3000);
  }

  async function handleAddBlock(e: FormEvent) {
    e.preventDefault();
    setBlockError(null);
    if (!allDay && endTime <= startTime) {
      setBlockError('O horário final deve ser maior que o inicial.');
      return;
    }

    setSavingBlock(true);
    const { error } = await supabase.from('blocked_slots').insert({
      block_date: blockDate,
      all_day: allDay,
      start_time: allDay ? null : startTime,
      end_time: allDay ? null : endTime,
      reason: reason.trim(),
    });
    setSavingBlock(false);

    if (error) {
      setBlockError(error.message);
      return;
    }

    setReason('');
    loadBlocks();
  }

  async function handleDeleteBlock(id: string) {
    setBlockError(null);
    const { error } = await supabase.from('blocked_slots').delete().eq('id', id);
    if (error) {
      setBlockError('Não foi possível remover o bloqueio agora.');
    } else {
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      setConfirmDeleteBlockId(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-2xl border border-studio-border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
              Horários de atendimento
            </h2>
            <p className="mt-1 text-xs text-studio-muted">
              Defina os dias abertos, expediente e intervalo opcional de pausa.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="slot-interval" className="text-xs font-medium text-studio-ink">
              Intervalo
            </label>
            <select
              id="slot-interval"
              value={slotInterval}
              onChange={(e) => setSlotInterval(Number(e.target.value))}
              className="h-11 rounded-xl border border-studio-border bg-studio-card px-3 text-xs font-medium text-studio-ink focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            >
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-studio-border/70">
          {DAY_KEYS.map((dayKey) => {
            const cfg = hours[dayKey] || { enabled: false, start: '09:00', end: '18:00' };
            return (
              <div
                key={dayKey}
                className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <label className="flex min-h-11 min-w-36 cursor-pointer items-center gap-2.5 text-xs font-semibold text-studio-ink">
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => updateDay(dayKey, { enabled: e.target.checked })}
                    className="h-5 w-5 rounded accent-studio-primary"
                  />
                  {DAY_LABELS[dayKey].full}
                </label>

                {cfg.enabled ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="time"
                      aria-label={`Início de ${DAY_LABELS[dayKey].full}`}
                      value={cfg.start}
                      onChange={(e) => updateDay(dayKey, { start: e.target.value })}
                      className={timeInputClass}
                    />
                    <span className="text-studio-muted">às</span>
                    <input
                      type="time"
                      aria-label={`Fim de ${DAY_LABELS[dayKey].full}`}
                      value={cfg.end}
                      onChange={(e) => updateDay(dayKey, { end: e.target.value })}
                      className={timeInputClass}
                    />
                    <span className="text-[11px] text-studio-muted">Pausa:</span>
                    <input
                      type="time"
                      aria-label={`Início da pausa de ${DAY_LABELS[dayKey].full}`}
                      value={cfg.break_start || ''}
                      onChange={(e) =>
                        updateDay(dayKey, { break_start: e.target.value || undefined })
                      }
                      className={timeInputClass}
                    />
                    <span className="text-studio-muted">–</span>
                    <input
                      type="time"
                      aria-label={`Fim da pausa de ${DAY_LABELS[dayKey].full}`}
                      value={cfg.break_end || ''}
                      onChange={(e) =>
                        updateDay(dayKey, { break_end: e.target.value || undefined })
                      }
                      className={timeInputClass}
                    />
                  </div>
                ) : (
                  <span className="text-xs text-studio-muted">Fechado</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span
            aria-live="polite"
            className={`text-xs font-medium ${
              hoursMessage?.type === 'err' ? 'text-[#9A2E44]' : 'text-[#1F6A43]'
            }`}
          >
            {hoursMessage?.text || ''}
          </span>
          <Button type="button" loading={savingHours} onClick={saveBusinessHours}>
            <Save aria-hidden="true" className="h-4 w-4" />
            {savingHours ? 'Salvando…' : 'Salvar horários'}
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-studio-border bg-white p-4">
        <div>
          <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
            Bloqueios e folgas
          </h2>
          <p className="mt-1 text-xs text-studio-muted">
            Feche um dia inteiro ou um intervalo específico na agenda online.
          </p>
        </div>

        <form onSubmit={handleAddBlock} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="block-date" className="mb-1.5 block text-xs font-medium text-studio-ink">
              Data
            </label>
            <input
              id="block-date"
              type="date"
              required
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink tabular-nums focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            />
          </div>

          <div>
            <label htmlFor="block-reason" className="mb-1.5 block text-xs font-medium text-studio-ink">
              Motivo <span className="font-normal text-studio-muted">(uso interno)</span>
            </label>
            <input
              id="block-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Folga, curso, consulta…"
              className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            />
          </div>

          <label
            htmlFor="block-all-day"
            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium text-studio-ink sm:col-span-2"
          >
            <input
              id="block-all-day"
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-5 w-5 rounded accent-studio-primary"
            />
            Bloquear o dia inteiro
          </label>

          {!allDay && (
            <>
              <div>
                <label
                  htmlFor="block-start"
                  className="mb-1.5 block text-xs font-medium text-studio-ink"
                >
                  Início
                </label>
                <input
                  id="block-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink tabular-nums focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
                />
              </div>
              <div>
                <label
                  htmlFor="block-end"
                  className="mb-1.5 block text-xs font-medium text-studio-ink"
                >
                  Fim
                </label>
                <input
                  id="block-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink tabular-nums focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
                />
              </div>
            </>
          )}

          {blockError && (
            <p
              role="alert"
              aria-live="polite"
              className="text-xs font-medium text-[#9A2E44] sm:col-span-2"
            >
              {blockError}
            </p>
          )}

          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" loading={savingBlock}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              {savingBlock ? 'Adicionando…' : 'Adicionar bloqueio'}
            </Button>
          </div>
        </form>

        {blocks.length > 0 && (
          <ul className="divide-y divide-studio-border/70 border-t border-studio-border/70 pt-1">
            {blocks.map((block) => {
              const isConfirming = confirmDeleteBlockId === block.id;
              return (
                <li
                  key={block.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="tabular-nums">
                    <span className="font-semibold text-studio-ink">
                      {formatDateBR(block.block_date)}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                      ·
                    </span>
                    <span className="text-studio-mauve-deep">
                      {block.all_day
                        ? 'Dia inteiro'
                        : `${shortTime(block.start_time || '')} – ${shortTime(block.end_time || '')}`}
                    </span>
                    {block.reason && <span className="text-studio-muted"> ({block.reason})</span>}
                  </div>

                  {isConfirming ? (
                    <InlineConfirm
                      confirmLabel="Remover"
                      onConfirm={() => handleDeleteBlock(block.id)}
                      onCancel={() => setConfirmDeleteBlockId(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBlockId(block.id)}
                      aria-label={`Remover bloqueio de ${formatDateBR(block.block_date)}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-[#9A2E44] transition-[background-color] duration-150 hover:bg-[#FDF0F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
