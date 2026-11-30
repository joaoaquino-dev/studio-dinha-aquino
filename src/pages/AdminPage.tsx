import type { Session } from '@supabase/supabase-js';
import {
  BellRing,
  CalendarDays,
  Clock,
  ExternalLink,
  LogOut,
  QrCode,
  Scissors,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLogin } from '../components/admin/AdminLogin';
import { AgendaTab } from '../components/admin/AgendaTab';
import { RemindersTab } from '../components/admin/RemindersTab';
import { ScheduleTab } from '../components/admin/ScheduleTab';
import { ServicesTab } from '../components/admin/ServicesTab';
import { SettingsTab } from '../components/admin/SettingsTab';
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

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    let cancelled = false;
    Promise.all([
      supabase.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle(),
      supabase.from('studio_settings').select('*').eq('id', 1).single(),
    ]).then(([adminRes, settingsRes]) => {
      if (cancelled) return;
      setIsAdmin(Boolean(adminRes.data));
      if (settingsRes.data) setSettings(settingsRes.data as StudioSettings);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
        <StudioLogo size="md" />
        <p className="mt-3 text-sm text-studio-muted">
          Configure o <code className="font-mono text-studio-primary">.env</code> com as credenciais
          do Supabase para acessar o painel administrativo.
        </p>
      </main>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-studio-muted">
        Verificando sessão...
      </div>
    );
  }

  if (!session) {
    return <AdminLogin />;
  }

  if (isAdmin === false) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-4 text-center">
        <StudioLogo size="md" />
        <p className="mt-3 text-sm font-semibold text-studio-primary">
          Conta sem permissão administrativa
        </p>
        <p className="mt-1 text-xs text-studio-muted">
          O e-mail <strong>{session.user.email}</strong> não está autorizado no painel do Studio Dinha Aquino.
        </p>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="mt-4 min-h-11 rounded-xl bg-studio-primary px-4 text-xs font-semibold text-white"
        >
          Sair e entrar com outra conta
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-studio-bg pb-12">
      <header className="sticky top-0 z-20 border-b border-studio-border bg-studio-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <StudioLogo size="sm" />
            <div>
              <h1 className="font-display text-lg font-bold leading-tight text-studio-primary">
                Studio Dinha Aquino
              </h1>
              <p className="text-[11px] text-studio-muted">Painel Administrativo</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-studio-border bg-white px-3 text-xs font-semibold text-studio-ink hover:bg-studio-card"
            >
              <ExternalLink className="h-3.5 w-3.5 text-studio-rose" />
              <span className="hidden sm:inline">Ver página pública</span>
            </Link>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-studio-border bg-white px-3 text-xs font-semibold text-studio-muted hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 pb-2.5">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                  active
                    ? 'bg-studio-primary text-white shadow-sm'
                    : 'bg-white text-studio-muted hover:text-studio-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-4">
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
          <div className="h-32 animate-pulse rounded-2xl bg-studio-card" />
        )}
      </main>
    </div>
  );
}
