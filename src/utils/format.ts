import { KES_PER_USD } from '../data/initialData';

export function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatUsdPrecise(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatKes(usdAmount: number): string {
  const kes = Math.round(usdAmount * KES_PER_USD);
  return `KES ${new Intl.NumberFormat('en-KE').format(kes)}`;
}

export function normalizeKenyaPhone(raw: string): { valid: boolean; normalized: string } {
  const digits = raw.replace(/\D/g, '');
  if (/^254[17]\d{8}$/.test(digits)) {
    return {
      valid: true,
      normalized: `+${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`,
    };
  }
  if (/^0[17]\d{8}$/.test(digits)) {
    const withPrefix = `254${digits.slice(1)}`;
    return {
      valid: true,
      normalized: `+${withPrefix.slice(0, 3)} ${withPrefix.slice(3, 6)} ${withPrefix.slice(6, 9)} ${withPrefix.slice(9)}`,
    };
  }
  if (/^[17]\d{8}$/.test(digits)) {
    const withPrefix = `254${digits}`;
    return {
      valid: true,
      normalized: `+${withPrefix.slice(0, 3)} ${withPrefix.slice(3, 6)} ${withPrefix.slice(6, 9)} ${withPrefix.slice(9)}`,
    };
  }
  return { valid: false, normalized: raw };
}

export function generateMpesaReceipt(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SK';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateTxHash(): string {
  const hex = '0123456789abcdef';
  let head = '0x';
  let tail = '';
  for (let i = 0; i < 4; i++) {
    head += hex[Math.floor(Math.random() * hex.length)];
    tail += hex[Math.floor(Math.random() * hex.length)];
  }
  return `${head}...${tail}`;
}

export function formatTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
