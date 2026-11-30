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
      setError('E-mail ou senha inválidos.');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-studio-border bg-white p-5 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <StudioLogo size="md" />
          <h1 className="mt-3 font-display text-2xl font-bold text-studio-primary">
            Painel Administrativo
          </h1>
          <p className="mt-0.5 text-xs text-studio-muted">
            Acesso restrito — Studio Dinha Aquino
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-medium text-studio-ink">
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dinha@studio.com.br"
              className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink outline-none focus:border-studio-primary focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-medium text-studio-ink">
              Senha
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink outline-none focus:border-studio-primary focus:bg-white"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" fullWidth loading={loading}>
            <Lock className="h-4 w-4" /> Entrar no painel
          </Button>
        </form>
      </div>

      <Link
        to="/"
        className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-studio-muted hover:text-studio-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Voltar para o agendamento
      </Link>
    </main>
  );
}
