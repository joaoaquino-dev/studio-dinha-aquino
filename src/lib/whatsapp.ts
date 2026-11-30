import type { Appointment, PublicBookingResult } from '../types/studio';
import { formatBRL, formatDateBR, normalizeBrazilPhone, shortTime } from './format';

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeBrazilPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildDepositProofMessage(
  booking: PublicBookingResult,
  studioName: string,
): string {
  const servicesList = booking.services_snapshot.map((s) => `• ${s.name}`).join('\n');
  const lines = [
    `Olá! Acabei de agendar no *${studioName}* e estou enviando o comprovante do sinal.`,
    '',
    `*Cliente:* ${booking.client_name}`,
    `*Data:* ${formatDateBR(booking.appointment_date)} às ${shortTime(booking.start_time)}`,
    `*Serviços:*`,
    servicesList,
    `*Sinal pago:* ${formatBRL(booking.deposit_cents)} (Total: ${formatBRL(booking.total_price_cents)})`,
  ];
  return lines.join('\n');
}

export function buildTomorrowReminderMessage(
  appointment: Appointment,
  studioName: string,
  address?: string,
): string {
  const servicesText = appointment.services_snapshot.map((s) => s.name).join(', ');
  const lines = [
    `Olá, ${appointment.client_name}! 💕`,
    `Passando para lembrar do seu horário amanhã no *${studioName}*:`,
    '',
    `📅 *Data:* ${formatDateBR(appointment.appointment_date)}`,
    `⏰ *Horário:* ${shortTime(appointment.start_time)}`,
    `✨ *Serviço(s):* ${servicesText}`,
    ...(address ? [`📍 *Local:* ${address}`] : []),
    '',
    'Te espero lá! Qualquer dúvida, estou por aqui.',
  ];
  return lines.join('\n');
}
