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
        <h2 className="font-display text-[34px] font-medium leading-[1.02] text-studio-primary">
          A carta
        </h2>
        <p className="mt-1.5 text-xs text-studio-muted">
          Escolha um ou mais procedimentos. Eles são feitos em sequência, no mesmo horário.
        </p>

        {categories.length > 1 && (
          <nav
            aria-label="Categorias"
            className="no-scrollbar -mx-5 mt-5 flex items-baseline gap-x-1 overflow-x-auto px-5 pb-1 font-display text-[22px] italic"
          >
            {categories.map((category, idx) => {
              const count = grouped[category].filter((s) => selectedIds.includes(s.id)).length;
              return (
                <span key={category} className="inline-flex shrink-0 items-baseline">
                  {idx > 0 && (
                    <span aria-hidden="true" className="mr-1 text-studio-rose">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => scrollToCategory(category)}
                    className={`inline-flex min-h-10 items-baseline gap-1 px-1 underline-offset-[6px] transition-[color] duration-150 hover:text-studio-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                      count > 0
                        ? 'text-studio-primary underline decoration-studio-rose'
                        : 'text-studio-ink/70'
                    }`}
                  >
                    {category}
                    {count > 0 && (
                      <sup className="font-sans text-[10px] font-semibold not-italic tabular-nums">
                        {count}
                      </sup>
                    )}
                  </button>
                </span>
              );
            })}
          </nav>
        )}
      </div>

      {categories.map((category) => {
        const items = grouped[category];
        return (
          <section key={category} id={categoryAnchor(category)}>
            <div className="flex items-end justify-between gap-3 border-b-2 border-studio-primary pb-2">
              <h3 className="font-display text-[30px] font-medium leading-none text-studio-primary">
                {category}
              </h3>
              <span className="pb-0.5 text-[11px] font-semibold tracking-[0.2em] text-studio-mauve-deep uppercase tabular-nums">
                {items.length} {items.length === 1 ? 'opção' : 'opções'}
              </span>
            </div>

            <div className="divide-y divide-studio-primary/10">
              {items.map((service, index) => {
                const isSelected = selectedIds.includes(service.id);
                const depositCents = calculateServiceDeposit(
                  service.price_cents,
                  service.deposit_percent,
                );
                const itemNumber = String(index + 1);

                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggle(service.id)}
                    className={`group relative -mx-5 flex w-[calc(100%+2.5rem)] items-start gap-4 px-5 py-5 text-left transition-[background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-studio-primary/35 ${
                      isSelected ? 'bg-studio-card' : 'hover:bg-studio-card/60'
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
                      className={`-mt-1 w-7 shrink-0 font-display text-[28px] italic leading-none tabular-nums transition-[color] duration-150 ${
                        isSelected ? 'text-studio-primary' : 'text-studio-rose'
                      }`}
                    >
                      {itemNumber}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="text-[15px] font-semibold leading-snug text-studio-ink">
                          {service.name}
                        </p>
                        <span
                          aria-hidden="true"
                          className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-studio-primary/30"
                        />
                        <span className="shrink-0 font-display text-[19px] font-semibold text-studio-primary tabular-nums">
                          {formatBRL(service.price_cents)}
                        </span>
                      </div>
                      {service.description && (
                        <p className="mt-1 pr-2 text-xs leading-relaxed text-studio-muted">
                          {service.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <p className="text-[11px] text-studio-muted tabular-nums">
                          <span>{formatDuration(service.duration_minutes)}</span>
                          {service.deposit_percent > 0 && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                                ·
                              </span>
                              <span>sinal {formatBRL(depositCents)}</span>
                            </>
                          )}
                        </p>
                        <span
                          key={isSelected ? 'selected' : 'idle'}
                          aria-hidden="true"
                          className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-[background-color,border-color,color] duration-150 ${
                            isSelected
                              ? 'animate-spring-pop border-studio-primary bg-studio-primary text-white'
                              : 'border-studio-primary/25 text-studio-primary group-hover:border-studio-primary'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Escolhido
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" /> Adicionar
                            </>
                          )}
                        </span>
                      </div>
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
