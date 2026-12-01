import { CalendarPlus, Check, Copy, MessageCircle, Navigation, RotateCcw } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { cleanDigits, formatBRL, formatDateBR, formatWeekdayShort, shortTime } from '../../lib/format';
import { buildPixPayload, normalizePixKey } from '../../lib/pix';
import { buildDepositProofMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import type { PublicBookingResult, StudioSettings } from '../../types/studio';
import { Button } from '../ui/Button';
import { StudioLogo } from '../ui/StudioLogo';

interface PixSuccessStepProps {
  booking: PublicBookingResult;
  settings: StudioSettings;
  onNewBooking: () => void;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback abaixo para WebView do Instagram / iOS
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const SPARKS = [
  { dx: '-70px', dy: '-40px', size: 6, color: '#DFB7A7' },
  { dx: '72px', dy: '-46px', size: 5, color: '#F3DCCF' },
  { dx: '-52px', dy: '38px', size: 4, color: '#C58E7A' },
  { dx: '60px', dy: '34px', size: 6, color: '#DFB7A7' },
  { dx: '0px', dy: '-64px', size: 4, color: '#F3DCCF' },
  { dx: '-88px', dy: '2px', size: 4, color: '#C58E7A' },
  { dx: '90px', dy: '-6px', size: 5, color: '#F3DCCF' },
];

function buildGoogleCalendarUrl(
  booking: PublicBookingResult,
  settings: StudioSettings,
): string {
  const day = booking.appointment_date.replace(/-/g, '');
  const start = shortTime(booking.start_time).replace(':', '');
  const end = shortTime(booking.end_time).replace(':', '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${settings.studio_name} · ${booking.services_snapshot.map((s) => s.name).join(', ')}`,
    dates: `${day}T${start}00/${day}T${end}00`,
    ctz: 'America/Sao_Paulo',
    details: `Atendimento com ${settings.professional_name}.`,
  });
  if (settings.address) params.set('location', settings.address);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function PixSuccessStep({ booking, settings, onNewBooking }: PixSuccessStepProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'key' | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const requiresDeposit = booking.deposit_cents > 0;
  const normalizedKey = normalizePixKey(settings.pix_key);
  const hasWhatsapp = cleanDigits(settings.whatsapp_number).length >= 10;

  const pixPayload = requiresDeposit
    ? buildPixPayload({
        pixKey: settings.pix_key,
        recipientName: settings.pix_recipient_name || settings.studio_name,
        city: settings.pix_city || 'BRASILIA',
        amountCents: booking.deposit_cents,
        txid: booking.id.replace(/-/g, '').slice(0, 16).toUpperCase(),
      })
    : '';

  const whatsappUrl = hasWhatsapp
    ? buildWhatsAppUrl(
        settings.whatsapp_number,
        requiresDeposit
          ? buildDepositProofMessage(booking, settings.studio_name)
          : `Olá! Acabei de agendar no *${settings.studio_name}* para ${formatDateBR(booking.appointment_date)} às ${shortTime(booking.start_time)} (${booking.client_name}).`,
      )
    : '';

  async function handleCopy(text: string, type: 'code' | 'key') {
    setCopyFailed(false);
    const ok = await copyTextSafe(text);
    if (ok) {
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2600);
    } else {
      setCopyFailed(true);
    }
  }

  return (
    <div className="space-y-6">
      <section className="editorial-wine-surface rounded-3xl p-2.5 text-white shadow-[0_20px_44px_rgba(46,13,30,0.22)]">
        <div className="rounded-[20px] border border-studio-rose/35 px-5 py-7 text-center">
          <div className="celebrate flex justify-center">
            {SPARKS.map((spark, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="celebrate-spark top-1/2 left-1/2"
                style={
                  {
                    '--dx': spark.dx,
                    '--dy': spark.dy,
                    width: spark.size,
                    height: spark.size,
                    background: spark.color,
                    animationDelay: `${250 + idx * 40}ms`,
                  } as CSSProperties
                }
              />
            ))}
            <div className="animate-spring-pop">
              <StudioLogo size="md" tone="dark" />
            </div>
          </div>
          <p className="mt-3.5 text-[10px] font-semibold tracking-[0.24em] text-studio-rose-soft uppercase">
            {requiresDeposit ? 'Pré-reserva registrada' : 'Agendamento confirmado'}
          </p>
          <h2 className="mt-1.5 font-display text-[36px] font-medium leading-[1.02] text-white">
            {requiresDeposit ? (
              <>
                Seu horário está <span className="italic text-studio-rose-soft">pré-reservado</span>
              </>
            ) : (
              <>
                Seu horário está <span className="italic text-studio-rose-soft">confirmado</span>
              </>
            )}
          </h2>

          <div aria-hidden="true" className="mx-auto my-5 h-px w-16 bg-studio-rose/45" />

          <p className="font-display text-2xl font-medium text-white tabular-nums">
            {formatWeekdayShort(booking.appointment_date)}, {formatDateBR(booking.appointment_date)}{' '}
            · {shortTime(booking.start_time)}
          </p>
          <p className="mt-1 text-xs text-white/75">
            {booking.services_snapshot.map((s) => s.name).join(' · ')}
          </p>

          <div className="mt-5 flex items-center justify-between border-t border-dashed border-studio-rose/40 pt-4 text-xs tabular-nums">
            <span className="text-white/75">
              {requiresDeposit ? 'Sinal para confirmar' : 'Valor no atendimento'}
            </span>
            <span className="font-display text-2xl font-semibold text-studio-rose-soft">
              {formatBRL(requiresDeposit ? booking.deposit_cents : booking.total_price_cents)}
            </span>
          </div>
        </div>
      </section>

      {requiresDeposit && (
        <section className="space-y-4 rounded-3xl border border-studio-border/85 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-studio-primary text-xs font-semibold text-white tabular-nums"
              >
                1
              </span>
              <div>
                <h3 className="text-sm font-semibold text-studio-ink">Pague o sinal via Pix</h3>
                <p className="text-xs text-studio-muted">Valor já preenchido no Copia e Cola</p>
              </div>
            </div>
            <span className="shrink-0 text-base font-bold text-studio-primary tabular-nums">
              {formatBRL(booking.deposit_cents)}
            </span>
          </div>

          {pixPayload ? (
            <>
              <Button
                type="button"
                variant="primary"
                fullWidth
                onClick={() => handleCopy(pixPayload, 'code')}
                className="min-h-12"
              >
                {copiedType === 'code' ? (
                  <>
                    <Check aria-hidden="true" className="animate-spring-pop h-4 w-4" /> Código Pix
                    copiado
                  </>
                ) : (
                  <>
                    <Copy aria-hidden="true" className="h-4 w-4" /> Copiar Pix Copia e Cola
                  </>
                )}
              </Button>

              <div aria-live="polite" className="sr-only">
                {copiedType === 'code' && 'Código Pix copiado para a área de transferência.'}
                {copiedType === 'key' && 'Chave Pix copiada para a área de transferência.'}
              </div>

              {copyFailed && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] px-3 py-2 text-xs text-[#9A2E44]"
                >
                  Não foi possível copiar automaticamente neste navegador. Toque em &ldquo;Ver
                  código Pix completo&rdquo; abaixo para selecionar e copiar.
                </p>
              )}

              <div className="flex items-center justify-between gap-2 rounded-xl border border-studio-border bg-studio-card pl-3.5 pr-1.5 py-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-studio-muted">Chave Pix</p>
                  <p className="truncate text-xs font-semibold text-studio-ink">
                    {normalizedKey || settings.pix_key}
                  </p>
                  {settings.pix_recipient_name && (
                    <p className="mt-0.5 truncate text-[11px] text-studio-muted">
                      {settings.pix_recipient_name}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(normalizedKey || settings.pix_key, 'key')}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-studio-primary transition-[background-color] duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
                >
                  {copiedType === 'key' ? 'Copiada' : 'Copiar chave'}
                </button>
              </div>

              <details className="group text-xs" open={copyFailed}>
                <summary className="cursor-pointer py-1 font-medium text-studio-muted transition-[color] duration-150 hover:text-studio-primary">
                  Ver código Pix completo
                </summary>
                <p className="mt-2 break-all rounded-xl border border-studio-border bg-studio-card p-3 font-mono text-[11px] leading-relaxed text-studio-ink select-all">
                  {pixPayload}
                </p>
              </details>
            </>
          ) : (
            <p className="rounded-xl bg-studio-card p-3.5 text-xs leading-relaxed text-studio-muted">
              Chave Pix ainda não configurada. Envie mensagem no WhatsApp abaixo para combinar o
              pagamento do sinal.
            </p>
          )}
        </section>
      )}

      {hasWhatsapp && (
        <section className="space-y-3.5 rounded-3xl border border-studio-border/85 bg-white p-5">
          <div className="flex items-center gap-2.5">
            {requiresDeposit && (
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-studio-rose/25 text-xs font-semibold text-studio-primary tabular-nums"
              >
                2
              </span>
            )}
            <div>
              <h3 className="text-sm font-semibold text-studio-ink">
                {requiresDeposit ? 'Envie o comprovante' : 'Falar com o studio'}
              </h3>
              <p className="text-xs text-studio-muted">
                {requiresDeposit
                  ? 'Sua vaga é confirmada assim que o comprovante chegar no WhatsApp.'
                  : 'Se precisar tirar alguma dúvida, chame no WhatsApp.'}
              </p>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1F7A4C] px-4 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#19643E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A4C]/40 focus-visible:ring-offset-2 active:scale-[0.985]"
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4" />
            {requiresDeposit ? 'Enviar comprovante no WhatsApp' : 'Confirmar no WhatsApp'}
          </a>
        </section>
      )}

      <div className={`grid gap-2.5 ${settings.address ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <a
          href={buildGoogleCalendarUrl(booking, settings)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-studio-border bg-white px-3 text-xs font-semibold text-studio-ink transition-[background-color,border-color] duration-150 hover:border-studio-rose/60 hover:bg-studio-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
        >
          <CalendarPlus aria-hidden="true" className="h-4 w-4 text-studio-primary" />
          Salvar na agenda
        </a>
        {settings.address ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-studio-border bg-white px-3 text-xs font-semibold text-studio-ink transition-[background-color,border-color] duration-150 hover:border-studio-rose/60 hover:bg-studio-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
          >
            <Navigation aria-hidden="true" className="h-4 w-4 text-studio-primary" />
            Como chegar
          </a>
        ) : null}
      </div>

      <Button type="button" variant="ghost" fullWidth onClick={onNewBooking}>
        <RotateCcw aria-hidden="true" className="h-4 w-4" /> Fazer outro agendamento
      </Button>
    </div>
  );
}
