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

const fieldClass =
  'min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm text-studio-ink transition-[background-color,border-color] duration-150 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20';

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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
    const { error: err } = await supabase.from('services').delete().eq('id', service.id);
    if (!err) {
      setServices((prev) => prev.filter((s) => s.id !== service.id));
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-studio-border bg-white p-4">
        <div>
          <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
            Catálogo de serviços
          </h2>
          <p className="mt-1 text-xs text-studio-muted">
            Defina preço, duração e percentual de sinal por procedimento.
          </p>
        </div>
        <Button type="button" onClick={openNew} className="px-4 text-xs">
          <Plus aria-hidden="true" className="h-4 w-4" /> Novo serviço
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-3.5 rounded-2xl border border-studio-primary/35 bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-studio-primary">
              {form.id ? 'Editar serviço' : 'Novo serviço'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Fechar formulário"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-studio-muted transition-[background-color,color] duration-150 hover:bg-studio-card hover:text-studio-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="svc-name" className="mb-1.5 block text-xs font-medium text-studio-ink">
                Nome *
              </label>
              <input
                id="svc-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="svc-category"
                className="mb-1.5 block text-xs font-medium text-studio-ink"
              >
                Categoria
              </label>
              <input
                id="svc-category"
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="svc-price"
                className="mb-1.5 block text-xs font-medium text-studio-ink"
              >
                Preço (R$) *
              </label>
              <input
                id="svc-price"
                type="text"
                inputMode="decimal"
                required
                value={form.price_reais}
                onChange={(e) => setForm((f) => ({ ...f, price_reais: e.target.value }))}
                placeholder="80,00…"
                className={`${fieldClass} tabular-nums`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="svc-duration"
                  className="mb-1.5 block text-xs font-medium text-studio-ink"
                >
                  Duração (min) *
                </label>
                <input
                  id="svc-duration"
                  type="number"
                  inputMode="numeric"
                  min={10}
                  step={5}
                  required
                  value={form.duration_minutes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))
                  }
                  className={`${fieldClass} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="svc-deposit"
                  className="mb-1.5 block text-xs font-medium text-studio-ink"
                >
                  Sinal (%) *
                </label>
                <input
                  id="svc-deposit"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  required
                  value={form.deposit_percent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, deposit_percent: Number(e.target.value) }))
                  }
                  className={`${fieldClass} tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="svc-desc" className="mb-1.5 block text-xs font-medium text-studio-ink">
              Descrição
            </label>
            <input
              id="svc-desc"
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Breve descrição exibida para a cliente…"
              className={fieldClass}
            />
          </div>

          <label
            htmlFor="svc-active"
            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium text-studio-ink"
          >
            <input
              id="svc-active"
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-5 w-5 rounded accent-studio-primary"
            />
            Serviço ativo (visível no agendamento online)
          </label>

          {error && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] px-3.5 py-2.5 text-xs text-[#9A2E44]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {saving ? 'Salvando…' : 'Salvar serviço'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-2.5" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-studio-border/60 bg-white"
            />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-studio-border bg-white p-8 text-center">
          <p className="font-display text-xl font-semibold text-studio-primary">
            Nenhum serviço cadastrado
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Toque em &ldquo;Novo serviço&rdquo; para começar a montar seu catálogo.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {services.map((service) => {
            const isConfirmingDelete = confirmDeleteId === service.id;
            return (
              <div
                key={service.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4 ${
                  service.active ? 'border-studio-border' : 'border-studio-border/60 opacity-65'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[15px] font-semibold text-studio-ink">
                      {service.name}
                    </span>
                    <span className="text-[11px] font-medium tracking-wide text-studio-mauve-deep uppercase">
                      {service.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-studio-muted tabular-nums">
                    <span>{formatDuration(service.duration_minutes)}</span>
                    <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                      ·
                    </span>
                    <strong className="font-semibold text-studio-primary">
                      {formatBRL(service.price_cents)}
                    </strong>
                    <span aria-hidden="true" className="mx-1.5 text-studio-rose">
                      ·
                    </span>
                    <span>Sinal {service.deposit_percent}%</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {isConfirmingDelete ? (
                    <>
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => handleDelete(service)}
                        className="px-3 text-xs"
                      >
                        Excluir
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 text-xs"
                      >
                        Voltar
                      </Button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleActive(service)}
                        className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35 ${
                          service.active
                            ? 'border-[#CBE3D4] bg-[#EEF6F1] text-[#1F6A43]'
                            : 'border-studio-border bg-studio-card text-studio-muted'
                        }`}
                      >
                        {service.active ? 'Ativo' : 'Inativo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(service)}
                        aria-label={`Editar ${service.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-studio-border bg-studio-card text-studio-ink transition-[border-color,background-color] duration-150 hover:border-studio-rose/70 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
                      >
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(service.id)}
                        aria-label={`Excluir ${service.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F0CCD4] bg-[#FDF0F2] text-[#9A2E44] transition-[background-color] duration-150 hover:bg-[#F9E0E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/35"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
