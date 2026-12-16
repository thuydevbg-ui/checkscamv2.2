import { SCAM_CATEGORIES, formatPhone, getCarrierLabel } from '../data/phoneIntelligence';
import type { BlockedEntry, ScamCategoryKey, ScamReportItem } from '../types';

export interface LiveCategoryTrendRow {
  key: ScamCategoryKey;
  label: string;
  color: string;
  series: number[];
  today: number;
  pct: number;
  sum7: number;
}

export interface LiveTrendsSummary {
  rows: LiveCategoryTrendRow[];
  totalToday: number;
  total7Days: number;
  hasData: boolean;
}

const DAY_MS = 86_400_000;

export function computeLiveCategoryTrends(
  reports: ScamReportItem[],
  nowMs: number = Date.now()
): LiveTrendsSummary {
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const todayStartMs = startOfToday.getTime();
  const windowStartMs = todayStartMs - 6 * DAY_MS;

  const buckets = new Map<ScamCategoryKey, number[]>();
  const totalsByCategory = new Map<ScamCategoryKey, number>();

  (Object.keys(SCAM_CATEGORIES) as ScamCategoryKey[]).forEach((key) => {
    buckets.set(key, [0, 0, 0, 0, 0, 0, 0]);
    totalsByCategory.set(key, 0);
  });

  reports.forEach((rep) => {
    const cat: ScamCategoryKey = SCAM_CATEGORIES[rep.category] ? rep.category : 'other';
    totalsByCategory.set(cat, (totalsByCategory.get(cat) || 0) + 1);
    if (rep.createdAtMs >= windowStartMs) {
      const dayIndex = Math.min(
        6,
        Math.max(0, Math.floor((rep.createdAtMs - windowStartMs) / DAY_MS))
      );
      const arr = buckets.get(cat)!;
      arr[dayIndex] += 1;
    }
  });

  const rows: LiveCategoryTrendRow[] = (Object.keys(SCAM_CATEGORIES) as ScamCategoryKey[])
    .map((key) => {
      const series = buckets.get(key) || [0, 0, 0, 0, 0, 0, 0];
      const today = series[6];
      const yest = series[5];
      const pct =
        yest === 0
          ? today > 0
            ? 100
            : 0
          : Math.round(((today - yest) / yest) * 100);
      const sum7 = series.reduce((acc, n) => acc + n, 0);
      const meta = SCAM_CATEGORIES[key];
      return {
        key,
        label: meta.label,
        color: meta.color,
        series,
        today,
        pct,
        sum7,
      };
    })
    .filter((row) => (totalsByCategory.get(row.key) || 0) > 0 || row.sum7 > 0)
    .sort((a, b) => {
      if (b.today !== a.today) return b.today - a.today;
      if (b.sum7 !== a.sum7) return b.sum7 - a.sum7;
      return (totalsByCategory.get(b.key) || 0) - (totalsByCategory.get(a.key) || 0);
    });

  const totalToday = rows.reduce((sum, r) => sum + r.today, 0);
  const total7Days = rows.reduce((sum, r) => sum + r.sum7, 0);

  return {
    rows,
    totalToday,
    total7Days,
    hasData: reports.length > 0 && rows.length > 0,
  };
}

export function buildBlockedVCard(blockedList: BlockedEntry[]): string {
  if (blockedList.length === 0) return '';
  const sanitizedNumbers = blockedList
    .map((entry) => entry.phone.trim())
    .filter(Boolean);

  if (sanitizedNumbers.length === 0) return '';

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:CheckSo - Danh sach chan lua dao',
    'N:Danh sach chan;CheckSo;;;',
    'ORG:CheckSo Community Blocklist',
    `NOTE:Danh sach ${sanitizedNumbers.length} so dien thoai da chan tren CheckSo. Luu lien he nay va chon Chan nguoi goi nay trong Danh ba dien thoai.`,
  ];

  sanitizedNumbers.forEach((phone) => {
    lines.push(`TEL;TYPE=CELL:${phone}`);
  });

  // Add individual details in note for quick inspection
  const detailLines = blockedList
    .map((entry) => `${formatPhone(entry.phone)} (${entry.carrier || getCarrierLabel(entry.phone)})`)
    .join(', ');
  lines.push(`TITLE:${detailLines.slice(0, 120)}`);
  lines.push('END:VCARD');

  return lines.join('\r\n');
}

export function downloadBlockedVCard(blockedList: BlockedEntry[]): boolean {
  const vcard = buildBlockedVCard(blockedList);
  if (!vcard) return false;
  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'checkso-chan-so.vcf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
