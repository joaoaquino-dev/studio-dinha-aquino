import type { Session } from '@supabase/supabase-js';
import {
  BellRing,
  CalendarDays,
  Clock,
  ExternalLink,
  LogOut,
  QrCode,
  RefreshCw,
  Scissors,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLogin } from '../components/admin/AdminLogin';
import { AgendaTab } from '../components/admin/AgendaTab';
import { RemindersTab } from '../components/admin/RemindersTab';
import { ScheduleTab } from '../components/admin/ScheduleTab';
import { ServicesTab } from '../components/admin/ServicesTab';
import { SettingsTab } from '../components/admin/SettingsTab';
import { Button } from '../components/ui/Button';
import { StudioLogo } from '../components/ui/StudioLogo';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StudioSettings } from '../types/studio';

type AdminTab = 'agenda' | 'reminders' | 'services' | 'schedule' | 'settings';

const TABS: { key: AdminTab; label: string; icon: typeof CalendarDays }[] = [
  { key: 'agenda', label: 'Agenda', icon: CalendarDays },
  { key: 'reminders', label: 'Lembretes', icon: BellRing },
  { key: 'services', label: 'Serviços', icon: Scissors },
  { key: 'schedule', label: 'Horários', icon: Clock },
  { key: 'settings', label: 'Pix & Studio', icon: QrCode },
];

export function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('agenda');
  const [settings, setSettings] = useState<StudioSettings | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAdminAccess = useCallback(async (userId: string) => {
    setIsAdmin(null);
    setAdminCheckError(null);
    const [adminRes, settingsRes] = await Promise.all([
      supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase.from('studio_settings').select('*').eq('id', 1).single(),
    ]);
    if (adminRes.error) {
      setAdminCheckError('Não foi possível verificar suas permissões agora. Verifique a conexão.');
      return;
    }
    setIsAdmin(Boolean(adminRes.data));
    if (settingsRes.data) setSettings(settingsRes.data as StudioSettings);
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      setAdminCheckError(null);
      return;
    }
    checkAdminAccess(session.user.id);
  }, [session, checkAdminAccess]);

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 text-center">
        <StudioLogo size="md" />
        <p className="mt-4 text-sm text-studio-muted">
          Configure o <code className="font-mono text-studio-primary">.env</code> com as credenciais
          do Supabase para acessar o painel administrativo.
        </p>
      </main>
    );
  }

  if (authLoading || (session && isAdmin === null && !adminCheckError)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <StudioLogo size="sm" />
        <p className="text-xs font-medium text-studio-muted">
          {authLoading ? 'Verificando sessão…' : 'Verificando permissões…'}
        </p>
      </main>
    );
  }

  if (!session) {
    return <AdminLogin />;
  }

  if (adminCheckError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-5 text-center">
        <StudioLogo size="md" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-studio-primary">
          Falha de conexão
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-studio-muted">{adminCheckError}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => checkAdminAccess(session.user.id)}
          className="mt-5"
        >
          <RefreshCw aria-hidden="true" className="h-4 w-4" /> Tentar novamente
        </Button>
      </main>
    );
  }

  if (isAdmin === false) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-5 text-center">
        <StudioLogo size="md" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-studio-primary">
          Conta sem permissão
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-studio-muted">
          O e-mail <strong className="text-studio-ink">{session.user.email}</strong> não está
          autorizado no painel do Studio Dinha Aquino.
        </p>
        <Button type="button" onClick={() => supabase.auth.signOut()} className="mt-5">
          Sair e entrar com outra conta
        </Button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-studio-bg pb-12">
      <header className="sticky top-0 z-20 shadow-[0_8px_24px_rgba(46,13,30,0.08)]">
        <div className="editorial-wine-surface text-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <StudioLogo size="sm" tone="dark" />
              <div className="min-w-0">
                <h1
                  translate="no"
                  className="truncate font-display text-2xl font-medium leading-none text-white"
                >
                  Studio Dinha Aquino
                </h1>
                <p className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-studio-rose-soft uppercase">
                  Painel Administrativo
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/"
                aria-label="Ver página pública de agendamento"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition-[background-color] duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose"
              >
                <ExternalLink aria-hidden="true" className="h-4 w-4 text-studio-rose-soft" />
                <span className="hidden sm:inline">Página pública</span>
              </Link>
              <button
                type="button"
                onClick={() => supabase.auth.signOut()}
                aria-label="Sair do painel"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white/85 transition-[background-color,color] duration-150 hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-rose"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="h-px w-full bg-studio-rose/35" />
        </div>

        <div className="border-b border-studio-border bg-studio-card/95 backdrop-blur-md">
          <nav
            role="tablist"
            aria-label="Seções do painel"
            className="no-scrollbar mx-auto flex max-w-4xl gap-1.5 overflow-x-auto px-4 py-2.5"
          >
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-[background-color,border-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                    active
                      ? 'border-studio-primary bg-studio-primary text-white'
                      : 'border-studio-border bg-white text-studio-muted hover:border-studio-rose/70 hover:text-studio-ink'
                  }`}
                >
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-5">
        <div key={tab} className="animate-step-enter">
          {tab === 'agenda' && <AgendaTab />}
          {tab === 'reminders' && settings && <RemindersTab settings={settings} />}
          {tab === 'services' && <ServicesTab />}
          {tab === 'schedule' && settings && (
            <ScheduleTab settings={settings} onSettingsUpdated={setSettings} />
          )}
          {tab === 'settings' && settings && (
            <SettingsTab settings={settings} onSettingsUpdated={setSettings} />
          )}
          {tab !== 'agenda' && tab !== 'services' && !settings && (
            <div className="h-36 animate-pulse rounded-2xl border border-studio-border/60 bg-white" />
          )}
        </div>
      </main>
    </div>
  );
}
