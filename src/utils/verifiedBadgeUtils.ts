import { isValidPhone, normalizePhone } from '../data/phoneIntelligence';
import type { VerifiedAccountConfig, VerifiedPhoneConfig } from '../types';

export const MAX_VERIFIED_ENTRIES = 50;

export function normalizeVerifiedEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function isValidEmailAddress(raw: string): boolean {
  const email = normalizeVerifiedEmail(raw);
  if (email.length < 5 || email.length > 120) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export async function sha256Hex(raw: string): Promise<string> {
  const normalized = normalizeVerifiedEmail(raw);
  const bytes = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildVerifiedAccountHashes(
  accounts: VerifiedAccountConfig[]
): Promise<string[]> {
  const seen = new Set<string>();
  const hashes: string[] = [];
  for (const acc of accounts) {
    const email = normalizeVerifiedEmail(acc.email);
    if (!isValidEmailAddress(email)) continue;
    const h = await sha256Hex(email);
    if (!seen.has(h)) {
      seen.add(h);
      hashes.push(h);
      if (hashes.length >= MAX_VERIFIED_ENTRIES) break;
    }
  }
  return hashes;
}

export function findVerifiedPhone(
  rawPhone: string,
  verifiedPhones: VerifiedPhoneConfig[]
): VerifiedPhoneConfig | undefined {
  const norm = normalizePhone(rawPhone);
  if (!norm || !Array.isArray(verifiedPhones) || verifiedPhones.length === 0) return undefined;
  return verifiedPhones.find((entry) => normalizePhone(entry.phone) === norm);
}

export function isVerifiedPhoneInputValid(phone: string): boolean {
  return isValidPhone(phone) || /^\d{3,6}$/.test(phone);
}

export function upsertVerifiedPhone(
  list: VerifiedPhoneConfig[],
  rawPhone: string,
  rawLabel: string
):
  | { ok: true; next: VerifiedPhoneConfig[]; entry: VerifiedPhoneConfig; updated: boolean }
  | { ok: false; error: string } {
  const phone = normalizePhone(rawPhone);
  if (!phone || !isVerifiedPhoneInputValid(phone)) {
    return {
      ok: false,
      error: 'Số điện thoại không hợp lệ (VD: 0912345678, 19001234, +84...).',
    };
  }
  const label = rawLabel.trim().slice(0, 100);
  if (label.length < 2) {
    return {
      ok: false,
      error: 'Vui lòng nhập tên đơn vị / tổ chức sở hữu số (tối thiểu 2 ký tự).',
    };
  }
  const entry: VerifiedPhoneConfig = { phone, label };
  const existingIdx = list.findIndex((item) => normalizePhone(item.phone) === phone);
  if (existingIdx >= 0) {
    const next = list.map((item, idx) => (idx === existingIdx ? entry : item));
    return { ok: true, next, entry, updated: true };
  }
  if (list.length >= MAX_VERIFIED_ENTRIES) {
    return {
      ok: false,
      error: `Tối đa ${MAX_VERIFIED_ENTRIES} số điện thoại được cấp tích xanh.`,
    };
  }
  return { ok: true, next: [entry, ...list], entry, updated: false };
}

export function upsertVerifiedAccount(
  list: VerifiedAccountConfig[],
  rawEmail: string,
  rawNote: string
):
  | { ok: true; next: VerifiedAccountConfig[]; entry: VerifiedAccountConfig; updated: boolean }
  | { ok: false; error: string } {
  const email = normalizeVerifiedEmail(rawEmail);
  if (!isValidEmailAddress(email)) {
    return {
      ok: false,
      error: 'Email Google không hợp lệ (VD: ten@gmail.com).',
    };
  }
  const note = (rawNote.trim() || 'Thành viên đóng góp xác thực').slice(0, 100);
  const entry: VerifiedAccountConfig = { email, note };
  const existingIdx = list.findIndex((item) => normalizeVerifiedEmail(item.email) === email);
  if (existingIdx >= 0) {
    const next = list.map((item, idx) => (idx === existingIdx ? entry : item));
    return { ok: true, next, entry, updated: true };
  }
  if (list.length >= MAX_VERIFIED_ENTRIES) {
    return {
      ok: false,
      error: `Tối đa ${MAX_VERIFIED_ENTRIES} tài khoản được cấp tích xanh.`,
    };
  }
  return { ok: true, next: [entry, ...list], entry, updated: false };
}
