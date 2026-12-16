import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCarrierCheckSummary,
  buildLookupCheckSummary,
} from './scannerCheckUtils';
import type { PhoneRecord } from '../types';

function makeRecord(overrides: Partial<PhoneRecord> = {}): PhoneRecord {
  return {
    id: '0912345678',
    phone: '0912345678',
    score: 0,
    reports: 0,
    views: 0,
    safeVotes: 0,
    scamVotes: 0,
    cat: {},
    firstAt: '2026-12-01',
    lastAt: '2026-12-15',
    status: 'active',
    flags: [],
    ...overrides,
  };
}

test('buildCarrierCheckSummary identifies government emergency numbers as safe official', () => {
  const res = buildCarrierCheckSummary('113');
  assert.equal(res.isGov, true);
  assert.equal(res.tone, 'safe');
  assert.match(res.detailLabel, /Chính thức/);
});

test('buildCarrierCheckSummary identifies Vietnamese mobile carriers and flags spoof prefixes', () => {
  const viettel = buildCarrierCheckSummary('0332555554');
  assert.equal(viettel.isGov, false);
  assert.equal(viettel.carrierLabel, 'Viettel');
  assert.equal(viettel.tone, 'safe');

  const spoof = buildCarrierCheckSummary('+840241234567');
  assert.equal(spoof.tone, 'danger');
});

test('buildLookupCheckSummary formats danger, warn, safe gov, and clean states accurately', () => {
  const gov = buildLookupCheckSummary('113', makeRecord({ phone: '113' }), 65, 35);
  assert.equal(gov.riskTone, 'safe');
  assert.match(gov.communityText, /nhà nước/i);

  const clean = buildLookupCheckSummary('0912345678', makeRecord(), 65, 35);
  assert.equal(clean.communityTone, 'muted');
  assert.equal(clean.riskTone, 'muted');

  const danger = buildLookupCheckSummary(
    '0912345678',
    makeRecord({ reports: 14, score: 88 }),
    65,
    35
  );
  assert.equal(danger.communityTone, 'warn');
  assert.match(danger.communityText, /14 báo cáo/);
  assert.equal(danger.riskTone, 'danger');
  assert.match(danger.riskText, /88\/100/);

  const warn = buildLookupCheckSummary(
    '0912345678',
    makeRecord({ reports: 2, score: 45 }),
    65,
    35
  );
  assert.equal(warn.riskTone, 'warn');
  assert.match(warn.riskText, /45\/100/);
});
