export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';
export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface WifiQrInput {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}

export interface ContactQrInput {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  organization: string;
}

export interface UpiQrInput {
  upiId: string;
  payeeName: string;
  amount: string;
  note: string;
}

const UPI_ID_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

export function escapeWifiValue(value: string): string {
  return value.replace(/[\\;,":]/g, (ch) => `\\${ch}`);
}

export function buildWifiQrPayload(input: WifiQrInput): string {
  const ssid = input.ssid.trim();
  if (!ssid) {
    throw new Error('Enter a Wi-Fi network name (SSID).');
  }
  const hiddenFlag = input.hidden ? 'true' : 'false';
  if (input.security === 'nopass') {
    return `WIFI:T:nopass;S:${escapeWifiValue(ssid)};H:${hiddenFlag};;`;
  }
  return `WIFI:T:${input.security};S:${escapeWifiValue(ssid)};P:${escapeWifiValue(
    input.password
  )};H:${hiddenFlag};;`;
}

export function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');
}

export function buildContactQrPayload(input: ContactQrInput): string {
  const first = input.firstName.trim();
  const last = input.lastName.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const org = input.organization.trim();

  if (!first && !last && !phone && !email && !org) {
    throw new Error('Enter at least a name, phone number, email, or organisation.');
  }

  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  if (first || last) {
    lines.push(`N:${escapeVCardValue(last)};${escapeVCardValue(first)};;;`);
    const fullName = [first, last].filter(Boolean).join(' ');
    lines.push(`FN:${escapeVCardValue(fullName)}`);
  }
  if (phone) {
    lines.push(`TEL;TYPE=CELL:${escapeVCardValue(phone)}`);
  }
  if (email) {
    lines.push(`EMAIL:${escapeVCardValue(email)}`);
  }
  if (org) {
    lines.push(`ORG:${escapeVCardValue(org)}`);
  }
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function buildUpiQrPayload(input: UpiQrInput): string {
  const upiId = input.upiId.trim();
  const payeeName = input.payeeName.trim();
  const amountRaw = input.amount.trim();
  const note = input.note.trim();

  if (!UPI_ID_RE.test(upiId)) {
    throw new Error('Enter a valid UPI ID (for example name@bank).');
  }
  if (!payeeName) {
    throw new Error('Enter a payee name.');
  }

  const parts: string[] = [
    `pa=${encodeURIComponent(upiId)}`,
    `pn=${encodeURIComponent(payeeName)}`,
  ];

  if (amountRaw !== '') {
    const parsedAmount = Number(amountRaw);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error('Amount must be greater than 0.');
    }
    parts.push(`am=${encodeURIComponent(parsedAmount.toFixed(2))}`);
  }

  parts.push('cu=INR');

  if (note !== '') {
    parts.push(`tn=${encodeURIComponent(note)}`);
  }

  return `upi://pay?${parts.join('&')}`;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  throw new Error(`Invalid hex color: ${hex}`);
}

function channelLuminance(byte: number): number {
  const srgb = byte / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

/**
 * Computes contrast ratio and flags low contrast (<4:1) or inverted luminance
 * where foreground is lighter than background.
 */
export function evaluateQrContrast(
  fgHex: string,
  bgHex: string
): { ratio: number; unreliable: boolean } {
  const lf = relativeLuminance(fgHex);
  const lb = relativeLuminance(bgHex);
  const ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
  return {
    ratio,
    unreliable: ratio < 4 || lf > lb,
  };
}
