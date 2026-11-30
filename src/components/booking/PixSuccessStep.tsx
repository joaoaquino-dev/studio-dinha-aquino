import { Check, Copy, MessageCircle, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatBRL, formatDateBR, formatWeekdayShort, shortTime } from '../../lib/format';
import { buildPixPayload } from '../../lib/pix';
import { buildDepositProofMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import type { PublicBookingResult, StudioSettings } from '../../types/studio';
import { Button } from '../ui/Button';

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

export function PixSuccessStep({ booking, settings, onNewBooking }: PixSuccessStepProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'key' | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const pixPayload = buildPixPayload({
    pixKey: settings.pix_key,
    recipientName: settings.pix_recipient_name || settings.studio_name,
    city: settings.pix_city || 'BRASILIA',
    amountCents: booking.deposit_cents,
    txid: booking.id.replace(/-/g, '').slice(0, 16).toUpperCase(),
  });

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    buildDepositProofMessage(booking, settings.studio_name),
  );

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
    <div className="space-y-5">
      <section className="rounded-2xl border border-studio-border bg-white p-5 text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-studio-mauve-deep uppercase">
          Pré-reserva registrada
        </p>
        <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-studio-primary">
          Falta só confirmar o sinal
        </h2>
        <p className="mt-2 text-sm font-medium text-studio-ink tabular-nums">
          {formatWeekdayShort(booking.appointment_date)}, {formatDateBR(booking.appointment_date)}{' '}
          às {shortTime(booking.start_time)}
        </p>
        <p className="mt-0.5 text-xs text-studio-muted">
          {booking.services_snapshot.map((s) => s.name).join(' · ')}
        </p>
      </section>

      <section className="space-y-3.5 rounded-2xl border border-studio-border bg-white p-4">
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
                  <Check aria-hidden="true" className="h-4 w-4" /> Código Pix copiado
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
                Não foi possível copiar automaticamente neste navegador. Toque em &ldquo;Ver código
                Pix completo&rdquo; abaixo para selecionar e copiar.
              </p>
            )}

            <div className="flex items-center justify-between gap-2 rounded-xl border border-studio-border bg-studio-card pl-3.5 pr-1.5 py-1">
              <div className="min-w-0">
                <p className="text-[11px] text-studio-muted">Chave Pix</p>
                <p className="truncate text-xs font-semibold text-studio-ink">{settings.pix_key}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(settings.pix_key, 'key')}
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

      <section className="space-y-3 rounded-2xl border border-studio-border bg-white p-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-studio-rose/25 text-xs font-semibold text-studio-primary tabular-nums"
          >
            2
          </span>
          <div>
            <h3 className="text-sm font-semibold text-studio-ink">Envie o comprovante</h3>
            <p className="text-xs text-studio-muted">
              Sua vaga é confirmada assim que o comprovante chegar no WhatsApp.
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
          Enviar comprovante no WhatsApp
        </a>
      </section>

      <Button type="button" variant="outline" fullWidth onClick={onNewBooking}>
        <RotateCcw aria-hidden="true" className="h-4 w-4" /> Fazer outro agendamento
      </Button>
    </div>
  );
}
