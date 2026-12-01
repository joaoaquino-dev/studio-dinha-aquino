import { ArrowLeft, Check, ChevronRight, Lock, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmStep } from '../components/booking/ConfirmStep';
import { DateTimeStep } from '../components/booking/DateTimeStep';
import { PixSuccessStep } from '../components/booking/PixSuccessStep';
import { HeroSection, type NextFreeSlot } from '../components/booking/HeroSection';
import { ServiceStep } from '../components/booking/ServiceStep';
import { StudioInfoSection } from '../components/booking/StudioInfoSection';
import { Button } from '../components/ui/Button';
import { StudioLogo } from '../components/ui/StudioLogo';
import {
  addDays,
  cleanDigits,
  formatBRL,
  formatDateBR,
  formatDuration,
  formatWeekdayShort,
  getDayKey,
  getStudioTodayISO,
} from '../lib/format';
import { calculateServicesSummary, generateAvailableSlots } from '../lib/scheduling';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import type {
  BusyInterval,
  PublicBookingResult,
  Service,
  StudioSettings,
} from '../types/studio';

type Step = 'services' | 'datetime' | 'confirm' | 'success';

const STEP_LABELS: { key: Exclude<Step, 'success'>; label: string; short: string }[] = [
  { key: 'services', label: 'Serviços', short: '01' },
  { key: 'datetime', label: 'Data e hora', short: '02' },
  { key: 'confirm', label: 'Confirmar', short: '03' },
];

const STEP_ORDER: Record<Step, number> = {
  services: 0,
  datetime: 1,
  confirm: 2,
  success: 3,
};

function findFirstEnabledDate(settings: StudioSettings): string {
  const today = getStudioTodayISO();
  for (let i = 0; i < 30; i++) {
    const candidate = addDays(today, i);
    if (settings.business_hours[getDayKey(candidate)]?.enabled) {
      return candidate;
    }
  }
  return today;
}

function describeSlotDay(dateISO: string): string {
  const today = getStudioTodayISO();
  if (dateISO === today) return 'hoje';
  if (dateISO === addDays(today, 1)) return 'amanhã';
  return `${formatWeekdayShort(dateISO).toLowerCase()}, ${formatDateBR(dateISO).slice(0, 5)}`;
}

/** Procura o primeiro horário livre nos próximos dias para o procedimento mais curto. */
async function findNextFreeSlot(
  settings: StudioSettings,
  services: Service[],
): Promise<NextFreeSlot | null> {
  if (services.length === 0) return null;
  const minDuration = Math.min(...services.map((s) => s.duration_minutes));
  const today = getStudioTodayISO();
  let checkedDays = 0;

  for (let i = 0; i < 14 && checkedDays < 5; i++) {
    const dateISO = addDays(today, i);
    if (!settings.business_hours[getDayKey(dateISO)]?.enabled) continue;
    checkedDays++;

    const { data, error } = await supabase.rpc('get_busy_intervals', { p_date: dateISO });
    if (error) return null;

    const slots = generateAvailableSlots({
      dateISO,
      durationMinutes: minDuration,
      businessHours: settings.business_hours,
      busyIntervals: Array.isArray(data) ? (data as BusyInterval[]) : [],
      intervalMinutes: settings.slot_interval_minutes,
    });
    if (slots.length > 0) {
      return { label: `${describeSlotDay(dateISO)}, ${slots[0]}` };
    }
  }
  return null;
}

