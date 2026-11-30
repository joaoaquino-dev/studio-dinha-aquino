import {
  formatBRL,
  formatDateBR,
  formatDuration,
  formatPhoneInput,
  formatWeekdayShort,
} from '../../lib/format';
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
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-semibold tracking-[0.2em] text-studio-mauve-deep uppercase">
          Último passo
        </p>
        <h2 className="mt-1 font-display text-[30px] font-semibold leading-[1.05] text-studio-primary">
          Revise e <span className="italic font-medium">confirme sua reserva</span>
        </h2>
      </div>

      <section className="overflow-hidden rounded-2xl border border-studio-border bg-white">
        <div className="editorial-wine-surface px-4 py-4 text-white">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-studio-rose-soft uppercase">
            Resumo do atendimento
          </p>
          <p className="mt-1 font-display text-2xl font-medium leading-tight text-white tabular-nums">
            {formatWeekdayShort(dateISO)}, {formatDateBR(dateISO)} · {time}
          </p>
          <p className="mt-1 text-xs text-white/75 tabular-nums">
            Duração prevista {formatDuration(summary.totalDurationMinutes)}
            <span aria-hidden="true" className="mx-1.5 text-studio-rose">
              ·
            </span>
            {professionalName}
          </p>
        </div>

        <div className="p-4">
          <ul className="divide-y divide-studio-border/60 text-xs">
            {services.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-studio-ink">{s.name}</p>
                  {s.deposit_percent > 0 && (
                    <p className="mt-0.5 text-[11px] text-studio-muted tabular-nums">
                      Sinal {s.deposit_percent}% (
                      {formatBRL(calculateServiceDeposit(s.price_cents, s.deposit_percent))})
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold text-studio-ink tabular-nums">
                  {formatBRL(s.price_cents)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-2 space-y-1.5 border-t border-studio-border pt-3 text-xs tabular-nums">
            <div className="flex justify-between text-studio-muted">
              <span>Total dos procedimentos</span>
              <span className="font-medium text-studio-ink">
                {formatBRL(summary.totalPriceCents)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-studio-primary">
              <span>Sinal via Pix agora</span>
              <span>{formatBRL(summary.totalDepositCents)}</span>
            </div>
            <div className="flex justify-between text-studio-muted">
              <span>Restante no dia do atendimento</span>
              <span>{formatBRL(summary.remainingCents)}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3.5 rounded-2xl border border-studio-border bg-white p-4">
        <h3 className="text-[11px] font-semibold tracking-[0.16em] text-studio-mauve-deep uppercase">
          Seus dados
        </h3>

        <div>
          <label htmlFor="client-name" className="mb-1.5 block text-xs font-medium text-studio-ink">
            Nome completo
          </label>
          <input
            id="client-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Ex.: Maria Silva…"
            value={clientName}
            onChange={(e) => onChangeName(e.target.value)}
            className="min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink transition-[background-color,border-color] duration-150 placeholder:text-studio-muted/70 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="client-whatsapp"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            WhatsApp com DDD
          </label>
          <input
            id="client-whatsapp"
            name="tel"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            placeholder="(61) 99999-9999…"
            value={clientWhatsapp}
            onChange={(e) => onChangeWhatsapp(formatPhoneInput(e.target.value))}
            className="min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink tabular-nums transition-[background-color,border-color] duration-150 placeholder:text-studio-muted/70 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
          />
        </div>

        <div>
          <label htmlFor="client-notes" className="mb-1.5 block text-xs font-medium text-studio-ink">
            Observação <span className="font-normal text-studio-muted">(opcional)</span>
          </label>
          <input
            id="client-notes"
            name="notes"
            type="text"
            autoComplete="off"
            placeholder="Alergia, preferência ou recado…"
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            className="min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink transition-[background-color,border-color] duration-150 placeholder:text-studio-muted/70 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-studio-border bg-studio-card p-4">
        <div className="border-l-2 border-studio-rose pl-3">
          <p className="text-xs font-semibold text-studio-primary">
            Política de sinal e cancelamento
          </p>
          <p className="mt-1 text-xs leading-relaxed text-studio-muted">
            A vaga é garantida após o pagamento do sinal via Pix (
            <strong className="font-semibold text-studio-ink tabular-nums">
              {formatBRL(summary.totalDepositCents)}
            </strong>
            ) e envio do comprovante no WhatsApp. Cancelamentos ou reagendamentos com menos de{' '}
            <strong className="font-semibold text-studio-ink">
              {cancellationHours}h de antecedência
            </strong>{' '}
            não possuem estorno do sinal.
          </p>
        </div>

        <label
          htmlFor="policy-accept"
          className="mt-3.5 flex min-h-11 cursor-pointer items-start gap-2.5 pt-1 text-xs leading-snug font-medium text-studio-ink"
        >
          <input
            id="policy-accept"
            type="checkbox"
            checked={policyAccepted}
            onChange={(e) => onChangePolicyAccepted(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded accent-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
          />
          <span>
            Li e aceito a política de sinal e cancelamento ({cancellationHours}h sem estorno).
          </span>
        </label>
      </section>
    </div>
  );
}
