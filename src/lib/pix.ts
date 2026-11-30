/**
 * Gera código Pix Copia e Cola no padrão EMV QRCPS-MPM (Banco Central do Brasil).
 */

function stripAccents(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .@-]/g, '')
    .trim();
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function normalizePixKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // E-mail ou chave aleatória (UUID)
  if (trimmed.includes('@') || /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, '');

  // Telefone já com +55 ou DDI
  if (trimmed.startsWith('+')) {
    return digits ? `+${digits}` : '';
  }

  // Telefone formatado com parênteses, ex.: (61) 99999-9999
  if (trimmed.includes('(') && (digits.length === 10 || digits.length === 11)) {
    return `+55${digits}`;
  }

  // CPF (11 dígitos) ou CNPJ (14 dígitos) com pontuação
  if (/^[\d.\-/]+$/.test(trimmed) && (digits.length === 11 || digits.length === 14)) {
    return digits;
  }

  return trimmed;
}

export function buildPixPayload(params: {
  pixKey: string;
  recipientName: string;
  city: string;
  amountCents?: number;
  txid?: string;
}): string {
  const key = normalizePixKey(params.pixKey);
  if (!key) return '';

  const name = stripAccents(params.recipientName || 'Studio Dinha Aquino').slice(0, 25) || 'Studio Dinha Aquino';
  const city = stripAccents(params.city || 'BRASILIA').toUpperCase().slice(0, 15) || 'BRASILIA';
  const txid =
    (params.txid || '***')
      .replace(/[^a-zA-Z0-9*]/g, '')
      .slice(0, 25) || '***';

  const merchantAccountInfo = tlv('00', 'br.gov.bcb.pix') + tlv('01', key);
  const amountField =
    params.amountCents && params.amountCents > 0
      ? tlv('54', (params.amountCents / 100).toFixed(2))
      : '';

  const body =
    tlv('00', '01') +
    tlv('26', merchantAccountInfo) +
    tlv('52', '0000') +
    tlv('53', '986') +
    amountField +
    tlv('58', 'BR') +
    tlv('59', name) +
    tlv('60', city) +
    tlv('62', tlv('05', txid)) +
    '6304';

  return body + crc16Ccitt(body);
}
