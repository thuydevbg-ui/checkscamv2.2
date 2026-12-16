import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBlockedVCard, computeLiveCategoryTrends } from './appPolishUtils';
import type { BlockedEntry, ScamReportItem } from '../types';

test('computeLiveCategoryTrends returns empty when no reports exist', () => {
  const res = computeLiveCategoryTrends([], Date.now());
  assert.equal(res.hasData, false);
  assert.equal(res.rows.length, 0);
  assert.equal(res.totalToday, 0);
  assert.equal(res.total7Days, 0);
});

test('computeLiveCategoryTrends aggregates real reports into 7-day series accurately', () => {
  const now = new Date('2026-12-15T12:00:00Z').getTime();
  const yesterday = now - 24 * 60 * 60 * 1000;
  const reports: ScamReportItem[] = [
    {
      id: '1',
      phone: '0912345678',
      phoneDocId: '0912345678',
      category: 'police',
      content: 'Fake police call',
      amount: 0,
      area: 'Hà Nội',
      level: 'danger',
      anonymous: true,
      authorId: 'u1',
      authorLabel: 'Ẩn danh',
      visibility: 'public',
      createdAtMs: now,
    },
    {
      id: '2',
      phone: '0912345679',
      phoneDocId: '0912345679',
      category: 'police',
      content: 'Fake police call 2',
      amount: 0,
      area: 'Hà Nội',
      level: 'danger',
      anonymous: true,
      authorId: 'u2',
      authorLabel: 'Ẩn danh',
      visibility: 'public',
      createdAtMs: now,
    },
    {
      id: '3',
      phone: '0587221904',
      phoneDocId: '0587221904',
      category: 'police',
      content: 'Yesterday police call',
      amount: 0,
      area: 'TP.HCM',
      level: 'danger',
      anonymous: true,
      authorId: 'u3',
      authorLabel: 'Ẩn danh',
      visibility: 'public',
      createdAtMs: yesterday,
    },
    {
      id: '4',
      phone: '0246681234',
      phoneDocId: '0246681234',
      category: 'bank',
      content: 'Bank OTP scam',
      amount: 0,
      area: 'Đà Nẵng',
      level: 'danger',
      anonymous: true,
      authorId: 'u4',
      authorLabel: 'Ẩn danh',
      visibility: 'public',
      createdAtMs: now,
    },
  ];

  const res = computeLiveCategoryTrends(reports, now);
  assert.equal(res.hasData, true);
  assert.equal(res.totalToday, 3);
  assert.equal(res.total7Days, 4);
  assert.equal(res.rows[0].key, 'police');
  assert.equal(res.rows[0].today, 2);
  assert.equal(res.rows[0].pct, 100);
  assert.equal(res.rows[1].key, 'bank');
  assert.equal(res.rows[1].today, 1);
  assert.equal(res.rows[1].pct, 100);
});

test('buildBlockedVCard formats valid vCard 3.0 with blocked numbers', () => {
  assert.equal(buildBlockedVCard([]), '');

  const list: BlockedEntry[] = [
    { phone: '0912345678', carrier: 'VinaPhone', atMs: 1000 },
    { phone: '0587221904', carrier: 'Vietnamobile', atMs: 2000 },
  ];
  const vcard = buildBlockedVCard(list);
  assert.ok(vcard.includes('BEGIN:VCARD'));
  assert.ok(vcard.includes('VERSION:3.0'));
  assert.ok(vcard.includes('TEL;TYPE=CELL:0912345678'));
  assert.ok(vcard.includes('TEL;TYPE=CELL:0587221904'));
  assert.ok(vcard.includes('END:VCARD'));
});
