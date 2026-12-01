import { MessageCircle, Navigation } from 'lucide-react';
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
    <section aria-labelledby="studio-info-heading" className="mt-16">
      <h2
        id="studio-info-heading"
        className="font-display text-[34px] font-medium leading-[1.02] text-studio-primary"
      >
        Onde <span className="italic">&amp;</span> quando
      </h2>

      <div className="mt-5 grid grid-cols-1 gap-x-8 border-t border-studio-primary/15 sm:grid-cols-2">
        <div className="border-b border-studio-primary/10 py-4">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-studio-mauve-deep uppercase">
            Horários
          </p>
          <dl className="mt-2.5 space-y-1.5 text-[13px] tabular-nums">
            {hourGroups.map((g) => (
              <div key={g.days} className="flex justify-between gap-3">
                <dt className="text-studio-muted">{g.days}</dt>
                <dd className={g.closed ? 'text-studio-muted/70 italic' : 'font-medium text-studio-ink'}>
                  {g.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {address && (
          <div className="border-b border-studio-primary/10 py-4">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-studio-mauve-deep uppercase">
              Endereço
            </p>
            <p className="mt-2.5 text-[13px] text-studio-ink">{address}</p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-studio-primary underline decoration-studio-rose underline-offset-4 hover:decoration-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              <Navigation aria-hidden="true" className="h-3.5 w-3.5" /> Abrir no mapa
            </a>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-studio-muted">
        Precisa remarcar? Avise com {cancellationHours}h de antecedência pelo WhatsApp.
        {whatsappUrl && (
          <>
            {' '}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-studio-primary underline decoration-studio-rose underline-offset-4 hover:decoration-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
              Chamar no WhatsApp
            </a>
          </>
        )}
      </p>
    </section>
  );
}
