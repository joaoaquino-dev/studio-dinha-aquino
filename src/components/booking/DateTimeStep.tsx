import { CalendarDays, Clock } from 'lucide-react';
import {
  addDays,
  formatDateBR,
  formatMonthShort,
  formatWeekdayShort,
  getDayKey,
  toISODate,
} from '../../lib/format';
import type { BusinessHoursMap } from '../../types/studio';

interface DateTimeStepProps {
  businessHours: BusinessHoursMap;
  selectedDate: string;
  selectedTime: string;
  availableSlots: string[];
  loadingSlots: boolean;
  onSelectDate: (dateISO: string) => void;
  onSelectTime: (time: string) => void;
}

export function DateTimeStep({
  businessHours,
  selectedDate,
  selectedTime,
  availableSlots,
  loadingSlots,
  onSelectDate,
  onSelectTime,
}: DateTimeStepProps) {
  const todayISO = toISODate(new Date());
  const days = Array.from({ length: 30 }, (_, idx) => addDays(todayISO, idx));

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-studio-border bg-studio-card p-3.5">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-studio-mauve uppercase">
          <CalendarDays className="h-4 w-4 text-studio-rose" />
          Escolha a data
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1.5">
          {days.map((iso) => {
            const enabled = businessHours[getDayKey(iso)]?.enabled ?? false;
            const isSelected = iso === selectedDate;
            const dayNum = iso.slice(8, 10);

            return (
              <button
                key={iso}
                type="button"
                disabled={!enabled}
                onClick={() => onSelectDate(iso)}
                className={`flex min-h-[72px] min-w-[60px] shrink-0 flex-col items-center justify-center rounded-xl border px-2 py-1.5 transition ${
                  isSelected
                    ? 'border-studio-primary bg-studio-primary text-white shadow-sm'
                    : enabled
                      ? 'border-studio-border bg-white text-studio-ink hover:border-studio-rose'
                      : 'cursor-not-allowed border-studio-border/60 bg-studio-bg/70 text-studio-muted/45 line-through'
                }`}
              >
                <span className="text-[11px] font-medium opacity-80">
                  {formatWeekdayShort(iso)}
                </span>
                <span className="text-base font-bold leading-tight">{dayNum}</span>
                <span className="text-[10px] opacity-75">{formatMonthShort(iso)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-studio-border bg-studio-card p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-studio-mauve uppercase">
            <Clock className="h-4 w-4 text-studio-rose" />
            Horários disponíveis
          </div>
          <span className="text-xs font-medium text-studio-muted">
            {formatDateBR(selectedDate)}
          </span>
        </div>

        {loadingSlots ? (
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-11 animate-pulse rounded-xl bg-studio-border/60"
              />
            ))}
          </div>
        ) : availableSlots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-studio-border bg-white p-5 text-center">
            <p className="text-sm font-medium text-studio-ink">
              Nenhum horário livre nesta data
            </p>
            <p className="mt-1 text-xs text-studio-muted">
              Selecione outro dia acima para consultar novos horários com a Dinha.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {availableSlots.map((slot) => {
              const isSelected = slot === selectedTime;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onSelectTime(slot)}
                  className={`min-h-11 rounded-xl border text-sm font-semibold transition ${
                    isSelected
                      ? 'border-studio-primary bg-studio-primary text-white shadow-sm'
                      : 'border-studio-border bg-white text-studio-ink hover:border-studio-rose hover:bg-studio-card'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
