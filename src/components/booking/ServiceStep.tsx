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
        <p className="font-display text-2xl font-semibold text-studio-primary">
          Carta de procedimentos indisponível
        </p>
        <p className="mt-1.5 text-xs text-studio-muted">
          Entre em contato pelo WhatsApp do studio para consultar horários.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-studio-mauve-deep uppercase">
            Menu de procedimentos
          </p>
          <h2 className="mt-1 font-display text-[30px] font-semibold leading-[1.05] text-studio-primary">
            Escolha seu <span className="italic font-medium">cuidado</span>
          </h2>
        </div>
        <p className="hidden pb-1 text-right text-[11px] text-studio-muted sm:block">
          Combine mais de um no mesmo horário
        </p>
      </div>

      {categories.map((category) => {
        const items = grouped[category];
        return (
          <section key={category} className="space-y-3">
            <div className="flex items-baseline gap-3">
              <h3 className="font-display text-2xl font-semibold leading-none text-studio-primary">
                {category}
              </h3>
              <span aria-hidden="true" className="h-px flex-1 bg-studio-rose/35" />
              <span className="text-[11px] font-medium text-studio-muted tabular-nums">
                {String(items.length).padStart(2, '0')}{' '}
                {items.length === 1 ? 'opção' : 'opções'}
              </span>
            </div>

            <div className="space-y-2.5">
              {items.map((service, index) => {
                const isSelected = selectedIds.includes(service.id);
                const depositCents = calculateServiceDeposit(
                  service.price_cents,
                  service.deposit_percent,
                );
                const itemNumber = String(index + 1).padStart(2, '0');

                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggle(service.id)}
                    className={`group relative flex w-full items-start gap-3.5 overflow-hidden rounded-2xl border p-4 text-left transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 focus-visible:ring-offset-2 focus-visible:ring-offset-studio-bg active:scale-[0.99] ${
                      isSelected
                        ? 'border-studio-primary bg-studio-card'
                        : 'border-studio-border bg-white hover:border-studio-rose/75'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-1 transition-opacity duration-150 ${
                        isSelected ? 'bg-studio-primary opacity-100' : 'opacity-0'
                      }`}
                    />

                    <span
                      aria-hidden="true"
                      className={`mt-0.5 shrink-0 font-display text-xl italic leading-none tabular-nums ${
                        isSelected ? 'text-studio-primary' : 'text-studio-rose'
                      }`}
                    >
                      {itemNumber}
                    </span>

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
                        className={`flex h-8 w-8 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-150 ${
                          isSelected
                            ? 'border-studio-primary bg-studio-primary text-white scale-105'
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
        );
      })}
    </div>
  );
}
