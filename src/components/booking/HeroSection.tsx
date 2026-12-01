import { ArrowDown, CalendarHeart, Clock3, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { StudioLogo } from '../ui/StudioLogo';

export interface NextFreeSlot {
  label: string;
}

interface HeroSectionProps {
  studioName: string;
  subtitle: string;
  professionalName: string;
  address?: string;
  whatsappUrl?: string;
  nextFreeSlot: NextFreeSlot | null;
  checkingNextSlot: boolean;
  onStart: () => void;
}

const TRUST_ITEMS = [
  { icon: CalendarHeart, title: 'Hora marcada', text: 'Seu horário é só seu, sem espera' },
  { icon: ShieldCheck, title: 'Sinal via Pix', text: 'Pagamento rápido e seguro' },
  { icon: MessageCircle, title: 'Pelo WhatsApp', text: 'Confirmação direto com a Dinha' },
] as const;

const HOW_IT_WORKS = [
  { n: '01', title: 'Escolha', text: 'os cuidados que deseja' },
  { n: '02', title: 'Reserve', text: 'o dia e horário ideais' },
  { n: '03', title: 'Confirme', text: 'com o sinal via Pix' },
] as const;

export function HeroSection({
  studioName,
  subtitle,
  professionalName,
  address,
  whatsappUrl,
  nextFreeSlot,
  checkingNextSlot,
  onStart,
}: HeroSectionProps) {
  return (
    <>
      <section className="hero-surface relative overflow-hidden rounded-b-[40px] text-white">
        <div aria-hidden="true" className="hero-orb hero-orb-a" />
        <div aria-hidden="true" className="hero-orb hero-orb-b" />

        <div className="relative mx-auto flex max-w-lg flex-col items-center px-6 pt-10 pb-9 text-center">
          <p className="animate-hero-1 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.24em] text-studio-rose-soft uppercase backdrop-blur-sm">
            <Sparkles aria-hidden="true" className="h-3 w-3" />
            Agendamento online
          </p>

          <div className="animate-hero-1 relative mt-7">
            <div aria-hidden="true" className="logo-halo" />
            <StudioLogo size="xl" tone="dark" />
          </div>

          <h1
            translate="no"
            className="animate-hero-2 mt-6 font-display text-[44px] font-medium leading-[0.95] tracking-tight text-[#FBF3EC] sm:text-[54px]"
          >
            {studioName}
          </h1>
          <p className="animate-hero-2 mt-2.5 font-display text-xl italic text-studio-rose-soft">
            {subtitle}
          </p>

          <p className="animate-hero-3 mt-5 max-w-xs text-sm leading-relaxed text-white/75">
            Realce sua beleza natural com um cuidado feito só para você, pelas mãos de{' '}
            <span className="font-semibold text-white">{professionalName}</span>
            {address ? (
              <>
                {' '}
                em <span className="whitespace-nowrap">{address}</span>
              </>
            ) : null}
            .
          </p>

          <div className="animate-hero-3 mt-6 min-h-9">
            {nextFreeSlot ? (
              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center gap-2.5 rounded-full border border-emerald-300/25 bg-emerald-400/10 py-2 pr-4 pl-3 text-xs font-medium text-white transition-[background-color] duration-150 hover:bg-emerald-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose"
              >
                <span aria-hidden="true" className="live-dot" />
                <span>
                  Próximo horário livre: <strong className="font-semibold tabular-nums">{nextFreeSlot.label}</strong>
                </span>
              </button>
            ) : checkingNextSlot ? (
              <span className="inline-flex items-center gap-2 text-xs text-white/55">
                <Clock3 aria-hidden="true" className="h-3.5 w-3.5" /> Consultando a agenda…
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onStart}
            className="cta-shine animate-hero-3 mt-4 inline-flex min-h-14 w-full max-w-xs items-center justify-center gap-2 rounded-2xl px-6 text-base font-semibold text-studio-primary-deep shadow-[0_14px_34px_rgba(197,142,122,0.35)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(197,142,122,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-studio-primary active:scale-[0.98]"
          >
            Agendar meu horário
            <ArrowDown aria-hidden="true" className="h-4 w-4" />
          </button>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="animate-hero-3 mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-white/70 transition-[color] duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose"
            >
              <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
              Prefere conversar antes? Chame no WhatsApp
            </a>
          )}

          <ul className="animate-hero-3 mt-7 grid w-full grid-cols-3 gap-2">
            {TRUST_ITEMS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="rounded-2xl border border-white/10 bg-white/[0.05] px-2 py-3.5 backdrop-blur-sm"
              >
                <Icon aria-hidden="true" className="mx-auto h-5 w-5 text-studio-rose-soft" />
                <p className="mt-2 text-[11px] font-semibold text-white">{title}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-white/60">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Como funciona" className="mx-auto max-w-lg px-5 pt-8">
        <ol className="grid grid-cols-3 gap-2">
          {HOW_IT_WORKS.map((item, idx) => (
            <li key={item.n} className="relative text-center">
              {idx < HOW_IT_WORKS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-4 left-[calc(50%+22px)] h-px w-[calc(100%-44px)] bg-gradient-to-r from-studio-rose/60 to-studio-border"
                />
              )}
              <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-studio-rose/50 bg-studio-card font-display text-sm font-semibold text-studio-primary italic">
                {item.n}
              </span>
              <p className="mt-2 text-xs font-semibold text-studio-ink">{item.title}</p>
              <p className="text-[11px] leading-snug text-studio-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
