import { ArrowLeft, ChevronRight, Lock, MapPin, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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

const STEP_LABELS: { key: Exclude<Step, 'success'>; label: string }[] = [
  { key: 'services', label: '1. Serviços' },
  { key: 'datetime', label: '2. Data e Hora' },
  { key: 'confirm', label: '3. Confirmar' },
];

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

  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<PublicBookingResult | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoadingInit(false);
      return;
    }

    let cancelled = false;
    async function loadInitial() {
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

      if (cancelled) return;

      if (settingsRes.error || !settingsRes.data) {
        setInitError('Não foi possível carregar as informações do studio. Verifique o Supabase.');
      } else {
        const loadedSettings = settingsRes.data as StudioSettings;
        setSettings(loadedSettings);
        setSelectedDate(findFirstEnabledDate(loadedSettings));
      }

      if (!servicesRes.error && servicesRes.data) {
        setServices(servicesRes.data as Service[]);
      }

      setLoadingInit(false);
    }

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (step !== 'datetime' || !isSupabaseConfigured || !selectedDate) return;

    let cancelled = false;
    async function loadBusy() {
      setLoadingSlots(true);
      const { data, error } = await supabase.rpc('get_busy_intervals', {
        p_date: selectedDate,
      });
      if (!cancelled) {
        setBusyIntervals(!error && Array.isArray(data) ? (data as BusyInterval[]) : []);
        setLoadingSlots(false);
      }
    }

    loadBusy();
    return () => {
      cancelled = true;
    };
  }, [step, selectedDate]);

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
      setSubmitError('Informe seu nome completo.');
      return;
    }
    if (cleanDigits(clientWhatsapp).length < 10) {
      setSubmitError('Informe um WhatsApp válido com DDD.');
      return;
    }
    if (!policyAccepted) {
      setSubmitError('Você precisa aceitar a política de sinal e cancelamento.');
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
      setSubmitError(error?.message || 'Erro ao finalizar agendamento. Tente novamente.');
      return;
    }

    setBookingResult(data as PublicBookingResult);
    setStep('success');
  }

  function resetBooking() {
    setSelectedServiceIds([]);
    setSelectedTime('');
    setNotes('');
    setPolicyAccepted(false);
    setSubmitError(null);
    setBookingResult(null);
    setStep('services');
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
        <StudioLogo size="lg" />
        <h1 className="mt-4 font-display text-2xl font-bold text-studio-primary">
          Studio Dinha Aquino
        </h1>
        <p className="mt-2 rounded-2xl border border-studio-border bg-white p-4 text-xs leading-relaxed text-studio-muted">
          Configure as variáveis <code className="font-mono text-studio-primary">VITE_SUPABASE_URL</code> e{' '}
          <code className="font-mono text-studio-primary">VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
          <code className="font-mono text-studio-primary">.env</code> e execute a migration SQL em{' '}
          <code className="font-mono text-studio-primary">supabase/migrations</code> para ativar o agendamento online.
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-studio-bg pb-28">
      <header className="border-b border-studio-border/80 bg-studio-card">
        <div className="mx-auto flex max-w-lg items-center gap-3.5 px-4 py-4">
          <StudioLogo size="md" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold leading-tight text-studio-primary">
              {settings?.studio_name || 'Studio Dinha Aquino'}
            </h1>
            <p className="text-xs text-studio-muted">
              {settings?.subtitle || 'Beleza & Estética'}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-studio-mauve">
              <span className="inline-flex items-center gap-1 rounded-full bg-studio-rose/15 px-2 py-0.5 font-medium text-studio-primary">
                <Sparkles className="h-3 w-3" />
                Com {settings?.professional_name || 'Dinha Aquino'}
              </span>
              {settings?.address && (
                <span className="inline-flex items-center gap-1 text-studio-muted">
                  <MapPin className="h-3 w-3 text-studio-rose" />
                  {settings.address}
                </span>
              )}
            </div>
          </div>
        </div>

        {step !== 'success' && (
          <nav aria-label="Etapas do agendamento" className="mx-auto flex max-w-lg gap-1.5 px-4 pb-3">
            {STEP_LABELS.map((item) => {
              const active = step === item.key;
              return (
                <div
                  key={item.key}
                  className={`flex-1 rounded-lg py-1.5 text-center text-[11px] font-semibold transition ${
                    active
                      ? 'bg-studio-primary text-white'
                      : 'bg-studio-bg text-studio-muted'
                  }`}
                >
                  {item.label}
                </div>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-lg px-4 pt-4">
        {loadingInit ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-studio-border bg-studio-card"
              />
            ))}
          </div>
        ) : initError || !settings ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-4 text-sm text-rose-700">
            {initError || 'Erro ao carregar dados.'}
          </div>
        ) : (
          <>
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
                onSelectDate={handleSelectDate}
                onSelectTime={setSelectedTime}
              />
            )}

            {step === 'confirm' && (
              <div className="space-y-3">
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
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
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
          </>
        )}

        <footer className="mt-8 flex items-center justify-center pb-4">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-studio-muted/80 hover:text-studio-primary"
          >
            <Lock className="h-3 w-3" /> Área da profissional
          </Link>
        </footer>
      </main>

      {step !== 'success' && !loadingInit && settings && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-studio-border bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-lg items-center gap-2.5 px-4 py-3">
            {step !== 'services' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(step === 'confirm' ? 'datetime' : 'services')}
                aria-label="Voltar"
                className="px-3"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}

            <div className="min-w-0 flex-1">
              {selectedServices.length > 0 ? (
                <>
                  <p className="truncate text-xs font-semibold text-studio-ink">
                    {selectedServices.length}{' '}
                    {selectedServices.length === 1 ? 'serviço' : 'serviços'} •{' '}
                    {formatDuration(summary.totalDurationMinutes)}
                  </p>
                  <p className="text-xs text-studio-muted">
                    Total{' '}
                    <strong className="text-studio-primary">
                      {formatBRL(summary.totalPriceCents)}
                    </strong>{' '}
                    • Sinal {formatBRL(summary.totalDepositCents)}
                  </p>
                </>
              ) : (
                <p className="text-xs text-studio-muted">Selecione 1 ou mais serviços</p>
              )}
            </div>

            {step === 'services' && (
              <Button
                type="button"
                disabled={selectedServices.length === 0}
                onClick={() => setStep('datetime')}
              >
                Horários <ChevronRight className="h-4 w-4" />
              </Button>
            )}

            {step === 'datetime' && (
              <Button
                type="button"
                disabled={!selectedTime}
                onClick={() => setStep('confirm')}
              >
                Continuar <ChevronRight className="h-4 w-4" />
              </Button>
            )}

            {step === 'confirm' && (
              <Button
                type="button"
                loading={submitting}
                disabled={!policyAccepted || !clientName.trim() || cleanDigits(clientWhatsapp).length < 10}
                onClick={handleConfirmBooking}
              >
                Reservar horário
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
