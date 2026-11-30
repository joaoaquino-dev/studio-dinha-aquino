import { QrCode, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { cleanDigits } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { StudioSettings } from '../../types/studio';
import { Button } from '../ui/Button';

interface SettingsTabProps {
  settings: StudioSettings;
  onSettingsUpdated: (next: StudioSettings) => void;
}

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
    setFeedback({ type: 'ok', text: 'Configurações salvas com sucesso!' });
    setTimeout(() => setFeedback(null), 3000);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-studio-border bg-white p-4"
    >
      <div className="flex items-center gap-2">
        <QrCode className="h-4 w-4 text-studio-primary" />
        <h2 className="text-sm font-bold text-studio-ink">Chave Pix e dados do Studio</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-studio-ink">
            Chave Pix (CPF, CNPJ, telefone, e-mail ou aleatória)
          </label>
          <input
            type="text"
            value={form.pix_key}
            onChange={(e) => setForm((f) => ({ ...f, pix_key: e.target.value }))}
            placeholder="Ex.: +5561999999999 ou email@dominio.com"
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">
            Nome do recebedor (Pix)
          </label>
          <input
            type="text"
            maxLength={25}
            value={form.pix_recipient_name}
            onChange={(e) => setForm((f) => ({ ...f, pix_recipient_name: e.target.value }))}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">
            Cidade do recebedor (Pix)
          </label>
          <input
            type="text"
            maxLength={15}
            value={form.pix_city}
            onChange={(e) => setForm((f) => ({ ...f, pix_city: e.target.value }))}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">
            WhatsApp do Studio (com DDI 55 + DDD)
          </label>
          <input
            type="tel"
            value={form.whatsapp_number}
            onChange={(e) => setForm((f) => ({ ...f, whatsapp_number: e.target.value }))}
            placeholder="5561999999999"
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">
            Prazo cancelamento sem estorno (horas)
          </label>
          <input
            type="number"
            min={0}
            value={form.cancellation_hours}
            onChange={(e) =>
              setForm((f) => ({ ...f, cancellation_hours: Number(e.target.value) }))
            }
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">Nome do Studio</label>
          <input
            type="text"
            value={form.studio_name}
            onChange={(e) => setForm((f) => ({ ...f, studio_name: e.target.value }))}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-studio-ink">Endereço</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="min-h-11 w-full rounded-xl border border-studio-border bg-studio-card px-3 text-sm outline-none focus:border-studio-primary focus:bg-white"
          />
        </div>
      </div>

      {feedback && (
        <p
          className={`rounded-xl px-3 py-2 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" /> Salvar alterações
        </Button>
      </div>
    </form>
  );
}
