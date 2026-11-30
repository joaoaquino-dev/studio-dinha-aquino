import { Calendar, Clock, ShieldAlert, User } from 'lucide-react';
import { formatBRL, formatDateBR, formatDuration, formatPhoneInput } from '../../lib/format';
import { calculateServiceDeposit, type ServicesSummary } from '../../lib/scheduling';
import type { Service } from '../../types/studio';

interface ConfirmStepProps {
  services: Service[];
  summary: ServicesSummary;
  dateISO: string;
  time: string;
  professionalName: string;
  cancellationHours: number;
  clientName: string;
  clientWhatsapp: string;
  notes: string;
  policyAccepted: boolean;
  onChangeName: (v: string) => void;
  onChangeWhatsapp: (v: string) => void;
  onChangeNotes: (v: string) => void;
  onChangePolicyAccepted: (v: boolean) => void;
}

export function ConfirmStep({
  services,
  summary,
  dateISO,
  time,
  professionalName,
  cancellationHours,
  clientName,
  clientWhatsapp,
  notes,
  policyAccepted,
  onChangeName,
  onChangeWhatsapp,
  onChangeNotes,
  onChangePolicyAccepted,
}: ConfirmStepProps) {
  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-studio-border bg-studio-card p-3.5">
        <h2 className="text-xs font-semibold tracking-wider text-studio-mauve uppercase">
          Resumo do agendamento
        </h2>

        <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-studio-ink">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 font-medium border border-studio-border">
            <Calendar className="h-3.5 w-3.5 text-studio-rose" />
            {formatDateBR(dateISO)} às {time}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 font-medium border border-studio-border">
            <Clock className="h-3.5 w-3.5 text-studio-rose" />
            {formatDuration(summary.totalDurationMinutes)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 font-medium border border-studio-border">
            <User className="h-3.5 w-3.5 text-studio-rose" />
            {professionalName}
          </span>
        </div>

        <ul className="mt-3 divide-y divide-studio-border/70 border-t border-studio-border/70 text-xs">
          {services.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-studio-ink">{s.name}</p>
                <p className="text-[11px] text-studio-muted">
                  Sinal {s.deposit_percent}% ({formatBRL(calculateServiceDeposit(s.price_cents, s.deposit_percent))})
                </p>
              </div>
              <span className="font-semibold text-studio-ink">{formatBRL(s.price_cents)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-2 space-y-1 border-t border-studio-border pt-2.5 text-xs">
          <div className="flex justify-between text-studio-muted">
            <span>Valor total</span>
            <span className="font-medium text-studio-ink">
              {formatBRL(summary.totalPriceCents)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-bold text-studio-primary">
            <span>Sinal via Pix (para garantir a vaga)</span>
            <span>{formatBRL(summary.totalDepositCents)}</span>
          </div>
          <div className="flex justify-between text-studio-muted">
            <span>Restante no dia do atendimento</span>
            <span>{formatBRL(summary.remainingCents)}</span>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-studio-border bg-white p-3.5">
        <h2 className="text-xs font-semibold tracking-wider text-studio-mauve uppercase">
          Seus dados
        </h2>

        <div>
          <label htmlFor="client-name" className="mb-1 block text-xs font-medium text-studio-ink">
            Nome completo *
          </label>
          <input
            id="client-name"
            type="text"
            required
            autoComplete="name"
            placeholder="Ex.: Maria Silva"
            value={clientName}
            onChange={(e) => onChangeName(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="client-whatsapp" className="mb-1 block text-xs font-medium text-studio-ink">
            WhatsApp (com DDD) *
          </label>
          <input
            id="client-whatsapp"
            type="tel"
            required
            autoComplete="tel"
            placeholder="(61) 99999-9999"
            value={clientWhatsapp}
            onChange={(e) => onChangeWhatsapp(formatPhoneInput(e.target.value))}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="client-notes" className="mb-1 block text-xs font-medium text-studio-ink">
            Observação (opcional)
          </label>
          <input
            id="client-notes"
            type="text"
            placeholder="Alguma alergia ou preferência?"
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-studio-rose/50 bg-studio-card p-3.5">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-studio-primary" />
          <div className="text-xs leading-relaxed text-studio-ink">
            <p className="font-semibold text-studio-primary">
              Política de sinal e cancelamento
            </p>
            <p className="mt-1 text-studio-muted">
              Para confirmar sua reserva, é necessário realizar o pagamento do sinal via Pix
              ({formatBRL(summary.totalDepositCents)}) e enviar o comprovante no WhatsApp.
              Cancelamentos ou reagendamentos com menos de{' '}
              <strong className="text-studio-ink">{cancellationHours}h de antecedência</strong>{' '}
              não possuem estorno do sinal.
            </p>
          </div>
        </div>

        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-studio-border bg-white px-3 py-2 text-xs font-medium text-studio-ink">
          <input
            type="checkbox"
            checked={policyAccepted}
            onChange={(e) => onChangePolicyAccepted(e.target.checked)}
            className="h-4 w-4 accent-studio-primary"
          />
          Li e aceito a política de sinal e cancelamento ({cancellationHours}h sem estorno).
        </label>
      </section>
    </div>
  );
}
