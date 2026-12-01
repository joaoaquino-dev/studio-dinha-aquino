import { ArrowRight } from 'lucide-react';
import { StudioLogo } from '../ui/StudioLogo';

export interface NextFreeSlot {
  label: string;
}

interface HeroSectionProps {
  studioName: string;
  subtitle: string;
  professionalName: string;
  address?: string;
  categories: string[];
  whatsappUrl?: string;
  nextFreeSlot: NextFreeSlot | null;
  checkingNextSlot: boolean;
  onStart: () => void;
}

function joinCategories(categories: string[]): string {
  if (categories.length <= 1) return categories[0] ?? '';
  return `${categories.slice(0, -1).join(', ')} & ${categories[categories.length - 1]}`;
}

/** Separa "Studio Dinha Aquino" em "Studio" + "Dinha Aquino" para a composição tipográfica. */
function splitStudioName(name: string): { lead: string; main: string } {
  const match = name.match(/^(studio|estúdio|espaço|ateliê)\s+(.+)$/i);
  return match ? { lead: match[1], main: match[2] } : { lead: '', main: name };
}

export function HeroSection({
  studioName,
  subtitle,
  professionalName,
  address,
  categories,
  whatsappUrl,
  nextFreeSlot,
  checkingNextSlot,
  onStart,
}: HeroSectionProps) {
  const { lead, main } = splitStudioName(studioName);
  const categoriesLine = joinCategories(categories);

  return (
    <header className="relative overflow-hidden bg-studio-bg">
      <div className="relative mx-auto max-w-lg px-5 pt-5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-10 font-display text-[260px] leading-none font-semibold text-studio-primary/[0.045] italic select-none"
        >
          DA
        </span>
        <div className="flex items-center justify-between gap-3 border-b border-studio-primary/15 pb-4">
          <StudioLogo size="sm" tone="light" />
          {address && (
            <p className="text-right text-[11px] leading-tight text-studio-muted">{address}</p>
          )}
        </div>

        <div className="pt-9">
          <p className="animate-hero-1 text-[11px] font-semibold tracking-[0.28em] text-studio-mauve-deep uppercase">
            {subtitle.split(/[•·|]/)[0].trim()}
          </p>

          <h1 translate="no" className="animate-hero-2 mt-4 font-display text-studio-primary">
            {lead && (
              <span className="block text-[26px] leading-none font-medium italic text-studio-mauve">
                {lead}
              </span>
            )}
            <span className="mt-1 block text-[60px] leading-[0.88] font-medium tracking-[-0.02em] sm:text-[72px]">
              {main}
            </span>
          </h1>

          {categoriesLine && (
            <p className="animate-hero-3 mt-5 max-w-[18rem] font-display text-[22px] leading-snug text-studio-ink/80 italic">
              {categoriesLine}, com hora marcada.
            </p>
          )}
        </div>

        <dl className="animate-hero-3 mt-8 divide-y divide-studio-primary/10 border-y border-studio-primary/15 text-[13px]">
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-studio-muted">Atendimento</dt>
            <dd className="text-right font-medium text-studio-ink">com {professionalName}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-studio-muted">Próxima vaga</dt>
            <dd className="text-right font-semibold text-studio-primary tabular-nums">
              {nextFreeSlot
                ? nextFreeSlot.label
                : checkingNextSlot
                  ? 'consultando…'
                  : 'veja a agenda'}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-studio-muted">Reserva</dt>
            <dd className="text-right font-medium text-studio-ink">
              sinal no Pix, confirmação no WhatsApp
            </dd>
          </div>
        </dl>

        <div className="animate-hero-3 pt-7">
          <button
            type="button"
            onClick={onStart}
            className="group flex min-h-14 w-full items-center justify-between rounded-[14px] bg-studio-primary pr-3 pl-6 text-[15px] font-semibold text-[#FBF3EC] transition-[background-color,transform] duration-150 hover:bg-studio-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-studio-bg active:scale-[0.99]"
          >
            Reservar meu horário
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/10 transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </span>
          </button>

          {whatsappUrl && (
            <p className="mt-3 text-center text-xs text-studio-muted">
              Ficou com dúvida?{' '}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-studio-primary underline decoration-studio-rose underline-offset-4 hover:decoration-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
              >
                Chame no WhatsApp
              </a>
            </p>
          )}
        </div>
      </div>

      {categories.length > 0 && (
        <div
          aria-hidden="true"
          className="mt-8 overflow-hidden bg-studio-primary py-3 text-[#FBF3EC]"
        >
          <div className="ticker-track flex w-max">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center">
                {Array.from({ length: 4 }).flatMap((_, rep) =>
                  categories.map((c) => (
                    <span
                      key={`${copy}-${rep}-${c}`}
                      className="flex items-center font-display text-[22px] italic"
                    >
                      <span className="px-5">{c}</span>
                      <span className="text-xs text-studio-rose-soft not-italic">✦</span>
                    </span>
                  )),
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