export function BookingPage() {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>('services');
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(() => getStudioTodayISO());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [busyIntervals, setBusyIntervals] = useState<BusyInterval[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(false);
  const slotsReqIdRef = useRef(0);

  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<PublicBookingResult | null>(null);
  const [nextFreeSlot, setNextFreeSlot] = useState<NextFreeSlot | null>(null);
  const [checkingNextSlot, setCheckingNextSlot] = useState(false);

  const loadInitial = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingInit(false);
      return;
    }

    setLoadingInit(true);
    setInitError(null);

    const [settingsRes, servicesRes] = await Promise.all([
      supabase.from('studio_settings').select('*').eq('id', 1).single(),
      supabase
        .from('services')
        .select('*')
        .eq('active', true)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true }),
    ]);

    if (settingsRes.error || !settingsRes.data || servicesRes.error) {
      setInitError('Não foi possível carregar a agenda agora. Tente novamente em instantes.');
    } else {
      const loadedSettings = settingsRes.data as StudioSettings;
      setSettings(loadedSettings);
      setSelectedDate(findFirstEnabledDate(loadedSettings));
      setServices((servicesRes.data as Service[]) || []);
    }

    setLoadingInit(false);
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!settings || services.length === 0) return;
    let cancelled = false;
    setCheckingNextSlot(true);
    findNextFreeSlot(settings, services)
      .then((slot) => {
        if (!cancelled) setNextFreeSlot(slot);
      })
      .catch(() => {
        if (!cancelled) setNextFreeSlot(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingNextSlot(false);
      });
    return () => {
      cancelled = true;
    };
  }, [settings, services]);

  const loadBusySlots = useCallback(async (dateISO: string) => {
    if (!isSupabaseConfigured || !dateISO) return;
    const reqId = ++slotsReqIdRef.current;
    setLoadingSlots(true);
    setSlotsError(false);
    const { data, error } = await supabase.rpc('get_busy_intervals', {
      p_date: dateISO,
    });
    if (reqId !== slotsReqIdRef.current) return;
    if (error) {
      setSlotsError(true);
      setBusyIntervals([]);
    } else {
      setBusyIntervals(Array.isArray(data) ? (data as BusyInterval[]) : []);
    }
    setLoadingSlots(false);
  }, []);

  useEffect(() => {
    if (step !== 'datetime' || !selectedDate) return;
    loadBusySlots(selectedDate);
  }, [step, selectedDate, loadBusySlots]);

  function goToStep(next: Step) {
    setSubmitError(null);
    setDirection(STEP_ORDER[next] >= STEP_ORDER[step] ? 'forward' : 'backward');
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );

  const summary = useMemo(
    () => calculateServicesSummary(selectedServices),
    [selectedServices],
  );

  const availableSlots = useMemo(() => {
    if (!settings) return [];
    return generateAvailableSlots({
      dateISO: selectedDate,
      durationMinutes: summary.totalDurationMinutes,
      businessHours: settings.business_hours,
      busyIntervals,
      intervalMinutes: settings.slot_interval_minutes,
    });
  }, [settings, selectedDate, summary.totalDurationMinutes, busyIntervals]);

  function scrollToServices() {
    const target = document.getElementById('servicos');
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  function toggleService(id: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSelectedTime('');
  }

  function handleSelectDate(dateISO: string) {
    setSelectedDate(dateISO);
    setSelectedTime('');
  }

  async function handleConfirmBooking() {
    setSubmitError(null);
    if (clientName.trim().length < 2) {
      setSubmitError('Informe seu nome completo para continuar.');
      document.getElementById('client-name')?.focus();
      return;
    }
    if (cleanDigits(clientWhatsapp).length < 10) {
      setSubmitError('Informe um WhatsApp válido com DDD.');
      document.getElementById('client-whatsapp')?.focus();
      return;
    }
    if (!policyAccepted) {
      setSubmitError('Marque o aceite da política de sinal e cancelamento para reservar.');
      document.getElementById('policy-accept')?.focus();
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase.rpc('create_public_appointment', {
      p_client_name: clientName.trim(),
      p_client_whatsapp: cleanDigits(clientWhatsapp),
      p_appointment_date: selectedDate,
      p_start_time: selectedTime,
      p_service_ids: selectedServiceIds,
      p_policy_accepted: policyAccepted,
      p_notes: notes.trim(),
    });
    setSubmitting(false);

    if (error || !data) {
      setSubmitError(
        error?.message || 'Não foi possível concluir a reserva. Tente novamente.',
      );
      return;
    }

    setBookingResult(data as PublicBookingResult);
    goToStep('success');
  }

  function resetBooking() {
    setSelectedServiceIds([]);
    setSelectedTime('');
    setNotes('');
    setPolicyAccepted(false);
    setSubmitError(null);
    setBookingResult(null);
    goToStep('services');
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-5 text-center">
        <StudioLogo size="lg" />
        <h1 className="mt-5 font-display text-3xl font-semibold text-studio-primary">
          Studio Dinha Aquino
        </h1>
        <p className="mt-3 rounded-[14px] border border-studio-border bg-white p-5 text-xs leading-relaxed text-studio-muted">
          Configure <code className="font-mono text-studio-primary">VITE_SUPABASE_URL</code> e{' '}
          <code className="font-mono text-studio-primary">VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
          <code className="font-mono text-studio-primary">.env</code> para ativar o agendamento.
        </p>
      </main>
    );
  }

  const currentStepIndex = STEP_ORDER[step];
  const hasSelection = selectedServices.length > 0;
  const progressScale = step === 'services' ? 0.3333 : step === 'datetime' ? 0.6666 : 1;
  const serviceCategories = Array.from(
    new Set(services.map((s) => s.category || 'Procedimentos')),
  );
  const contactWhatsappUrl =
    settings && cleanDigits(settings.whatsapp_number).length >= 10
      ? buildWhatsAppUrl(
          settings.whatsapp_number,
          `Olá! Vim pelo site do *${settings.studio_name}* e gostaria de tirar uma dúvida sobre os procedimentos.`,
        )
      : undefined;
  const showBottomBar =
    step !== 'success' && !loadingInit && Boolean(settings) && (step !== 'services' || hasSelection);
  const stepAnimClass =
    direction === 'forward' ? 'animate-step-forward' : 'animate-step-backward';

  return (
    <div className="min-h-screen bg-studio-bg pb-36">
      {step === 'services' ? (
        <HeroSection
          studioName={settings?.studio_name || 'Studio Dinha Aquino'}
          subtitle={settings?.subtitle || 'Beleza & Estética'}
          professionalName={settings?.professional_name || 'Dinha Aquino'}
          address={settings?.address}
          categories={serviceCategories}
          whatsappUrl={contactWhatsappUrl}
          nextFreeSlot={nextFreeSlot}
          checkingNextSlot={checkingNextSlot}
          onStart={scrollToServices}
        />
      ) : (
        <header className="bg-studio-bg">
          <div className="mx-auto flex max-w-lg items-center gap-3 px-5 py-4">
            <StudioLogo size="sm" tone="light" />
            <div className="min-w-0 flex-1">
              <p
                translate="no"
                className="truncate font-display text-2xl font-semibold leading-none text-studio-primary"
              >
                {settings?.studio_name || 'Studio Dinha Aquino'}
              </p>
              <p className="mt-1 truncate text-[11px] text-studio-muted">
                {settings?.professional_name || 'Dinha Aquino'}
                {settings?.address ? ` · ${settings.address}` : ''}
              </p>
            </div>
          </div>
        </header>
      )}

      {step !== 'success' && step !== 'services' && (
        <div className="sticky top-0 z-10 border-y border-studio-border/80 bg-studio-bg/90 backdrop-blur-xl">
          <nav
            aria-label="Etapas do agendamento"
            className="mx-auto grid max-w-lg grid-cols-3 px-4"
          >
            {STEP_LABELS.map((item, idx) => {
              const isActive = step === item.key;
              const isDone = idx < currentStepIndex;
              const canNavigate = isDone;

              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!canNavigate}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => canNavigate && goToStep(item.key)}
                  className={`flex min-h-12 items-center justify-center gap-1.5 px-1 text-xs font-semibold transition-[color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-studio-primary/35 ${
                    isActive
                      ? 'text-studio-primary'
                      : isDone
                        ? 'text-studio-ink hover:text-studio-primary'
                        : 'cursor-default text-studio-muted/60'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] tabular-nums transition-[background-color,color] duration-200 ${
                      isActive
                        ? 'bg-studio-primary text-white'
                        : isDone
                          ? 'bg-studio-rose/25 text-studio-primary'
                          : 'bg-studio-border/80 text-studio-muted'
                    }`}
                  >
                    {isDone ? <Check className="h-3 w-3" /> : item.short}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div aria-hidden="true" className="h-[2px] w-full bg-studio-border/60">
            <div
              className="h-full origin-left bg-studio-primary transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progressScale})` }}
            />
          </div>
        </div>
      )}

      <main id="servicos" className="mx-auto max-w-lg scroll-mt-16 px-5 pt-7">
        {loadingInit ? (
          <div className="space-y-4" aria-busy="true" aria-label="Carregando procedimentos">
            <div className="skeleton-shimmer h-7 w-44 rounded-lg" />
            <div className="overflow-hidden rounded-[18px] border border-studio-border/70 bg-white">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-4 border-b border-studio-border/50 px-5 py-5 last:border-b-0"
                >
                  <div className="flex-1 space-y-2">
                    <div className="skeleton-shimmer h-4 w-3/5 rounded-md" />
                    <div className="skeleton-shimmer h-3 w-2/5 rounded-md" />
                  </div>
                  <div className="skeleton-shimmer h-8 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ) : initError || !settings ? (
          <div
            role="alert"
            className="rounded-[18px] border border-studio-border bg-white p-7 text-center"
          >
            <p className="font-display text-2xl font-semibold text-studio-primary">
              Agenda temporariamente indisponível
            </p>
            <p className="mt-1.5 text-xs text-studio-muted">
              {initError || 'Verifique sua conexão e tente novamente.'}
            </p>
            <Button type="button" variant="outline" onClick={loadInitial} className="mt-5">
              <RefreshCw aria-hidden="true" className="h-4 w-4" /> Tentar novamente
            </Button>
          </div>
        ) : (
          <div key={step} className={stepAnimClass}>
            {step === 'services' && (
              <>
                <ServiceStep
                  services={services}
                  selectedIds={selectedServiceIds}
                  onToggle={toggleService}
                />
                <StudioInfoSection
                  address={settings.address}
                  businessHours={settings.business_hours}
                  whatsappUrl={contactWhatsappUrl}
                  cancellationHours={settings.cancellation_hours}
                />
              </>
            )}

            {step === 'datetime' && (
              <DateTimeStep
                businessHours={settings.business_hours}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                availableSlots={availableSlots}
                loadingSlots={loadingSlots}
                slotsError={slotsError}
                selectedServicesLabel={selectedServices.map((s) => s.name).join(' · ')}
                totalDurationMinutes={summary.totalDurationMinutes}
                onChangeServices={() => goToStep('services')}
                onRetrySlots={() => loadBusySlots(selectedDate)}
                onSelectDate={handleSelectDate}
                onSelectTime={setSelectedTime}
              />
            )}

            {step === 'confirm' && (
              <div className="space-y-4">
                <ConfirmStep
                  services={selectedServices}
                  summary={summary}
                  dateISO={selectedDate}
                  time={selectedTime}
                  professionalName={settings.professional_name}
                  cancellationHours={settings.cancellation_hours}
                  clientName={clientName}
                  clientWhatsapp={clientWhatsapp}
                  notes={notes}
                  policyAccepted={policyAccepted}
                  onChangeName={setClientName}
                  onChangeWhatsapp={setClientWhatsapp}
                  onChangeNotes={setNotes}
                  onChangePolicyAccepted={setPolicyAccepted}
                />
                {submitError && (
                  <p
                    role="alert"
                    aria-live="polite"
                    className="rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] px-3.5 py-2.5 text-xs font-medium text-[#9A2E44]"
                  >
                    {submitError}
                  </p>
                )}
              </div>
            )}

            {step === 'success' && bookingResult && (
              <PixSuccessStep
                booking={bookingResult}
                settings={settings}
                onNewBooking={resetBooking}
              />
            )}
          </div>
        )}

        <footer className="mt-14 flex flex-col items-center gap-2 pb-4 text-center">
          <div aria-hidden="true" className="h-px w-10 bg-studio-rose/45" />
          <Link
            to="/admin"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-studio-muted transition-[color] duration-150 hover:text-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
          >
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-studio-rose" />
            Área da profissional
          </Link>
        </footer>
      </main>

      {showBottomBar && (
        <div className="animate-step-enter pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-[calc(0.85rem+env(safe-area-inset-bottom))]">
          <div
            className={`pointer-events-auto mx-auto flex max-w-lg items-center gap-3 rounded-[14px] border px-4 py-3 transition-[background-color,border-color,box-shadow,transform] duration-200 ${
              hasSelection
                ? 'border-studio-rose/35 bg-[#521D38]/95 text-white backdrop-blur-xl shadow-[0_18px_40px_rgba(46,13,30,0.3)]'
                : 'border-studio-border/90 bg-studio-card/95 text-studio-ink backdrop-blur-xl shadow-[0_10px_28px_rgba(36,20,29,0.08)]'
            }`}
          >
            {step !== 'services' && (
              <button
                type="button"
                onClick={() => goToStep(step === 'confirm' ? 'datetime' : 'services')}
                aria-label="Voltar etapa anterior"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-[background-color,transform] duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose active:scale-[0.96]"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              </button>
            )}

            <div className="min-w-0 flex-1">
              {hasSelection ? (
                <div key={`${selectedServices.length}-${summary.totalPriceCents}`} className="animate-value-bump">
                  <p className="truncate text-[11px] text-studio-rose-soft tabular-nums">
                    {selectedServices.length}{' '}
                    {selectedServices.length === 1 ? 'procedimento' : 'procedimentos'} ·{' '}
                    {formatDuration(summary.totalDurationMinutes)}
                  </p>
                  <p className="truncate text-sm font-semibold text-white tabular-nums">
                    {formatBRL(summary.totalPriceCents)}
                    {summary.totalDepositCents > 0 && (
                      <span className="ml-1.5 text-xs font-normal text-white/75">
                        · sinal {formatBRL(summary.totalDepositCents)}
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <p className="text-xs font-medium text-studio-muted">
                  Selecione um ou mais procedimentos
                </p>
              )}
            </div>

            {step === 'services' && (
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => goToStep('datetime')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-[background-color,color,transform,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                  hasSelection
                    ? 'bg-studio-card text-studio-primary hover:bg-white'
                    : 'bg-studio-primary text-white'
                }`}
              >
                Escolher data <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            )}

            {step === 'datetime' && (
              <button
                type="button"
                disabled={!selectedTime}
                onClick={() => goToStep('confirm')}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-studio-card px-4 text-sm font-semibold text-studio-primary transition-[background-color,transform,opacity] duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Continuar <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            )}

            {step === 'confirm' && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-studio-card px-4 text-sm font-semibold text-studio-primary transition-[background-color,transform,opacity] duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Reservando…' : 'Reservar horário'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
