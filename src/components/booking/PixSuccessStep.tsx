import { Check, CheckCircle2, Copy, MessageCircle, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatBRL, formatDateBR, shortTime } from '../../lib/format';
import { buildPixPayload } from '../../lib/pix';
import { buildDepositProofMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import type { PublicBookingResult, StudioSettings } from '../../types/studio';
import { Button } from '../ui/Button';

interface PixSuccessStepProps {
  booking: PublicBookingResult;
  settings: StudioSettings;
  onNewBooking: () => void;
}

export function PixSuccessStep({ booking, settings, onNewBooking }: PixSuccessStepProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'key' | null>(null);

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
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch {
      // fallback silencioso caso clipboard não esteja disponível em HTTP local
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-studio-border bg-white p-4 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <span className="mt-2 inline-block rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          Aguardando sinal
        </span>
        <h2 className="mt-2 text-lg font-bold text-studio-primary">
          Pré-agendamento registrado!
        </h2>
        <p className="mt-1 text-xs text-studio-muted">
          {formatDateBR(booking.appointment_date)} às {shortTime(booking.start_time)} •{' '}
          {booking.services_snapshot.map((s) => s.name).join(', ')}
        </p>
      </div>

      <div className="rounded-2xl border border-studio-border bg-studio-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider text-studio-mauve uppercase">
            Pagamento do sinal via Pix
          </span>
          <span className="text-base font-bold text-studio-primary">
            {formatBRL(booking.deposit_cents)}
          </span>
        </div>

        {pixPayload ? (
          <>
            <div className="rounded-xl border border-studio-border bg-white p-2.5">
              <p className="mb-1 text-[11px] font-medium text-studio-muted">
                Pix Copia e Cola (valor já preenchido)
              </p>
              <p className="break-all font-mono text-[11px] leading-snug text-studio-ink select-all">
                {pixPayload}
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => handleCopy(pixPayload, 'code')}
            >
              {copiedType === 'code' ? (
                <>
                  <Check className="h-4 w-4" /> Código Pix copiado!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copiar Pix Copia e Cola
                </>
              )}
            </Button>

            <div className="flex items-center justify-between rounded-xl border border-studio-border/80 bg-white px-3 py-2 text-xs">
              <div className="min-w-0 truncate">
                <span className="text-studio-muted">Chave Pix: </span>
                <span className="font-medium text-studio-ink">{settings.pix_key}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(settings.pix_key, 'key')}
                className="ml-2 shrink-0 text-xs font-semibold text-studio-primary hover:underline"
              >
                {copiedType === 'key' ? 'Copiada!' : 'Copiar chave'}
              </button>
            </div>
          </>
        ) : (
          <p className="rounded-xl bg-white p-3 text-xs text-studio-muted">
            Chave Pix ainda não configurada. Envie mensagem no WhatsApp abaixo para concluir seu sinal.
          </p>
        )}
      </div>

      <div className="space-y-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <MessageCircle className="h-4 w-4" />
          Enviar comprovante no WhatsApp
        </a>

        <Button type="button" variant="outline" fullWidth onClick={onNewBooking}>
          <RotateCcw className="h-4 w-4" /> Fazer outro agendamento
        </Button>
      </div>
    </div>
  );
}
