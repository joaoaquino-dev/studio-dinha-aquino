import { Check, Clock, Plus } from 'lucide-react';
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
      <div className="rounded-2xl border border-studio-border bg-studio-card p-6 text-center text-sm text-studio-muted">
        Nenhum serviço disponível para agendamento no momento.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {categories.map((category) => (
        <section key={category} className="space-y-2">
          <h2 className="px-1 text-xs font-semibold tracking-wider text-studio-mauve uppercase">
            {category}
          </h2>
          <div className="space-y-2">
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
                  onClick={() => onToggle(service.id)}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-studio-primary bg-white ring-1 ring-studio-primary/25 shadow-sm'
                      : 'border-studio-border bg-studio-card hover:bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-studio-ink">{service.name}</p>
                    </div>
                    {service.description && (
                      <p className="mt-0.5 text-xs leading-relaxed text-studio-muted">
                        {service.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1 text-studio-muted">
                        <Clock className="h-3.5 w-3.5 text-studio-rose" />
                        {formatDuration(service.duration_minutes)}
                      </span>
                      <span className="font-semibold text-studio-primary">
                        {formatBRL(service.price_cents)}
                      </span>
                      {service.deposit_percent > 0 && (
                        <span className="rounded-full bg-studio-rose/15 px-2 py-0.5 text-[11px] font-medium text-studio-primary">
                          Sinal {service.deposit_percent}% ({formatBRL(depositCents)})
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                      isSelected
                        ? 'border-studio-primary bg-studio-primary text-white'
                        : 'border-studio-border bg-white text-studio-primary'
                    }`}
                  >
                    {isSelected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
