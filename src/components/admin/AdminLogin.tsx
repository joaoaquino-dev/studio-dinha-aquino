import { ArrowLeft, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { StudioLogo } from '../ui/StudioLogo';

export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (authError) {
      setError('E-mail ou senha inválidos. Confira os dados e tente novamente.');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <div className="overflow-hidden rounded-3xl border border-studio-border bg-white shadow-[0_16px_40px_rgba(46,13,30,0.08)]">
        <div className="editorial-wine-surface flex flex-col items-center px-6 py-7 text-center text-white">
          <StudioLogo size="md" tone="dark" />
          <p className="mt-3.5 text-[10px] font-semibold tracking-[0.22em] text-studio-rose-soft uppercase">
            Acesso restrito
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-white">
            Painel do Studio
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-6">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium text-studio-ink">
              E-mail
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              spellCheck={false}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dinha@studio.com.br…"
              className="min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink transition-[background-color,border-color] duration-150 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-medium text-studio-ink"
            >
              Senha
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink transition-[background-color,border-color] duration-150 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20"
            />
          </div>

          {error && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] px-3.5 py-2.5 text-xs font-medium text-[#9A2E44]"
            >
              {error}
            </p>
          )}

          <Button type="submit" fullWidth loading={loading} className="min-h-12">
            <Lock aria-hidden="true" className="h-4 w-4" />
            {loading ? 'Entrando…' : 'Entrar no painel'}
          </Button>
        </form>
      </div>

      <Link
        to="/"
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-studio-muted transition-[color] duration-150 hover:text-studio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> Voltar para o agendamento
      </Link>
    </main>
  );
}
