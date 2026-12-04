import { describe, expect, it } from 'vitest';
import {
  addDays,
  formatBRL,
  formatDateBR,
  formatDuration,
  getDayKey,
  getStudioNow,
  normalizeBrazilPhone,
} from './format';

describe('formatDuration', () => {
  it('mostra minutos abaixo de 1h e horas com minutos acima disso', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(90)).toBe('1h30');
    expect(formatDuration(125)).toBe('2h05');
  });
});

describe('formatBRL', () => {
  it('formata centavos em reais', () => {
    const brl = (cents: number) => formatBRL(cents).replace(/[\u00a0\u202f]/g, ' ');
    expect(brl(4550)).toBe('R$ 45,50');
    expect(brl(125050)).toBe('R$ 1.250,50');
  });
});

describe('datas', () => {
  it('formata data ISO no padrão brasileiro', () => {
    expect(formatDateBR('2026-12-01')).toBe('01/12/2026');
  });

  it('soma dias atravessando virada de mês e de ano', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('retorna o dia da semana como chave (0 = domingo)', () => {
    expect(getDayKey('2026-12-06')).toBe('0');
    expect(getDayKey('2026-12-01')).toBe('2');
  });
});

describe('getStudioNow', () => {
  it('usa o fuso de Brasília independentemente do fuso da máquina', () => {
    // 02:30 UTC do dia 2 = 23:30 do dia 1 em Brasília
    expect(getStudioNow(new Date('2026-12-02T02:30:00Z'))).toEqual({
      dateISO: '2026-12-01',
      minutesOfDay: 23 * 60 + 30,
    });
  });
});

describe('normalizeBrazilPhone', () => {
  it('adiciona DDI 55 só quando ainda não existe', () => {
    expect(normalizeBrazilPhone('(61) 99999-8888')).toBe('5561999998888');
    expect(normalizeBrazilPhone('+55 61 99999-8888')).toBe('5561999998888');
    expect(normalizeBrazilPhone('')).toBe('');
  });
});
