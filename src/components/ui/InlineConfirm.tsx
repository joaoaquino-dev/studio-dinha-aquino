import { Button } from './Button';

interface InlineConfirmProps {
  confirmLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function InlineConfirm({
  confirmLabel,
  loading = false,
  onConfirm,
  onCancel,
}: InlineConfirmProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="danger"
        loading={loading}
        onClick={onConfirm}
        className="px-3 text-xs"
      >
        {confirmLabel}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={onCancel}
        className="px-2.5 text-xs"
      >
        Voltar
      </Button>
    </div>
  );
}
