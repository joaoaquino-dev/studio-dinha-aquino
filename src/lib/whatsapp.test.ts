import { describe, expect, it } from 'vitest';
import { buildDepositProofMessage, buildTomorrowReminderMessage } from './whatsapp';
import type { Appointment, PublicBookingResult, ServiceSnapshot } from '../types/studio';

const services: ServiceSnapshot[] = [
  { id: 's1', name: 'Design de sobrancelha', duration_minutes: 40, price_cents: 6000, deposit_percent: 30, deposit_cents: 1800 },
  { id: 's2', name: 'Henna', duration_minutes: 30, price_cents: 4000, deposit_percent: 50, deposit_cents: 2000 },
];

const normalize = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('buildDepositProofMessage', () => {
  it('inclui cliente, data, horário, serviços e valores', () => {
    const booking = {
      id: 'a1',
      client_name: 'Maria',
      appointment_date: '2026-12-10',
      start_time: '14:30:00',
      end_time: '15:40:00',
      total_duration_minutes: 70,
      total_price_cents: 10000,
      deposit_cents: 3800,
      status: 'awaiting_deposit',
      services_snapshot: services,
    } satisfies PublicBookingResult;

    const msg = normalize(buildDepositProofMessage(booking, 'Studio Dinha Aquino'));
    expect(msg).toContain('*Studio Dinha Aquino*');
    expect(msg).toContain('*Cliente:* Maria');
    expect(msg).toContain('10/12/2026 às 14:30');
    expect(msg).toContain('• Design de sobrancelha\n• Henna');
    expect(msg).toContain('*Sinal pago:* R$ 38,00 (Total: R$ 100,00)');
  });
});

describe('buildTomorrowReminderMessage', () => {
  const appointment = {
    client_name: 'Ana',
    appointment_date: '2026-12-10',
    start_time: '09:00:00',
    services_snapshot: services,
  } as Appointment;

  it('lista os serviços separados por vírgula e inclui o endereço quando informado', () => {
    const msg = buildTomorrowReminderMessage(appointment, 'Studio', 'Gama/DF');
    expect(msg).toContain('Olá, Ana!');
    expect(msg).toContain('10/12/2026');
    expect(msg).toContain('09:00');
    expect(msg).toContain('Design de sobrancelha, Henna');
    expect(msg).toContain('📍 *Local:* Gama/DF');
  });

  it('omite a linha de local quando não há endereço', () => {
    expect(buildTomorrowReminderMessage(appointment, 'Studio')).not.toContain('Local:');
  });
});
