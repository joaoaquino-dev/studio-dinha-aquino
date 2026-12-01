import { Check, Plus } from 'lucide-react';
import { formatBRL, formatDuration } from '../../lib/format';
import { calculateServiceDeposit } from '../../lib/scheduling';
import type { Service } from '../../types/studio';

function categoryAnchor(category: string): string {
  return `cat-${category
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}`;
}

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
      <div className="rounded-3xl border border-studio-border bg-white p-9 text-center">
        <p className="font-display text-2xl font-semibold text-studio-primary">
          Carta de procedimentos indisponível
        </p>
        <p className="mt-1.5 text-xs text-studio-muted">
          Entre em contato pelo WhatsApp do studio para consultar horários.
        </p>
      </div>
    );
  }

  function scrollToCategory(category: string) {
    const target = document.getElementById(categoryAnchor(category));
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  return (
    <div className="space-y-9">
      <div>
        <p className="text-[10px] font-semibold tracking-[0.24em] text-studio-mauve-deep uppercase">
          Carta de procedimentos
        </p>
        <h2 className="mt-1 font-display text-[32px] font-medium leading-[1.04] text-studio-primary">
          Escolha seus <span className="italic">procedimentos</span>
        </h2>
        <p className="mt-1.5 text-xs text-studio-muted">
          Toque em <span className="font-semibold text-studio-primary">+</span> para adicionar. Dá
          para combinar mais de um cuidado no mesmo atendimento.
        </p>

        {categories.length > 1 && (
          <nav
            aria-label="Categorias"
            className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1"
          >
            {categories.map((category) => {
              const count = grouped[category].filter((s) => selectedIds.includes(s.id)).length;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => scrollToCategory(category)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-[background-color,border-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                    count > 0
                      ? 'border-studio-primary bg-studio-primary text-white'
                      : 'border-studio-border bg-white text-studio-ink hover:border-studio-rose'
                  }`}
                >
                  {category}
                  {count > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[10px] tabular-nums">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {categories.map((category) => {
        const items = grouped[category];
        return (
          <section key={category} id={categoryAnchor(category)} className="space-y-3">
            <div className="flex items-baseline gap-3 px-1">
              <h3 className="font-display text-2xl font-semibold leading-none text-studio-primary">
                {category}
              </h3>
              <span aria-hidden="true" className="h-px flex-1 bg-studio-rose/30" />
              <span className="text-[11px] font-medium text-studio-muted tabular-nums">
                {String(items.length).padStart(2, '0')}
              </span>
            </div>

            <div className="overflow-hidden rounded-3xl border border-studio-border/85 bg-white divide-y divide-studio-border/65 shadow-[0_10px_30px_rgba(36,20,29,0.05)]">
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
                    className={`group relative flex w-full items-start gap-4 px-5 py-4.5 text-left transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-studio-primary/35 ${
                      isSelected ? 'bg-studio-card' : 'bg-white hover:bg-studio-card/55'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[3px] transition-opacity duration-200 ${
                        isSelected ? 'bg-studio-primary opacity-100' : 'opacity-0'
                      }`}
                    />

                    <span
                      aria-hidden="true"
                      className={`mt-0.5 shrink-0 font-display text-lg italic leading-none tabular-nums transition-[color] duration-150 ${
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
                        key={isSelected ? 'selected' : 'idle'}
                        aria-hidden="true"
                        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-[background-color,border-color,color] duration-150 ${
                          isSelected
                            ? 'animate-spring-pop border-studio-primary bg-studio-primary text-white'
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
