import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import {
  addDays,
  formatDateBR,
  formatDuration,
  formatMonthShort,
  formatWeekdayShort,
  getDayKey,
  getStudioTodayISO,
} from '../../lib/format';
import type { BusinessHoursMap } from '../../types/studio';
import { Button } from '../ui/Button';

interface DateTimeStepProps {
  businessHours: BusinessHoursMap;
  selectedDate: string;
  selectedTime: string;
  availableSlots: string[];
  loadingSlots: boolean;
  slotsError?: boolean;
  selectedServicesLabel?: string;
  totalDurationMinutes?: number;
  onChangeServices?: () => void;
  onRetrySlots?: () => void;
  onSelectDate: (dateISO: string) => void;
  onSelectTime: (time: string) => void;
}

function getSlotPeriod(slot: string): 'morning' | 'afternoon' | 'evening' {
  const hour = Number.parseInt(slot.slice(0, 2), 10);
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

const PERIOD_LABELS = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
} as const;

export function DateTimeStep({
  businessHours,
  selectedDate,
  selectedTime,
  availableSlots,
  loadingSlots,
  slotsError = false,
  selectedServicesLabel,
  totalDurationMinutes,
  onChangeServices,
  onRetrySlots,
  onSelectDate,
  onSelectTime,
}: DateTimeStepProps) {
  const todayISO = getStudioTodayISO();
  const tomorrowISO = addDays(todayISO, 1);
  const days = useMemo(
    () => Array.from({ length: 30 }, (_, idx) => addDays(todayISO, idx)),
    [todayISO],
  );

  const groupedSlots = useMemo(() => {
    const groups: { key: keyof typeof PERIOD_LABELS; slots: string[] }[] = [
      { key: 'morning', slots: [] },
      { key: 'afternoon', slots: [] },
      { key: 'evening', slots: [] },
    ];
    for (const slot of availableSlots) {
      const period = getSlotPeriod(slot);
      groups.find((g) => g.key === period)?.slots.push(slot);
    }
    return groups.filter((g) => g.slots.length > 0);
  }, [availableSlots]);

  const nextAvailableSlot = availableSlots[0] ?? null;
  const selectedDayLabel =
    selectedDate === todayISO
      ? 'Hoje'
      : selectedDate === tomorrowISO
        ? 'Amanhã'
        : `${formatWeekdayShort(selectedDate)}, ${formatDateBR(selectedDate)}`;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-[32px] font-medium leading-[1.04] text-studio-primary">
          Escolha o <span className="italic">dia e horário</span>
        </h2>

        {selectedServicesLabel && (
          <div className="mt-2.5 flex items-center justify-between gap-3 rounded-[14px] border border-studio-border/80 bg-white px-4 py-2.5 text-xs">
            <p className="min-w-0 truncate text-studio-muted">
              <span className="font-medium text-studio-ink">{selectedServicesLabel}</span>
              {totalDurationMinutes ? (
                <span className="tabular-nums"> · {formatDuration(totalDurationMinutes)}</span>
              ) : null}
            </p>
            {onChangeServices && (
              <button
                type="button"
                onClick={onChangeServices}
                className="shrink-0 py-1 text-xs font-semibold text-studio-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
              >
                Alterar
              </button>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="date-heading" className="space-y-3">
        <div className="flex items-baseline justify-between px-0.5">
          <h3
            id="date-heading"
            className="text-[11px] font-semibold tracking-[0.16em] text-studio-mauve-deep uppercase"
          >
            Data
          </h3>
          <span className="text-xs font-medium text-studio-muted tabular-nums">
            {formatWeekdayShort(selectedDate)}, {formatDateBR(selectedDate)}
          </span>
        </div>

        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {days.map((iso) => {
            const enabled = businessHours[getDayKey(iso)]?.enabled ?? false;
            const isSelected = iso === selectedDate;
            const dayNum = iso.slice(8, 10);
            const topLabel =
              iso === todayISO
                ? 'Hoje'
                : iso === tomorrowISO
                  ? 'Amanhã'
                  : formatWeekdayShort(iso);

            return (
              <button
                key={iso}
                type="button"
                disabled={!enabled}
                aria-pressed={isSelected}
                onClick={() => onSelectDate(iso)}
                className={`flex min-h-[82px] min-w-[64px] shrink-0 flex-col items-center justify-center rounded-[14px] border px-2 py-2 transition-[background-color,border-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 active:scale-[0.96] ${
                  isSelected
                    ? 'editorial-wine-surface border-studio-rose/50 text-white shadow-[0_8px_20px_rgba(46,13,30,0.2)]'
                    : enabled
                      ? 'border-studio-border bg-white text-studio-ink hover:border-studio-rose'
                      : 'cursor-not-allowed border-studio-border/50 bg-studio-card/70 text-studio-muted/40'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'text-studio-rose-soft' : 'text-studio-muted'
                  }`}
                >
                  {topLabel}
                </span>
                <span
                  className={`mt-0.5 font-display text-2xl font-semibold leading-none tabular-nums ${
                    !enabled ? 'line-through' : ''
                  }`}
                >
                  {dayNum}
                </span>
                <span
                  className={`mt-1 text-[10px] tracking-wider uppercase ${
                    isSelected ? 'text-white/75' : 'text-studio-muted/75'
                  }`}
                >
                  {formatMonthShort(iso)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {!loadingSlots && !slotsError && nextAvailableSlot && selectedTime !== nextAvailableSlot && (
        <button
          type="button"
          onClick={() => onSelectTime(nextAvailableSlot)}
          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border border-studio-rose/50 bg-studio-card px-4 py-3 text-left transition-[background-color,border-color,transform] duration-150 hover:border-studio-primary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 active:scale-[0.99]"
        >
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-studio-mauve-deep uppercase">
              Próximo horário livre
            </p>
            <p className="mt-0.5 text-sm font-semibold text-studio-primary tabular-nums">
              {selectedDayLabel} às {nextAvailableSlot}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-studio-primary px-3 py-1.5 text-xs font-semibold text-white">
            Escolher <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      <section aria-labelledby="slots-heading" className="space-y-4">
        <div className="flex items-center gap-3">
          <h3
            id="slots-heading"
            className="text-[11px] font-semibold tracking-[0.16em] text-studio-mauve-deep uppercase"
          >
            Horários disponíveis
          </h3>
          <span aria-hidden="true" className="h-px flex-1 bg-studio-rose/30" />
        </div>

        {loadingSlots ? (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-shimmer h-12 rounded-xl border border-studio-border/50"
              />
            ))}
          </div>
        ) : slotsError ? (
          <div
            role="alert"
            className="rounded-[18px] border border-studio-border bg-white p-7 text-center"
          >
            <p className="text-sm font-semibold text-studio-ink">
              Não foi possível carregar os horários deste dia
            </p>
            {onRetrySlots && (
              <Button type="button" variant="outline" onClick={onRetrySlots} className="mt-4">
                <RefreshCw aria-hidden="true" className="h-4 w-4" /> Tentar novamente
              </Button>
            )}
          </div>
        ) : availableSlots.length === 0 ? (
          <div className="rounded-[18px] border border-studio-border bg-white p-8 text-center">
            <p className="font-display text-2xl font-semibold text-studio-primary">
              Agenda completa nesta data
            </p>
            <p className="mt-1.5 text-xs text-studio-muted">
              Escolha outro dia acima para consultar os próximos horários livres.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedSlots.map((group) => (
              <div key={group.key} className="space-y-2.5">
                {groupedSlots.length > 1 && (
                  <p className="font-display text-lg font-semibold text-studio-primary">
                    {PERIOD_LABELS[group.key]}
                  </p>
                )}
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {group.slots.map((slot) => {
                    const isSelected = slot === selectedTime;
                    return (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectTime(slot)}
                        className={`min-h-12 rounded-xl border text-sm font-semibold tabular-nums transition-[background-color,border-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 active:scale-[0.96] ${
                          isSelected
                            ? 'animate-spring-pop border-studio-primary bg-studio-primary text-white shadow-[0_6px_16px_rgba(82,29,56,0.22)]'
                            : 'border-studio-border bg-white text-studio-ink hover:border-studio-rose hover:bg-studio-card'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
