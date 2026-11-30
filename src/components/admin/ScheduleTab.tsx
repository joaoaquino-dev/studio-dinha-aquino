import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { formatDateBR, shortTime, toISODate } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import {
  DAY_LABELS,
  type BlockedSlot,
  type BusinessHoursMap,
  type DayKey,
  type StudioSettings,
} from '../../types/studio';
import { Button } from '../ui/Button';

interface ScheduleTabProps {
  settings: StudioSettings;
  onSettingsUpdated: (next: StudioSettings) => void;
}

const DAY_KEYS: DayKey[] = ['1', '2', '3', '4', '5', '6', '0'];

export function ScheduleTab({ settings, onSettingsUpdated }: ScheduleTabProps) {
  const [hours, setHours] = useState<BusinessHoursMap>(settings.business_hours);
  const [slotInterval, setSlotInterval] = useState<number>(settings.slot_interval_minutes);
  const [savingHours, setSavingHours] = useState(false);
  const [hoursMessage, setHoursMessage] = useState<string | null>(null);

  const [blocks, setBlocks] = useState<BlockedSlot[]>([]);
  const [blockDate, setBlockDate] = useState<string>(toISODate(new Date()));
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [reason, setReason] = useState('');
  const [savingBlock, setSavingBlock] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const loadBlocks = useCallback(async () => {
    const today = toISODate(new Date());
    const { data } = await supabase
      .from('blocked_slots')
      .select('*')
      .gte('block_date', today)
      .order('block_date', { ascending: true })
      .order('start_time', { ascending: true });
    if (data) setBlocks(data as BlockedSlot[]);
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
    setSavingHours(true);
    setHoursMessage(null);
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
      setHoursMessage('Erro ao salvar horários.');
      return;
    }

    onSettingsUpdated(data as StudioSettings);
    setHoursMessage('Horários de atendimento atualizados!');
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
    const { error } = await supabase.from('blocked_slots').delete().eq('id', id);
    if (!error) {
      setBlocks((prev) => prev.filter((b) => b.id !== id));
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-studio-border bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-studio-ink">Horários de atendimento</h2>
            <p className="text-xs text-studio-muted">
              Defina os dias abertos, expediente e intervalo opcional de almoço.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-studio-ink">
            Grade:
            <select
              value={slotInterval}
              onChange={(e) => setSlotInterval(Number(e.target.value))}
              className="h-9 rounded-lg border border-studio-border bg-studio-card px-2 text-xs"
            >
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
            </select>
          </label>
        </div>

        <div className="divide-y divide-studio-border/70">
          {DAY_KEYS.map((dayKey) => {
            const cfg = hours[dayKey] || { enabled: false, start: '09:00', end: '18:00' };
            return (
              <div
                key={dayKey}
                className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <label className="flex min-w-36 cursor-pointer items-center gap-2 text-xs font-semibold text-studio-ink">
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => updateDay(dayKey, { enabled: e.target.checked })}
                    className="h-4 w-4 accent-studio-primary"
                  />
                  {DAY_LABELS[dayKey].full}
                </label>

                {cfg.enabled ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="time"
                      value={cfg.start}
                      onChange={(e) => updateDay(dayKey, { start: e.target.value })}
                      className="h-9 rounded-lg border border-studio-border bg-studio-card px-2"
                    />
                    <span className="text-studio-muted">às</span>
                    <input
                      type="time"
                      value={cfg.end}
                      onChange={(e) => updateDay(dayKey, { end: e.target.value })}
                      className="h-9 rounded-lg border border-studio-border bg-studio-card px-2"
                    />
                    <span className="text-[11px] text-studio-muted">Pausa:</span>
                    <input
                      type="time"
                      value={cfg.break_start || ''}
                      onChange={(e) =>
                        updateDay(dayKey, { break_start: e.target.value || undefined })
                      }
                      className="h-9 rounded-lg border border-studio-border bg-studio-card px-2"
                    />
                    <span className="text-studio-muted">–</span>
                    <input
                      type="time"
                      value={cfg.break_end || ''}
                      onChange={(e) =>
                        updateDay(dayKey, { break_end: e.target.value || undefined })
                      }
                      className="h-9 rounded-lg border border-studio-border bg-studio-card px-2"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-studio-muted">Fechado</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-medium text-emerald-700">{hoursMessage || ''}</span>
          <Button type="button" loading={savingHours} onClick={saveBusinessHours}>
            <Save className="h-4 w-4" /> Salvar horários
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-studio-border bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <CalendarOff className="h-4 w-4 text-studio-primary" />
          <h2 className="text-sm font-bold text-studio-ink">Bloqueios e folgas</h2>
        </div>

        <form onSubmit={handleAddBlock} className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-studio-ink">Data</label>
            <input
              type="date"
              required
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-studio-ink">Motivo (interno)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Folga, curso, consulta"
              className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-studio-ink sm:col-span-2">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-4 w-4 accent-studio-primary"
            />
            Bloquear o dia inteiro (folga)
          </label>

          {!allDay && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-studio-ink">Início</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-studio-ink">Fim</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm"
                />
              </div>
            </>
          )}

          {blockError && (
            <p className="text-xs font-medium text-rose-700 sm:col-span-2">{blockError}</p>
          )}

          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" loading={savingBlock}>
              <Plus className="h-4 w-4" /> Adicionar bloqueio
            </Button>
          </div>
        </form>

        {blocks.length > 0 && (
          <ul className="divide-y divide-studio-border/70 border-t border-studio-border/70 pt-2">
            {blocks.map((block) => (
              <li
                key={block.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-studio-ink">
                    {formatDateBR(block.block_date)}
                  </span>{' '}
                  •{' '}
                  <span className="text-studio-mauve">
                    {block.all_day
                      ? 'Dia inteiro'
                      : `${shortTime(block.start_time || '')} – ${shortTime(block.end_time || '')}`}
                  </span>
                  {block.reason && <span className="text-studio-muted"> ({block.reason})</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteBlock(block.id)}
                  aria-label="Remover bloqueio"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
