import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVerifiedAccountHashes,
  findVerifiedPhone,
  isValidEmailAddress,
  normalizeVerifiedEmail,
  sha256Hex,
  upsertVerifiedAccount,
  upsertVerifiedPhone,
} from './verifiedBadgeUtils.ts';

test('normalizeVerifiedEmail and isValidEmailAddress handle spacing, case, and invalid formats', () => {
  assert.equal(normalizeVerifiedEmail('  DinhVanThuyBG90@Gmail.COM '), 'dinhvanthuybg90@gmail.com');
  assert.equal(isValidEmailAddress('dinhvanthuybg90@gmail.com'), true);
  assert.equal(isValidEmailAddress('invalid-email'), false);
  assert.equal(isValidEmailAddress('a@b'), false);
});

test('sha256Hex and buildVerifiedAccountHashes produce 64-char lowercase hashes and deduplicate', async () => {
  const h1 = await sha256Hex('  DinhVanThuyBG90@Gmail.com ');
  const h2 = await sha256Hex('dinhvanthuybg90@gmail.com');
  assert.equal(h1.length, 64);
  assert.match(h1, /^[0-9a-f]{64}$/);
  assert.equal(h1, h2);

  const hashes = await buildVerifiedAccountHashes([
    { email: 'DinhVanThuyBG90@gmail.com', note: 'Admin 2' },
    { email: 'dinhvanthuybg90@gmail.com', note: 'Duplicate' },
    { email: 'bad-email', note: 'Invalid' },
    { email: 'trusted@checkso.vn', note: 'Cộng tác viên' },
  ]);
  assert.equal(hashes.length, 2);
  assert.equal(hashes[0], h1);
});

test('upsertVerifiedPhone validates, normalizes +84/spaces, and updates existing label', () => {
  const r1 = upsertVerifiedPhone([], '+84 912 345 678', 'Ngân hàng ABC');
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  assert.equal(r1.entry.phone, '0912345678');
  assert.equal(r1.updated, false);

  const match = findVerifiedPhone('0912 345 678', r1.next);
  assert.deepEqual(match, { phone: '0912345678', label: 'Ngân hàng ABC' });

  const r2 = upsertVerifiedPhone(r1.next, '0912345678', 'Tổng đài CSKH ABC');
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.next.length, 1);
  assert.equal(r2.updated, true);
  assert.equal(r2.next[0].label, 'Tổng đài CSKH ABC');

  const invalid = upsertVerifiedPhone([], '12', 'Too short');
  assert.equal(invalid.ok, false);
});

test('upsertVerifiedAccount normalizes email, applies default note, and deduplicates', () => {
  const r1 = upsertVerifiedAccount([], '  Trusted@Gmail.com ', '');
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  assert.equal(r1.entry.email, 'trusted@gmail.com');
  assert.equal(r1.entry.note, 'Thành viên đóng góp xác thực');

  const r2 = upsertVerifiedAccount(r1.next, 'trusted@gmail.com', 'Chuyên gia kiểm chứng');
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.next.length, 1);
  assert.equal(r2.updated, true);
  assert.equal(r2.next[0].note, 'Chuyên gia kiểm chứng');
});
