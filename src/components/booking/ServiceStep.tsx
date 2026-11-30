import { Check, Plus } from 'lucide-react';
import { formatBRL, formatDuration } from '../../lib/format';
import { calculateServiceDeposit } from '../../lib/scheduling';
import type { Service } from '../../types/studio';

interface ServiceStepProps {
  services: Service[];
  selectedIds: string[];
  onToggle: (serviceId: string) => void;
}

export function ServiceStep({ services, selectedIds, onToggle }: ServiceStepProps) {
  const grouped = services.reduce<Record<string, Service[]>>((acc, service) => {
    const key = service.category || 'Procedimentos';
    if (!acc[key]) acc[key] = [];
    acc[key].push(service);
    return acc;
  }, {});

  const categories = Object.keys(grouped);

  if (services.length === 0) {
    return (
      <div className="rounded-2xl border border-studio-border bg-white p-8 text-center">
        <p className="font-display text-xl font-semibold text-studio-primary">
          Agenda temporariamente sem procedimentos
        </p>
        <p className="mt-1 text-xs text-studio-muted">
          Entre em contato pelo WhatsApp do studio para consultar horários.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
          Escolha seus procedimentos
        </h2>
        <p className="mt-1 text-xs text-studio-muted">
          Você pode selecionar mais de um para fazer no mesmo horário.
        </p>
      </div>

      {categories.map((category) => (
        <section key={category} className="space-y-2.5">
          <div className="flex items-center gap-3">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-studio-mauve-deep uppercase">
              {category}
            </h3>
            <span aria-hidden="true" className="h-px flex-1 bg-studio-rose/30" />
          </div>

          <div className="space-y-2.5">
            {grouped[category].map((service) => {
              const isSelected = selectedIds.includes(service.id);
              const depositCents = calculateServiceDeposit(
                service.price_cents,
                service.deposit_percent,
              );

              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(service.id)}
                  className={`group flex w-full items-start justify-between gap-3.5 rounded-2xl border p-4 text-left transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 focus-visible:ring-offset-2 focus-visible:ring-offset-studio-bg active:scale-[0.99] ${
                    isSelected
                      ? 'border-studio-primary bg-studio-card'
                      : 'border-studio-border bg-white hover:border-studio-rose/70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-snug text-studio-ink">
                      {service.name}
                    </p>
                    {service.description && (
                      <p className="mt-1 text-xs leading-relaxed text-studio-muted">
                        {service.description}
                      </p>
                    )}
                    <p className="mt-2.5 text-xs text-studio-muted tabular-nums">
                      <span>{formatDuration(service.duration_minutes)}</span>
                      {service.deposit_percent > 0 && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                            ·
                          </span>
                          <span>
                            Sinal {service.deposit_percent}% ({formatBRL(depositCents)})
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2.5">
                    <span className="text-[15px] font-semibold text-studio-primary tabular-nums">
                      {formatBRL(service.price_cents)}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 items-center justify-center rounded-full border transition-[background-color,border-color,color] duration-150 ${
                        isSelected
                          ? 'border-studio-primary bg-studio-primary text-white'
                          : 'border-studio-border bg-studio-card text-studio-primary group-hover:border-studio-rose'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
