import { Clock3, MapPin, MessageCircle, Navigation } from 'lucide-react';
import { useMemo } from 'react';
import { DAY_LABELS, type BusinessHoursMap, type DayKey } from '../../types/studio';

interface StudioInfoSectionProps {
  address?: string;
  businessHours: BusinessHoursMap;
  whatsappUrl?: string;
  cancellationHours: number;
}

const WEEK_ORDER: DayKey[] = ['1', '2', '3', '4', '5', '6', '0'];

function describeDay(hours: BusinessHoursMap[DayKey] | undefined): string {
  if (!hours?.enabled) return 'Fechado';
  return `${hours.start.slice(0, 5)} às ${hours.end.slice(0, 5)}`;
}

/** Agrupa dias consecutivos com o mesmo expediente: "Seg – Sex · 09:00 às 19:00". */
function groupBusinessHours(businessHours: BusinessHoursMap) {
  const groups: { from: DayKey; to: DayKey; label: string }[] = [];
  for (const day of WEEK_ORDER) {
    const label = describeDay(businessHours[day]);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.to = day;
    } else {
      groups.push({ from: day, to: day, label });
    }
  }
  return groups.map((g) => ({
    days:
      g.from === g.to
        ? DAY_LABELS[g.from].short
        : `${DAY_LABELS[g.from].short} – ${DAY_LABELS[g.to].short}`,
    label: g.label,
    closed: g.label === 'Fechado',
  }));
}

export function StudioInfoSection({
  address,
  businessHours,
  whatsappUrl,
  cancellationHours,
}: StudioInfoSectionProps) {
  const hourGroups = useMemo(() => groupBusinessHours(businessHours), [businessHours]);
  const mapsUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : '';

  return (
    <section aria-labelledby="studio-info-heading" className="mt-14 space-y-4">
      <div className="px-1">
        <p className="text-[10px] font-semibold tracking-[0.24em] text-studio-mauve-deep uppercase">
          Visite o studio
        </p>
        <h2
          id="studio-info-heading"
          className="mt-1 font-display text-[28px] font-medium leading-tight text-studio-primary"
        >
          Um espaço pensado <span className="italic">para você</span>
        </h2>
      </div>

      <div className="overflow-hidden rounded-3xl border border-studio-border/85 bg-white shadow-[0_10px_30px_rgba(36,20,29,0.05)]">
        <div className="flex items-start gap-3.5 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-studio-card text-studio-primary">
            <Clock3 aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-studio-ink">Horário de atendimento</p>
            <dl className="mt-2 space-y-1 text-xs tabular-nums">
              {hourGroups.map((g) => (
                <div key={g.days} className="flex justify-between gap-3">
                  <dt className="text-studio-muted">{g.days}</dt>
                  <dd className={g.closed ? 'text-studio-muted/70' : 'font-medium text-studio-ink'}>
                    {g.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {address && (
          <div className="flex items-start gap-3.5 border-t border-studio-border/60 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-studio-card text-studio-primary">
              <MapPin aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-studio-ink">Endereço</p>
              <p className="mt-0.5 text-xs text-studio-muted">{address}</p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-studio-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
              >
                <Navigation aria-hidden="true" className="h-3.5 w-3.5" /> Ver no mapa
              </a>
            </div>
          </div>
        )}

        <div className="border-t border-studio-border/60 bg-studio-card/70 px-5 py-4 text-[11px] leading-relaxed text-studio-muted">
          Reagendamentos e cancelamentos com pelo menos{' '}
          <strong className="font-semibold text-studio-ink">{cancellationHours}h</strong> de
          antecedência, direto pelo WhatsApp.
        </div>
      </div>

      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-[#1F7A4C]/25 bg-[#EEF6F1] px-4 text-sm font-semibold text-[#1F6A43] transition-[background-color,transform] duration-150 hover:bg-[#E2F0E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F7A4C]/40 active:scale-[0.985]"
        >
          <MessageCircle aria-hidden="true" className="h-4 w-4" />
          Tirar dúvidas no WhatsApp
        </a>
      )}
    </section>
  );
}
