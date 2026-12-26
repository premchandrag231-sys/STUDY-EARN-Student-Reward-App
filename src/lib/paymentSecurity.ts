import { hashPassword } from './crypto';

export const MIN_WITHDRAWAL_INR = 100;
export const MAX_SINGLE_WITHDRAWAL_INR = 10000;
export const WITHDRAWAL_FEE_INR = 0;

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_REGEX = /^\d{9,18}$/;

export function validateUpiId(upi: string): boolean {
  return UPI_REGEX.test(upi.trim());
}

export function validateIfscCode(ifsc: string): boolean {
  return IFSC_REGEX.test(ifsc.trim().toUpperCase());
}

export function validateBankAccount(accountNumber: string): boolean {
  return ACCOUNT_REGEX.test(accountNumber.replace(/\s+/g, ''));
}

export function maskUpiId(upi: string): string {
  const clean = upi.trim();
  const [user, handle] = clean.split('@');
  if (!user || !handle) return '****@***';
  const visible = user.length <= 2 ? user.slice(0, 1) : user.slice(0, 2);
  return `${visible}${'*'.repeat(Math.min(5, Math.max(2, user.length - 2)))}@${handle}`;
}

export function maskBankAccount(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `•••• •••• ${digits.slice(-4)}`;
}

export function maskEmail(email?: string): string {
  if (!email) return '';
  const [user, domain] = email.split('@');
  if (!user || !domain) return '***';
  return `${user.slice(0, Math.min(2, user.length))}***@${domain}`;
}

export async function hashPaymentDestination(raw: string): Promise<string> {
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, '');
  return hashPassword(normalized, 's2e_payout_salt_v1');
}

export function generateVerificationCode(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function generateUtrReference(): string {
  const stamp = Date.now().toString().slice(-8);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `S2E${stamp}${rand}`;
}
