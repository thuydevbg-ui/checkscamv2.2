import {
  getCarrierLabel,
  getPhoneInfo,
  getRiskLevel,
  GOV_NUMBERS,
} from '../data/phoneIntelligence';
import type { PhoneRecord } from '../types';

export type CheckStepTone = 'brand' | 'safe' | 'warn' | 'danger' | 'muted';

export interface CarrierSummary {
  carrierLabel: string;
  detailLabel: string;
  tone: CheckStepTone;
  isGov: boolean;
}

export interface LookupCheckSummary {
  communityText: string;
  communityTone: CheckStepTone;
  riskText: string;
  riskTone: CheckStepTone;
}

export function buildCarrierCheckSummary(phone: string): CarrierSummary {
  const isGov = Boolean(GOV_NUMBERS[phone]);
  const info = getPhoneInfo(phone);
  const carrierLabel = getCarrierLabel(phone);

  const govLabel = GOV_NUMBERS[phone];
  if (govLabel) {
    return {
      carrierLabel: govLabel,
      detailLabel: 'Cơ quan nhà nước · Chính thức',
      tone: 'safe',
      isGov: true,
    };
  }

  const countryNote =
    info.country && info.country !== 'Việt Nam' ? ` · ${info.country}` : '';
  const typeNote =
    info.type === 'mobile' && carrierLabel !== 'Không rõ' && !carrierLabel.includes('Giả mạo')
      ? ' · Di động'
      : info.type === 'landline'
        ? ' · Cố định'
        : '';

  const tone: CheckStepTone = carrierLabel.includes('Giả mạo')
    ? 'danger'
    : carrierLabel === 'Không rõ'
      ? 'warn'
      : 'safe';

  return {
    carrierLabel,
    detailLabel: `${carrierLabel}${countryNote}${typeNote}`,
    tone,
    isGov: false,
  };
}

export function buildLookupCheckSummary(
  phone: string,
  record: PhoneRecord,
  dangerMin: number,
  warnMin: number
): LookupCheckSummary {
  const isGov = Boolean(GOV_NUMBERS[phone]);
  if (isGov) {
    return {
      communityText: 'Thuộc danh bạ cơ quan nhà nước',
      communityTone: 'safe',
      riskText: 'Số chính thức · An toàn',
      riskTone: 'safe',
    };
  }

  const info = getPhoneInfo(phone);
  const reportsCount = record.reports || 0;
  const communityText =
    reportsCount > 0
      ? `Tìm thấy ${reportsCount.toLocaleString('vi-VN')} báo cáo`
      : 'Chưa có báo cáo nào';
  const communityTone: CheckStepTone = reportsCount > 0 ? 'warn' : 'muted';

  const score = Math.max(record.score || 0, info.risk || 0);
  if (reportsCount === 0 && info.risk <= 0) {
    return {
      communityText,
      communityTone,
      riskText: 'Chưa đủ dữ liệu cảnh báo',
      riskTone: 'muted',
    };
  }

  const lv = getRiskLevel(score, dangerMin, warnMin);
  const lvLabel =
    lv === 'danger' ? 'Nguy hiểm' : lv === 'warn' ? 'Cần cảnh giác' : 'Ít rủi ro';

  return {
    communityText,
    communityTone,
    riskText: `${lvLabel} (${score}/100)`,
    riskTone: lv === 'safe' ? 'safe' : lv,
  };
}
