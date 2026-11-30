import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { cleanDigits } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { StudioSettings } from '../../types/studio';
import { Button } from '../ui/Button';

interface SettingsTabProps {
  settings: StudioSettings;
  onSettingsUpdated: (next: StudioSettings) => void;
}

const fieldClass =
  'min-h-12 w-full rounded-xl border border-studio-border bg-studio-card px-3.5 text-sm text-studio-ink transition-[background-color,border-color] duration-150 focus-visible:border-studio-primary focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-primary/20';

export function SettingsTab({ settings, onSettingsUpdated }: SettingsTabProps) {
  const [form, setForm] = useState({
    studio_name: settings.studio_name,
    professional_name: settings.professional_name,
    subtitle: settings.subtitle,
    address: settings.address,
    whatsapp_number: settings.whatsapp_number,
    pix_key: settings.pix_key,
    pix_recipient_name: settings.pix_recipient_name,
    pix_city: settings.pix_city,
    cancellation_hours: settings.cancellation_hours,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const { data, error } = await supabase
      .from('studio_settings')
      .update({
        studio_name: form.studio_name.trim(),
        professional_name: form.professional_name.trim(),
        subtitle: form.subtitle.trim(),
        address: form.address.trim(),
        whatsapp_number: cleanDigits(form.whatsapp_number),
        pix_key: form.pix_key.trim(),
        pix_recipient_name: form.pix_recipient_name.trim(),
        pix_city: form.pix_city.trim().toUpperCase(),
        cancellation_hours: Number(form.cancellation_hours) || 48,
      })
      .eq('id', 1)
      .select()
      .single();

    setSaving(false);

    if (error || !data) {
      setFeedback({ type: 'err', text: error?.message || 'Erro ao salvar configurações.' });
      return;
    }

    onSettingsUpdated(data as StudioSettings);
    setFeedback({ type: 'ok', text: 'Configurações salvas.' });
    setTimeout(() => setFeedback(null), 3000);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-studio-border bg-white p-4"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold leading-tight text-studio-primary">
          Pix e dados do studio
        </h2>
        <p className="mt-1 text-xs text-studio-muted">
          Essas informações aparecem no cabeçalho, no Pix Copia e Cola e no WhatsApp.
        </p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="set-pix-key" className="mb-1.5 block text-xs font-medium text-studio-ink">
            Chave Pix (CPF, CNPJ, telefone, e-mail ou aleatória)
          </label>
          <input
            id="set-pix-key"
            type="text"
            spellCheck={false}
            value={form.pix_key}
            onChange={(e) => setForm((f) => ({ ...f, pix_key: e.target.value }))}
            placeholder="Ex.: +5561999999999 ou email@dominio.com…"
            className={fieldClass}
          />
        </div>

        <div>
          <label
            htmlFor="set-pix-recipient"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            Nome do recebedor (Pix)
          </label>
          <input
            id="set-pix-recipient"
            type="text"
            maxLength={25}
            value={form.pix_recipient_name}
            onChange={(e) => setForm((f) => ({ ...f, pix_recipient_name: e.target.value }))}
            className={fieldClass}
          />
        </div>

        <div>
          <label
            htmlFor="set-pix-city"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            Cidade do recebedor (Pix)
          </label>
          <input
            id="set-pix-city"
            type="text"
            maxLength={15}
            value={form.pix_city}
            onChange={(e) => setForm((f) => ({ ...f, pix_city: e.target.value }))}
            className={fieldClass}
          />
        </div>

        <div>
          <label
            htmlFor="set-whatsapp"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            WhatsApp do Studio (DDI 55 + DDD)
          </label>
          <input
            id="set-whatsapp"
            type="tel"
            inputMode="tel"
            value={form.whatsapp_number}
            onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))}
            placeholder="5561999999999…"
            className={`${fieldClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="set-cancel-hours"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            Cancelamento sem estorno (horas)
          </label>
          <input
            id="set-cancel-hours"
            type="number"
            inputMode="numeric"
            min={0}
            value={form.cancellation_hours}
            onChange={(e) =>
              setForm((f) => ({ ...f, cancellation_hours: Number(e.target.value) }))
            }
            className={`${fieldClass} tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="set-studio-name"
            className="mb-1.5 block text-xs font-medium text-studio-ink"
          >
            Nome do Studio
          </label>
          <input
            id="set-studio-name"
            type="text"
            value={form.studio_name}
            onChange={(e) => setForm((f) => ({ ...f, studio_name: e.target.value }))}
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="set-address" className="mb-1.5 block text-xs font-medium text-studio-ink">
            Endereço
          </label>
          <input
            id="set-address"
            type="text"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className={fieldClass}
          />
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-[#CBE3D4] bg-[#EEF6F1] text-[#1F6A43]'
              : 'border-[#F0CCD4] bg-[#FDF0F2] text-[#9A2E44]'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          <Save aria-hidden="true" className="h-4 w-4" />
          {saving ? 'Salvando…' : 'Salvar alterações'}
        </Button>
      </div>
    </form>
  );
}
