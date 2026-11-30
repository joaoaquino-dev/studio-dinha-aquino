import { describe, expect, it } from 'vitest';
import { formatPhoneInput, parseReaisToCents } from './format';
import { buildPixPayload, crc16Ccitt, normalizePixKey } from './pix';
import { calculateServicesSummary, generateAvailableSlots } from './scheduling';
import { buildWhatsAppUrl } from './whatsapp';
import type { BusinessHoursMap, BusyInterval } from '../types/studio';

const defaultHours: BusinessHoursMap = {
  '0': { enabled: false, start: '09:00', end: '18:00' },
  '1': { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
  '2': { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
  '3': { enabled: true, start: '09:00', end: '18:00' },
  '4': { enabled: true, start: '09:00', end: '18:00' },
  '5': { enabled: true, start: '09:00', end: '18:00' },
  '6': { enabled: true, start: '09:00', end: '14:00' },
};

describe('calculateServicesSummary', () => {
  it('soma duração, preço e sinal calculado individualmente por serviço', () => {
    const summary = calculateServicesSummary([
      { duration_minutes: 40, price_cents: 6000, deposit_percent: 30 }, // 1800
      { duration_minutes: 90, price_cents: 18000, deposit_percent: 50 }, // 9000
    ]);

    expect(summary).toEqual({
      totalDurationMinutes: 130,
      totalPriceCents: 24000,
      totalDepositCents: 10800,
      remainingCents: 13200,
    });
  });
});

describe('generateAvailableSlots', () => {
  it('remove horários em conflito com agendamentos, almoço e fechamento', () => {
    // 2026-12-01 é terça-feira (dayKey = "2")
    const busy: BusyInterval[] = [
      { start_time: '10:00:00', end_time: '11:00:00', all_day: false, source: 'appointment' },
    ];

    const slots = generateAvailableSlots({
      dateISO: '2026-12-01',
      durationMinutes: 60,
      businessHours: defaultHours,
      busyIntervals: busy,
      intervalMinutes: 30,
      now: new Date(2026, 10, 30, 9, 0),
    });

    // 09:00 ok (09:00-10:00), 09:30 conflita com 10:00, 10:00/10:30 conflitam, 11:00 ok, 11:30 conflita com almoço 12:00
    expect(slots).toContain('09:00');
    expect(slots).not.toContain('09:30');
    expect(slots).not.toContain('10:00');
    expect(slots).toContain('11:00');
    expect(slots).not.toContain('11:30');
    expect(slots).not.toContain('12:00');
    expect(slots).toContain('13:00');
    expect(slots).toContain('17:00');
    expect(slots).not.toContain('17:30');
  });

  it('retorna lista vazia quando há bloqueio de dia inteiro ou dia fechado', () => {
    const blocked = generateAvailableSlots({
      dateISO: '2026-12-01',
      durationMinutes: 30,
      businessHours: defaultHours,
      busyIntervals: [{ start_time: '00:00', end_time: '23:59', all_day: true, source: 'blocked' }],
      intervalMinutes: 30,
      now: new Date(2026, 10, 30, 9, 0),
    });
    expect(blocked).toEqual([]);

    // 2026-12-06 é domingo (dayKey = "0", desabilitado)
    const sunday = generateAvailableSlots({
      dateISO: '2026-12-06',
      durationMinutes: 30,
      businessHours: defaultHours,
      busyIntervals: [],
      intervalMinutes: 30,
      now: new Date(2026, 10, 30, 9, 0),
    });
    expect(sunday).toEqual([]);
  });
});

describe('buildPixPayload', () => {
  it('gera BR Code válido com valor, chave Pix e CRC16 conferindo', () => {
    const payload = buildPixPayload({
      pixKey: 'dinha@studio.com.br',
      recipientName: 'Studio Dinha Aquino',
      city: 'Brasília',
      amountCents: 4550,
      txid: 'AG123456',
    });

    expect(payload).toContain('br.gov.bcb.pix');
    expect(payload).toContain('dinha@studio.com.br');
    expect(payload).toContain('540545.50');
    expect(payload).toContain('BRASILIA');

    const withoutCrc = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(crc).toBe(crc16Ccitt(withoutCrc));
  });
});

describe('buildWhatsAppUrl', () => {
  it('normaliza telefone brasileiro adicionando DDI 55 e codifica mensagem', () => {
    const url = buildWhatsAppUrl('(61) 99999-8888', 'Olá Dinha!');
    expect(url).toBe('https://wa.me/5561999998888?text=Ol%C3%A1%20Dinha!');
  });
});

describe('bordas de celular, dinheiro, fuso e Pix', () => {
  it('remove prefixo +55 no autofill de celular sem cortar os últimos dígitos', () => {
    expect(formatPhoneInput('+55 (61) 99999-8888')).toBe('(61) 99999-8888');
    expect(formatPhoneInput('5561999998888')).toBe('(61) 99999-8888');
    expect(formatPhoneInput('61999998888')).toBe('(61) 99999-8888');
  });

  it('converte preço em reais com vírgula ou ponto decimal corretamente', () => {
    expect(parseReaisToCents('80,50')).toBe(8050);
    expect(parseReaisToCents('80.50')).toBe(8050);
    expect(parseReaisToCents('80.00')).toBe(8000);
    expect(parseReaisToCents('1.250,50')).toBe(125050);
    expect(parseReaisToCents('120')).toBe(12000);
    expect(parseReaisToCents('')).toBe(0);
  });

  it('bloqueia datas passadas em generateAvailableSlots', () => {
    const slots = generateAvailableSlots({
      dateISO: '2026-11-29',
      durationMinutes: 60,
      businessHours: defaultHours,
      busyIntervals: [],
      intervalMinutes: 30,
      now: new Date('2026-11-30T12:00:00-03:00'),
    });
    expect(slots).toEqual([]);
  });

  it('normaliza chaves Pix de telefone, CPF, e-mail e aleatória', () => {
    expect(normalizePixKey('(61) 99999-8888')).toBe('+5561999998888');
    expect(normalizePixKey('+55 (61) 99999-8888')).toBe('+5561999998888');
    expect(normalizePixKey('123.456.789-00')).toBe('12345678900');
    expect(normalizePixKey('dinha@studio.com.br')).toBe('dinha@studio.com.br');
    expect(normalizePixKey('550e8400-e29b-41d4-a716-446655440000')).toBe(
      '550e8400-e29b-41d4-a716-446655440000',
    );
  });

  it('retorna string vazia quando chave Pix está vazia', () => {
    expect(
      buildPixPayload({
        pixKey: '   ',
        recipientName: 'Studio Dinha Aquino',
        city: 'Brasília',
        amountCents: 5000,
      }),
    ).toBe('');
  });
});
