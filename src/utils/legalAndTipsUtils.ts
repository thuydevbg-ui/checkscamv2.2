import type {
  LawItem,
  LegalDocSection,
  SafetyTipItem,
  TipCategoryKey,
} from '../data/legalAndTipsData';

export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export interface NumberedSafetyTip {
  tip: SafetyTipItem;
  index: number;
  tipNumber: number;
}

export function filterSafetyTips(
  tips: SafetyTipItem[],
  category: 'all' | TipCategoryKey,
  query: string
): NumberedSafetyTip[] {
  const normQ = normalizeVietnamese(query);
  const results: NumberedSafetyTip[] = [];

  tips.forEach((tip, index) => {
    if (category !== 'all' && tip.cat !== category) return;
    if (normQ) {
      const haystack = normalizeVietnamese(`${tip.title} ${tip.desc}`);
      if (!haystack.includes(normQ)) return;
    }
    results.push({
      tip,
      index,
      tipNumber: index + 1,
    });
  });

  return results;
}

export interface TipCategoryGroup {
  category: TipCategoryKey;
  items: NumberedSafetyTip[];
}

export function groupTipsByCategory(
  tips: NumberedSafetyTip[],
  categoryOrder: TipCategoryKey[]
): TipCategoryGroup[] {
  const map = new Map<TipCategoryKey, NumberedSafetyTip[]>();
  for (const item of tips) {
    const list = map.get(item.tip.cat) || [];
    list.push(item);
    map.set(item.tip.cat, list);
  }
  const groups: TipCategoryGroup[] = [];
  for (const cat of categoryOrder) {
    const items = map.get(cat);
    if (items && items.length > 0) {
      groups.push({ category: cat, items });
    }
  }
  return groups;
}

export function getTipCategoryCounts(
  tips: SafetyTipItem[]
): Record<'all' | TipCategoryKey, number> {
  const counts: Record<'all' | TipCategoryKey, number> = {
    all: tips.length,
    call: 0,
    sms: 0,
    bank: 0,
    net: 0,
    shop: 0,
    fam: 0,
  };
  for (const t of tips) {
    counts[t.cat] = (counts[t.cat] || 0) + 1;
  }
  return counts;
}

export function computeTipProgress(
  rememberedIndices: number[],
  totalCount: number
): { count: number; total: number; percent: number } {
  const safeTotal = Math.max(1, totalCount);
  const uniqueValid = new Set(
    rememberedIndices.filter((n) => Number.isInteger(n) && n >= 0 && n < totalCount)
  );
  const count = uniqueValid.size;
  return {
    count,
    total: totalCount,
    percent: Math.round((count / safeTotal) * 100),
  };
}

export function filterLaws(
  laws: LawItem[],
  kindFilter: 'all' | 'hs' | 'vb',
  query: string
): LawItem[] {
  const normQ = normalizeVietnamese(query);
  const filtered = laws.filter((law) => {
    if (kindFilter !== 'all' && law.kind !== kindFilter) return false;
    if (!normQ) return true;
    const text = normalizeVietnamese(
      [
        law.no || '',
        law.st || '',
        law.name,
        law.src,
        law.gist,
        law.max,
        ...law.acts,
        ...(law.points || []),
      ].join(' ')
    );
    return text.includes(normQ);
  });

  if (!normQ) return filtered;
  return [...filtered].sort((a, b) => {
    const aNo = normalizeVietnamese(a.no || '');
    const bNo = normalizeVietnamese(b.no || '');
    const aExact = aNo === normQ || `dieu ${aNo}` === normQ ? 1 : 0;
    const bExact = bNo === normQ || `dieu ${bNo}` === normQ ? 1 : 0;
    return bExact - aExact;
  });
}

export interface NumberedLegalSection {
  section: LegalDocSection;
  sectionNumber: number;
}

export function filterLegalSections(
  sections: LegalDocSection[],
  query: string
): NumberedLegalSection[] {
  const normQ = normalizeVietnamese(query);
  const out: NumberedLegalSection[] = [];

  sections.forEach((section, idx) => {
    if (normQ) {
      const flatBlocks = section.blocks
        .map((b) => (Array.isArray(b) ? b.join(' ') : b))
        .join(' ');
      const haystack = normalizeVietnamese(`${section.title} ${flatBlocks}`);
      if (!haystack.includes(normQ)) return;
    }
    out.push({
      section,
      sectionNumber: idx + 1,
    });
  });

  return out;
}

export function getPenaltyTierWeight(index: number, total: number): number {
  if (total <= 1) return 100;
  return Math.round(((index + 1) / total) * 100);
}

export function formatTipShareText(tip: SafetyTipItem, categoryLabel: string): string {
  return `[CheckSố · Mẹo an toàn – ${categoryLabel}]\n${tip.title}\n${tip.desc}\n\nNhớ quy tắc 3 KHÔNG: Không đọc OTP · Không chuyển tiền · Không cài app lạ.`;
}

export function formatLawShareText(law: LawItem): string {
  const header = law.kind === 'hs' ? `Điều ${law.no}: ${law.name}` : law.name;
  return `[CheckSố · Tham chiếu pháp luật]\n${header}\nNguồn: ${law.src}\nNội dung chính: ${law.gist}\nMức xử lý: ${law.max}`;
}
