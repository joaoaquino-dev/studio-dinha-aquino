import { ArrowLeft, Check, ChevronRight, Lock, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmStep } from '../components/booking/ConfirmStep';
import { DateTimeStep } from '../components/booking/DateTimeStep';
import { PixSuccessStep } from '../components/booking/PixSuccessStep';
import { ServiceStep } from '../components/booking/ServiceStep';
import { Button } from '../components/ui/Button';
import { StudioLogo } from '../components/ui/StudioLogo';
import { addDays, cleanDigits, formatBRL, formatDuration, getDayKey, toISODate } from '../lib/format';
import { calculateServicesSummary, generateAvailableSlots } from '../lib/scheduling';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BusyInterval,
  PublicBookingResult,
  Service,
  StudioSettings,
} from '../types/studio';

type Step = 'services' | 'datetime' | 'confirm' | 'success';

const STEP_LABELS: { key: Exclude<Step, 'success'>; label: string; short: string }[] = [
  { key: 'services', label: 'Serviços', short: '1' },
  { key: 'datetime', label: 'Data e hora', short: '2' },
  { key: 'confirm', label: 'Confirmar', short: '3' },
];

const STEP_ORDER: Record<Exclude<Step, 'success'>, number> = {
  services: 0,
  datetime: 1,
  confirm: 2,
};

function findFirstEnabledDate(settings: StudioSettings): string {
  const today = toISODate(new Date());
  for (let i = 0; i < 30; i++) {
    const candidate = addDays(today, i);
    if (settings.business_hours[getDayKey(candidate)]?.enabled) {
      return candidate;
    }
  }
  return today;
}

