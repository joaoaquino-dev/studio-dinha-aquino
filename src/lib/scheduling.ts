import type { BusinessHoursMap, BusyInterval, Service } from '../types/studio';
import { getDayKey, getStudioNow } from './format';

export interface ServicesSummary {
  totalDurationMinutes: number;
  totalPriceCents: number;
  totalDepositCents: number;
  remainingCents: number;
}

export function calculateServiceDeposit(priceCents: number, depositPercent: number): number {
  return Math.round((priceCents * depositPercent) / 100);
}

export function calculateServicesSummary(
  services: Pick<Service, 'duration_minutes' | 'price_cents' | 'deposit_percent'>[],
): ServicesSummary {
  let totalDurationMinutes = 0;
  let totalPriceCents = 0;
  let totalDepositCents = 0;

  for (const s of services) {
    totalDurationMinutes += s.duration_minutes;
    totalPriceCents += s.price_cents;
    totalDepositCents += calculateServiceDeposit(s.price_cents, s.deposit_percent);
  }

  return {
    totalDurationMinutes,
    totalPriceCents,
    totalDepositCents,
    remainingCents: Math.max(0, totalPriceCents - totalDepositCents),
  };
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateAvailableSlots(params: {
  dateISO: string;
  durationMinutes: number;
  businessHours: BusinessHoursMap;
  busyIntervals: BusyInterval[];
  intervalMinutes: number;
  now?: Date;
}): string[] {
  const { dateISO, durationMinutes, businessHours, busyIntervals, intervalMinutes, now = new Date() } = params;

  if (durationMinutes <= 0) return [];

  const dayConfig = businessHours[getDayKey(dateISO)];
  if (!dayConfig || !dayConfig.enabled) return [];

  if (busyIntervals.some((b) => b.all_day)) return [];

  const openMin = timeToMinutes(dayConfig.start);
  const closeMin = timeToMinutes(dayConfig.end);
  if (closeMin <= openMin) return [];

  const breakStart = dayConfig.break_start ? timeToMinutes(dayConfig.break_start) : null;
  const breakEnd = dayConfig.break_end ? timeToMinutes(dayConfig.break_end) : null;

  const busyRanges = busyIntervals.map((b) => ({
    start: timeToMinutes(b.start_time),
    end: timeToMinutes(b.end_time),
  }));

  const { dateISO: todayISO, minutesOfDay } = getStudioNow(now);
  if (dateISO < todayISO) return [];

  const isToday = dateISO === todayISO;
  const minAllowedStart = isToday ? minutesOfDay + 15 : -1;

  const step = Math.max(15, intervalMinutes || 30);
  const slots: string[] = [];

  for (let start = openMin; start + durationMinutes <= closeMin; start += step) {
    const end = start + durationMinutes;

    if (isToday && start < minAllowedStart) continue;

    if (breakStart !== null && breakEnd !== null && breakEnd > breakStart) {
      if (start < breakEnd && end > breakStart) continue;
    }

    const hasConflict = busyRanges.some((busy) => start < busy.end && end > busy.start);
    if (!hasConflict) {
      slots.push(minutesToTime(start));
    }
  }

  return slots;
}
