import { describe, expect, it } from 'vitest';
import {
  calculateServiceDeposit,
  calculateServicesSummary,
  generateAvailableSlots,
  minutesToTime,
  timeToMinutes,
} from './scheduling';
import type { BusinessHoursMap } from '../types/studio';

const hours: BusinessHoursMap = {
  '0': { enabled: false, start: '09:00', end: '18:00' },
  '1': { enabled: true, start: '09:00', end: '12:00' },
  '2': { enabled: true, start: '09:00', end: '12:00' },
  '3': { enabled: true, start: '09:00', end: '12:00' },
  '4': { enabled: true, start: '09:00', end: '12:00' },
  '5': { enabled: true, start: '09:00', end: '12:00' },
  '6': { enabled: true, start: '12:00', end: '09:00' },
};

const base = {
  businessHours: hours,
  busyIntervals: [],
  intervalMinutes: 30,
};

describe('conversão de horários', () => {
  it('converte HH:MM e HH:MM:SS em minutos e volta', () => {
    expect(timeToMinutes('09:30')).toBe(570);
    expect(timeToMinutes('09:30:00')).toBe(570);
    expect(minutesToTime(570)).toBe('09:30');
    expect(minutesToTime(0)).toBe('00:00');
  });
});

describe('calculateServiceDeposit e resumo', () => {
  it('arredonda o sinal para o centavo mais próximo', () => {
    expect(calculateServiceDeposit(3333, 50)).toBe(1667);
    expect(calculateServiceDeposit(5000, 0)).toBe(0);
  });

  it('retorna zeros para lista vazia', () => {
    expect(calculateServicesSummary([])).toEqual({
      totalDurationMinutes: 0,
      totalPriceCents: 0,
      totalDepositCents: 0,
      remainingCents: 0,
    });
  });
});

describe('generateAvailableSlots — bordas', () => {
  const tomorrow = { dateISO: '2026-12-02', now: new Date('2026-12-01T12:00:00-03:00') };

  it('não gera horários para duração zero ou negativa', () => {
    expect(generateAvailableSlots({ ...base, ...tomorrow, durationMinutes: 0 })).toEqual([]);
    expect(generateAvailableSlots({ ...base, ...tomorrow, durationMinutes: -30 })).toEqual([]);
  });

  it('não gera horários quando o fechamento é antes da abertura', () => {
    // 2026-12-05 é sábado (dayKey = "6"), configurado com 12:00–09:00
    expect(
      generateAvailableSlots({
        ...base,
        dateISO: '2026-12-05',
        now: tomorrow.now,
        durationMinutes: 30,
      }),
    ).toEqual([]);
  });

  it('o último horário termina exatamente no fechamento', () => {
    const slots = generateAvailableSlots({ ...base, ...tomorrow, durationMinutes: 60 });
    expect(slots).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00']);
  });

  it('usa passo mínimo de 15 minutos mesmo com intervalo menor ou zero', () => {
    const slots = generateAvailableSlots({
      ...base,
      ...tomorrow,
      intervalMinutes: 5,
      durationMinutes: 150,
    });
    expect(slots).toEqual(['09:00', '09:15', '09:30']);
  });

  it('hoje exige pelo menos 15 minutos de antecedência', () => {
    const slots = generateAvailableSlots({
      ...base,
      dateISO: '2026-12-01',
      now: new Date('2026-12-01T09:50:00-03:00'),
      durationMinutes: 30,
    });
    // 09:50 + 15 = 10:05 → primeiro horário possível é 10:30
    expect(slots[0]).toBe('10:30');
    expect(slots).not.toContain('10:00');
  });

  it('agendamento encostado (fim = início) não é conflito', () => {
    const slots = generateAvailableSlots({
      ...base,
      ...tomorrow,
      durationMinutes: 60,
      busyIntervals: [
        { start_time: '10:00:00', end_time: '11:00:00', all_day: false, source: 'appointment' },
      ],
    });
    expect(slots).toEqual(['09:00', '11:00']);
  });
});
