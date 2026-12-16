import test from 'node:test';
import assert from 'node:assert/strict';
import { LAWS, SAFETY_TIPS_22, TERMS_SECTIONS } from '../data/legalAndTipsData';
import {
  computeTipProgress,
  filterLaws,
  filterLegalSections,
  filterSafetyTips,
  formatLawShareText,
  formatTipShareText,
  getPenaltyTierWeight,
  getTipCategoryCounts,
  groupTipsByCategory,
  normalizeVietnamese,
} from './legalAndTipsUtils';

test('normalizeVietnamese strips diacritics and normalizes đ/Đ', () => {
  assert.equal(normalizeVietnamese('Điều 174 – Lừa đảo'), 'dieu 174 – lua dao');
  assert.equal(normalizeVietnamese('  ĐỌC MÃ OTP  '), 'doc ma otp');
});

test('filterSafetyTips filters by category and diacritic-insensitive query while preserving tipNumber', () => {
  const all = filterSafetyTips(SAFETY_TIPS_22, 'all', '');
  assert.equal(all.length, SAFETY_TIPS_22.length);
  assert.equal(all[0].tipNumber, 1);
  assert.equal(all[21].tipNumber, 22);

  const bankOtp = filterSafetyTips(SAFETY_TIPS_22, 'bank', 'otp');
  assert.equal(bankOtp.length, 1);
  assert.equal(bankOtp[0].tip.cat, 'bank');
  assert.ok(bankOtp[0].tipNumber > 1);

  const diacriticFree = filterSafetyTips(SAFETY_TIPS_22, 'all', 'cong an');
  assert.ok(diacriticFree.length >= 1);
});

test('getTipCategoryCounts sums up to total tips', () => {
  const counts = getTipCategoryCounts(SAFETY_TIPS_22);
  assert.equal(counts.all, SAFETY_TIPS_22.length);
  const sum = counts.call + counts.sms + counts.bank + counts.net + counts.shop + counts.fam;
  assert.equal(sum, SAFETY_TIPS_22.length);
});

test('groupTipsByCategory preserves category order and groups all 22 tips', () => {
  const all = filterSafetyTips(SAFETY_TIPS_22, 'all', '');
  const groups = groupTipsByCategory(all, ['call', 'sms', 'bank', 'net', 'shop', 'fam']);
  assert.equal(groups.length, 6);
  assert.equal(groups[0].category, 'call');
  const totalItems = groups.reduce((acc, g) => acc + g.items.length, 0);
  assert.equal(totalItems, SAFETY_TIPS_22.length);
});

test('computeTipProgress deduplicates and ignores out-of-range indices', () => {
  const progress = computeTipProgress([0, 0, 2, -1, 99], 22);
  assert.equal(progress.count, 2);
  assert.equal(progress.total, 22);
  assert.equal(progress.percent, 9);
});

test('filterLaws filters by kind and keyword', () => {
  const hsOnly = filterLaws(LAWS, 'hs', '');
  assert.ok(hsOnly.every((l) => l.kind === 'hs'));
  assert.equal(hsOnly.length, 5);

  const byNumber = filterLaws(LAWS, 'all', '174');
  assert.ok(byNumber.length >= 1);
  assert.equal(byNumber[0].id, '174');

  const byText = filterLaws(LAWS, 'vb', 'du lieu ca nhan');
  assert.equal(byText.length, 1);
  assert.equal(byText[0].id, 'dlcn');
});

test('filterLegalSections matches content and retains original sectionNumber', () => {
  const res = filterLegalSections(TERMS_SECTIONS, 'go so');
  assert.ok(res.length >= 1);
  const unlistSection = res.find((r) => r.section.title === 'Yêu cầu gỡ số');
  assert.ok(unlistSection);
  assert.equal(unlistSection.sectionNumber, 7);
});

test('getPenaltyTierWeight scales evenly from first tier to max tier', () => {
  assert.equal(getPenaltyTierWeight(0, 4), 25);
  assert.equal(getPenaltyTierWeight(1, 4), 50);
  assert.equal(getPenaltyTierWeight(3, 4), 100);
  assert.equal(getPenaltyTierWeight(0, 1), 100);
});

test('formatTipShareText and formatLawShareText include key details', () => {
  const tipMsg = formatTipShareText(SAFETY_TIPS_22[0], 'Cuộc gọi');
  assert.ok(tipMsg.includes(SAFETY_TIPS_22[0].title));
  assert.ok(tipMsg.includes('3 KHÔNG'));

  const lawMsg = formatLawShareText(LAWS[0]);
  assert.ok(lawMsg.includes('Điều 174'));
  assert.ok(lawMsg.includes(LAWS[0].max));
});