export function BookingPage() {
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>('services');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(toISODate(new Date()));
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [busyIntervals, setBusyIntervals] = useState<BusyInterval[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<PublicBookingResult | null>(null);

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

    if (settingsRes.error || !settingsRes.data) {
      setInitError('Não foi possível carregar a agenda agora. Tente novamente em instantes.');
    } else {
      const loadedSettings = settingsRes.data as StudioSettings;
      setSettings(loadedSettings);
      setSelectedDate(findFirstEnabledDate(loadedSettings));
    }

    if (!servicesRes.error && servicesRes.data) {
      setServices(servicesRes.data as Service[]);
    }

    setLoadingInit(false);
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadBusySlots = useCallback(async (dateISO: string) => {
    if (!isSupabaseConfigured || !dateISO) return;
    setLoadingSlots(true);
    setSlotsError(false);
    const { data, error } = await supabase.rpc('get_busy_intervals', {
      p_date: dateISO,
    });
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
        <p className="mt-3 rounded-2xl border border-studio-border bg-white p-5 text-xs leading-relaxed text-studio-muted">
          Configure <code className="font-mono text-studio-primary">VITE_SUPABASE_URL</code> e{' '}
          <code className="font-mono text-studio-primary">VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
          <code className="font-mono text-studio-primary">.env</code> para ativar o agendamento.
        </p>
      </main>
    );
  }

  const currentStepIndex = step === 'success' ? 3 : STEP_ORDER[step];

  return (
    <div className="min-h-screen bg-studio-bg pb-32">
      <header className="border-b border-studio-border bg-studio-card">
        <div className="mx-auto max-w-lg px-4 pt-5 pb-4">
          <div className="flex items-center gap-3.5">
            <StudioLogo size="md" />
            <div className="min-w-0 flex-1">
              <h1
                translate="no"
                className="font-display text-[26px] font-semibold leading-[1.08] tracking-tight text-studio-primary"
              >
                {settings?.studio_name || 'Studio Dinha Aquino'}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-studio-mauve-deep">
                {settings?.subtitle || 'Beleza & Estética'}
              </p>
              <p className="mt-1 truncate text-xs text-studio-muted">
                <span>{settings?.professional_name || 'Dinha Aquino'}</span>
                {settings?.address && (
                  <>
                    <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                      ·
                    </span>
                    <span>{settings.address}</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {step !== 'success' && (
          <nav
            aria-label="Etapas do agendamento"
            className="mx-auto grid max-w-lg grid-cols-3 border-t border-studio-border/80 px-4"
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
                  className={`relative flex min-h-11 items-center justify-center gap-1.5 px-1 text-xs font-semibold transition-[color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-studio-primary/35 ${
                    isActive
                      ? 'text-studio-primary'
                      : isDone
                        ? 'text-studio-ink hover:text-studio-primary'
                        : 'cursor-default text-studio-muted/70'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] tabular-nums ${
                      isActive
                        ? 'bg-studio-primary text-white'
                        : isDone
                          ? 'bg-studio-rose/25 text-studio-primary'
                          : 'bg-studio-border/70 text-studio-muted'
                    }`}
                  >
                    {isDone ? <Check className="h-3 w-3" /> : item.short}
                  </span>
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-studio-primary"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-lg px-4 pt-5">
        {loadingInit ? (
          <div className="space-y-3" aria-busy="true" aria-label="Carregando serviços">
            <div className="h-7 w-48 animate-pulse rounded-lg bg-studio-border/60" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-studio-border/70 bg-white"
              />
            ))}
          </div>
        ) : initError || !settings ? (
          <div
            role="alert"
            className="rounded-2xl border border-studio-border bg-white p-6 text-center"
          >
            <p className="text-sm font-semibold text-studio-ink">
              {initError || 'Não foi possível carregar a agenda.'}
            </p>
            <p className="mt-1 text-xs text-studio-muted">
              Verifique sua conexão com a internet e tente novamente.
            </p>
            <Button type="button" variant="outline" onClick={loadInitial} className="mt-4">
              <RefreshCw aria-hidden="true" className="h-4 w-4" /> Tentar novamente
            </Button>
          </div>
        ) : (
          <div key={step} className="animate-step-enter">
            {step === 'services' && (
              <ServiceStep
                services={services}
                selectedIds={selectedServiceIds}
                onToggle={toggleService}
              />
            )}

            {step === 'datetime' && (
              <DateTimeStep
                businessHours={settings.business_hours}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                availableSlots={availableSlots}
                loadingSlots={loadingSlots}
                slotsError={slotsError}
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

        <footer className="mt-10 flex items-center justify-center pb-4">
          <Link
            to="/admin"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-studio-muted transition-[color] duration-150 hover:text-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
          >
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-studio-rose" />
            Área da profissional
          </Link>
        </footer>
      </main>

      {step !== 'success' && !loadingInit && settings && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-studio-border bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-lg items-center gap-3 px-4 py-3">
            {step !== 'services' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => goToStep(step === 'confirm' ? 'datetime' : 'services')}
                aria-label="Voltar etapa anterior"
                className="min-w-11 px-3"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              </Button>
            )}

            <div className="min-w-0 flex-1">
              {selectedServices.length > 0 ? (
                <>
                  <p className="truncate text-xs text-studio-muted tabular-nums">
                    {selectedServices.length}{' '}
                    {selectedServices.length === 1 ? 'procedimento' : 'procedimentos'} ·{' '}
                    {formatDuration(summary.totalDurationMinutes)}
                  </p>
                  <p className="truncate text-sm font-semibold text-studio-primary tabular-nums">
                    {formatBRL(summary.totalPriceCents)}
                    {summary.totalDepositCents > 0 && (
                      <span className="ml-1.5 text-xs font-normal text-studio-muted">
                        (sinal {formatBRL(summary.totalDepositCents)})
                      </span>
                    )}
                  </p>
                </>
              ) : (
                <p className="text-xs text-studio-muted">
                  Escolha um ou mais procedimentos
                </p>
              )}
            </div>

            {step === 'services' && (
              <Button
                type="button"
                disabled={selectedServices.length === 0}
                onClick={() => goToStep('datetime')}
              >
                Escolher data <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            )}

            {step === 'datetime' && (
              <Button
                type="button"
                disabled={!selectedTime}
                onClick={() => goToStep('confirm')}
              >
                Continuar <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            )}

            {step === 'confirm' && (
              <Button
                type="button"
                loading={submitting}
                onClick={handleConfirmBooking}
              >
                {submitting ? 'Reservando…' : 'Reservar horário'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
