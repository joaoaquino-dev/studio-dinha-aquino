import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { formatBRL, formatDuration } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { Service } from '../../types/studio';
import { Button } from '../ui/Button';

interface ServiceFormState {
  id?: string;
  name: string;
  category: string;
  description: string;
  duration_minutes: number;
  price_reais: string;
  deposit_percent: number;
  active: boolean;
  sort_order: number;
}

const emptyForm: ServiceFormState = {
  name: '',
  category: 'Sobrancelhas',
  description: '',
  duration_minutes: 60,
  price_reais: '80,00',
  deposit_percent: 30,
  active: true,
  sort_order: 0,
};

function parseReaisToCents(raw: string): number {
  const normalized = raw.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export function ServicesTab() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ServiceFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('services')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (!err && data) {
      setServices(data as Service[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  function openNew() {
    setForm({ ...emptyForm, sort_order: services.length + 1 });
    setError(null);
    setShowForm(true);
  }

  function openEdit(service: Service) {
    setForm({
      id: service.id,
      name: service.name,
      category: service.category,
      description: service.description,
      duration_minutes: service.duration_minutes,
      price_reais: (service.price_cents / 100).toFixed(2).replace('.', ','),
      deposit_percent: service.deposit_percent,
      active: service.active,
      sort_order: service.sort_order,
    });
    setError(null);
    setShowForm(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || 'Procedimentos',
      description: form.description.trim(),
      duration_minutes: Number(form.duration_minutes),
      price_cents: parseReaisToCents(form.price_reais),
      deposit_percent: Math.min(100, Math.max(0, Number(form.deposit_percent))),
      active: form.active,
      sort_order: Number(form.sort_order) || 0,
    };

    if (!payload.name || payload.duration_minutes <= 0) {
      setError('Preencha o nome e uma duração válida.');
      return;
    }

    setSaving(true);
    const result = form.id
      ? await supabase.from('services').update(payload).eq('id', form.id)
      : await supabase.from('services').insert(payload);
    setSaving(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setShowForm(false);
    loadServices();
  }

  async function toggleActive(service: Service) {
    const { error: err } = await supabase
      .from('services')
      .update({ active: !service.active })
      .eq('id', service.id);

    if (!err) {
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, active: !s.active } : s)),
      );
    }
  }

  async function handleDelete(service: Service) {
    if (!window.confirm(`Excluir o serviço "${service.name}"?`)) return;
    const { error: err } = await supabase.from('services').delete().eq('id', service.id);
    if (!err) {
      setServices((prev) => prev.filter((s) => s.id !== service.id));
    }
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between rounded-2xl border border-studio-border bg-white p-3.5">
        <div>
          <h2 className="text-sm font-bold text-studio-ink">Catálogo de serviços</h2>
          <p className="text-xs text-studio-muted">
            Defina preço, duração e percentual de sinal por serviço.
          </p>
        </div>
        <Button type="button" onClick={openNew} className="min-h-10 px-3 text-xs">
          <Plus className="h-4 w-4" /> Novo serviço
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-2xl border border-studio-primary/30 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-studio-primary">
              {form.id ? 'Editar serviço' : 'Novo serviço'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-studio-muted hover:bg-studio-card"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-studio-ink">Nome *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-studio-ink">Categoria</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-studio-ink">
                Preço (R$) *
              </label>
              <input
                type="text"
                required
                value={form.price_reais}
                onChange={(e) => setForm((f) => ({ ...f, price_reais: e.target.value }))}
                placeholder="80,00"
                className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-studio-ink">
                  Duração (min) *
                </label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  required
                  value={form.duration_minutes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))
                  }
                  className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-studio-ink">
                  Sinal (%) *
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={form.deposit_percent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, deposit_percent: Number(e.target.value) }))
                  }
                  className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-studio-ink">Descrição</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Breve descrição exibida para a cliente"
              className="min-h-10 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-studio-ink">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 accent-studio-primary"
            />
            Serviço ativo (visível no agendamento online)
          </label>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Salvar serviço
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-studio-card" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {services.map((service) => (
            <div
              key={service.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 ${
                service.active ? 'border-studio-border' : 'border-studio-border/60 opacity-65'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-studio-ink">{service.name}</span>
                  <span className="rounded-full bg-studio-card px-2 py-0.5 text-[11px] font-medium text-studio-mauve">
                    {service.category}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-studio-muted">
                  {formatDuration(service.duration_minutes)} •{' '}
                  <strong className="text-studio-primary">{formatBRL(service.price_cents)}</strong> •
                  Sinal {service.deposit_percent}%
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleActive(service)}
                  className={`min-h-9 rounded-lg border px-2.5 text-xs font-semibold ${
                    service.active
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-studio-border bg-studio-card text-studio-muted'
                  }`}
                >
                  {service.active ? 'Ativo' : 'Inativo'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(service)}
                  aria-label="Editar serviço"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-studio-border bg-studio-card text-studio-ink hover:bg-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(service)}
                  aria-label="Excluir serviço"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
