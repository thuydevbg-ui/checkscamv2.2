import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Briefcase,
  Database,
  Flag,
  Inbox,
  Landmark,
  Megaphone,
  Package,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  formatPhone,
  GOV_NUMBERS,
  RISK_LABELS,
  SCAM_CATEGORIES,
  timeAgoVi,
} from '../data/phoneIntelligence';
import type {
  RiskLevel,
  ScamCategoryKey,
  ScamReportItem,
  VerifiedPhoneConfig,
  ViewName,
} from '../types';
import { findVerifiedPhone } from '../utils/verifiedBadgeUtils';
import { CarrierIcon, CategoryBadgeIcon, VerifiedBadge } from './TelecomBadges';

interface FeedViewProps {
  reports: ScamReportItem[];
  isSeeded: boolean | null;
  isAuthenticated: boolean;
  verifiedPhones?: VerifiedPhoneConfig[];
  onCheckPhone: (phone: string) => void;
  onNavigate: (view: ViewName) => void;
  onSeedSampleData: () => Promise<void>;
}

function getCatIcon(cat: ScamCategoryKey): React.ReactNode {
  switch (cat) {
    case 'police':
      return <ShieldAlert />;
    case 'bank':
      return <Landmark />;
    case 'ship':
      return <Package />;
    case 'job':
      return <Briefcase />;
    case 'invest':
      return <TrendingUp />;
    case 'loan':
      return <Banknote />;
    case 'ads':
      return <Megaphone />;
    default:
      return <Flag />;
  }
}

export const FeedView: React.FC<FeedViewProps> = ({
  reports,
  isSeeded,
  isAuthenticated,
  verifiedPhones = [],
  onCheckPhone,
  onNavigate,
  onSeedSampleData,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | RiskLevel>('all');
  const [catFilter, setCatFilter] = useState<'all' | ScamCategoryKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [seeding, setSeeding] = useState(false);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reports.filter((item) => {
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (q) {
        const hay = `${item.phone} ${item.content} ${item.area} ${
          SCAM_CATEGORIES[item.category]?.label || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, levelFilter, catFilter, searchTerm]);

  const counts = useMemo(() => {
    let danger = 0;
    let warn = 0;
    reports.forEach((r) => {
      if (r.level === 'danger') danger += 1;
      else if (r.level === 'warn') warn += 1;
    });
    return { all: reports.length, danger, warn };
  }, [reports]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <>
      <div className="sec-h">
        <h2 className="lt">Cảnh báo mới</h2>
        <button type="button" className="link" onClick={() => onNavigate('report')}>
          Gửi cảnh báo
        </button>
      </div>

      <div className="seg" role="tablist" aria-label="Lọc mức độ cảnh báo">
        <button
          type="button"
          role="tab"
          aria-selected={levelFilter === 'all'}
          onClick={() => setLevelFilter('all')}
        >
          Tất cả ({counts.all})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={levelFilter === 'danger'}
          onClick={() => setLevelFilter('danger')}
        >
          Lừa đảo ({counts.danger})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={levelFilter === 'warn'}
          onClick={() => setLevelFilter('warn')}
        >
          Nghi ngờ ({counts.warn})
        </button>
      </div>

      <section className="card feed-tools">
        <div className="feed-search">
          <Search />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Lọc theo số, khu vực hoặc nội dung…"
            aria-label="Lọc cảnh báo"
          />
        </div>
        <select
          className="inp"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'all' | ScamCategoryKey)}
          aria-label="Lọc theo hình thức"
        >
          <option value="all">Mọi hình thức lừa đảo</option>
          {(Object.keys(SCAM_CATEGORIES) as ScamCategoryKey[]).map((key) => (
            <option key={key} value={key}>
              {SCAM_CATEGORIES[key].label}
            </option>
          ))}
        </select>
      </section>

      <section className="card">
        {reports.length === 0 ? (
          <div className="empty">
            <Inbox />
            <span>Chưa có cảnh báo công khai nào trong hệ thống.</span>
            {isSeeded === false && (
              <button
                type="button"
                className="btn btn-p"
                disabled={seeding}
                onClick={handleSeed}
              >
                <Database />
                {seeding
                  ? 'Đang nạp dữ liệu…'
                  : isAuthenticated
                  ? 'Nạp 6 số lừa đảo mẫu'
                  : 'Đăng nhập để nạp dữ liệu mẫu'}
              </button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <Inbox />
            <span>Không tìm thấy cảnh báo phù hợp bộ lọc.</span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setLevelFilter('all');
                setCatFilter('all');
                setSearchTerm('');
              }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="list feed-grid">
            {filtered.map((item) => {
              const catMeta = SCAM_CATEGORIES[item.category] || SCAM_CATEGORIES.other;
              const lv = item.level;
              const verifiedLabel =
                GOV_NUMBERS[item.phone] || findVerifiedPhone(item.phone, verifiedPhones)?.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="row"
                  onClick={() => onCheckPhone(item.phone)}
                >
                  <div className={`av ${lv}`}>
                    <CategoryBadgeIcon category={item.category} fallback={getCatIcon(item.category)} />
                  </div>
                  <div className="t">
                    <div className="n">
                      <CarrierIcon phone={item.phone} size="sm" />
                      <span className="n-num">{formatPhone(item.phone)}</span>
                      {verifiedLabel && <VerifiedBadge title={verifiedLabel} />}
                      {lv === 'danger' && <span className="scam" title="Đã xác nhận lừa đảo">SCAM</span>}
                    </div>
                    <div className="s">
                      {catMeta.label} · {item.area} · {timeAgoVi(item.createdAtMs)}
                    </div>
                  </div>
                  <span className={`pill ${lv}`}>{RISK_LABELS[lv]}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
