import React, { useMemo, useState } from 'react';
import {
  Download,
  PhoneOff,
  Search,
  SearchX,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  formatPhone,
  getCarrierLabel,
  getRiskLevel,
  GOV_NUMBERS,
  RISK_LABELS,
  timeAgoVi,
} from '../data/phoneIntelligence';
import type { BlockedEntry, HistoryEntry, VerifiedPhoneConfig } from '../types';
import { findVerifiedPhone } from '../utils/verifiedBadgeUtils';
import { CarrierIcon, VerifiedBadge } from './TelecomBadges';

interface HistoryAndBlockedViewProps {
  history: HistoryEntry[];
  blocked: BlockedEntry[];
  dangerMin?: number;
  warnMin?: number;
  verifiedPhones?: VerifiedPhoneConfig[];
  onCheckPhone: (phone: string) => void;
  onClearHistory: () => void;
  onRemoveHistoryItem: (phone: string) => void;
  onUnblockPhone: (phone: string) => void;
  onExportBlockedVCard: () => void;
}

export const HistoryAndBlockedView: React.FC<HistoryAndBlockedViewProps> = ({
  history,
  blocked,
  dangerMin = 70,
  warnMin = 30,
  verifiedPhones = [],
  onCheckPhone,
  onClearHistory,
  onRemoveHistoryItem,
  onUnblockPhone,
  onExportBlockedVCard,
}) => {
  const [subTab, setSubTab] = useState<'history' | 'blocked'>('history');
  const [searchTerm, setSearchTerm] = useState('');

  const q = searchTerm.trim().toLowerCase();

  const filteredHistory = useMemo(() => {
    if (!q) return history;
    return history.filter((item) => {
      const carrier = getCarrierLabel(item.phone).toLowerCase();
      return item.phone.toLowerCase().includes(q) || formatPhone(item.phone).toLowerCase().includes(q) || carrier.includes(q);
    });
  }, [history, q]);

  const filteredBlocked = useMemo(() => {
    if (!q) return blocked;
    return blocked.filter((item) => {
      const carrier = (item.carrier || getCarrierLabel(item.phone)).toLowerCase();
      return item.phone.toLowerCase().includes(q) || formatPhone(item.phone).toLowerCase().includes(q) || carrier.includes(q);
    });
  }, [blocked, q]);

  return (
    <>
      <div className="seg" role="tablist" aria-label="Chuyển danh sách Lịch sử hoặc Số đã chặn">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'history'}
          onClick={() => setSubTab('history')}
        >
          Lịch sử tra cứu ({history.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'blocked'}
          onClick={() => setSubTab('blocked')}
        >
          Số đã chặn ({blocked.length})
        </button>
      </div>

      <section className="card feed-tools">
        <div className="feed-search">
          <Search />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              subTab === 'history'
                ? 'Tìm trong lịch sử theo số hoặc nhà mạng…'
                : 'Tìm số đã chặn theo số hoặc nhà mạng…'
            }
            aria-label="Tìm kiếm danh sách"
          />
          {searchTerm && (
            <button
              type="button"
              className="hb-clear-inp"
              aria-label="Xóa từ khóa"
              onClick={() => setSearchTerm('')}
            >
              <X />
            </button>
          )}
        </div>
      </section>

      {subTab === 'history' ? (
        <>
          <div className="sec-h">
            <h2 className="lt">Đã tra gần đây</h2>
            {history.length > 0 && (
              <button type="button" className="link" onClick={onClearHistory}>
                Xóa tất cả
              </button>
            )}
          </div>

          <section className="card">
            {history.length === 0 ? (
              <div className="empty">
                <SearchX />
                <span>Bạn chưa tra cứu số nào.</span>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="empty">
                <SearchX />
                <span>Không tìm thấy số nào khớp từ khóa.</span>
              </div>
            ) : (
              <div className="list">
                {filteredHistory.map((item) => {
                  const lv = getRiskLevel(item.score, dangerMin, warnMin);
                  const verifiedLabel =
                    GOV_NUMBERS[item.phone] || findVerifiedPhone(item.phone, verifiedPhones)?.label;
                  return (
                    <div key={item.phone} className="row hb-row">
                      <button
                        type="button"
                        className="hb-main"
                        onClick={() => onCheckPhone(item.phone)}
                      >
                        <div className={`av ${lv}`}>
                          {lv === 'danger' ? (
                            <ShieldAlert />
                          ) : lv === 'warn' ? (
                            <TriangleAlert />
                          ) : (
                            <ShieldCheck />
                          )}
                        </div>
                        <div className="t">
                          <div className="n">
                            <CarrierIcon phone={item.phone} size="sm" />
                            <span className="n-num">{formatPhone(item.phone)}</span>
                            {verifiedLabel && <VerifiedBadge title={verifiedLabel} />}
                            {lv === 'danger' && (
                              <span className="scam" title="Đã xác nhận lừa đảo">
                                SCAM
                              </span>
                            )}
                          </div>
                          <div className="s">
                            {timeAgoVi(item.atMs)} · Điểm {item.score}
                          </div>
                        </div>
                        <span className={`pill ${lv}`}>{RISK_LABELS[lv]}</span>
                      </button>
                      <button
                        type="button"
                        className="hb-del"
                        aria-label={`Xóa ${formatPhone(item.phone)} khỏi lịch sử`}
                        title="Xóa mục này"
                        onClick={() => onRemoveHistoryItem(item.phone)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="sec-h">
            <h2 className="lt">Danh sách chặn trên máy</h2>
            {blocked.length > 0 && (
              <button
                type="button"
                className="link"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={onExportBlockedVCard}
              >
                <Download style={{ width: 14, height: 14 }} />
                Xuất danh bạ (.vcf)
              </button>
            )}
          </div>

          <section className="card">
            {blocked.length === 0 ? (
              <div className="empty">
                <Shield />
                <span>Chưa chặn số nào. Mở kết quả tra cứu và bấm "Chặn số".</span>
              </div>
            ) : filteredBlocked.length === 0 ? (
              <div className="empty">
                <SearchX />
                <span>Không tìm thấy số đã chặn phù hợp.</span>
              </div>
            ) : (
              <div className="list">
                {filteredBlocked.map((item) => (
                  <div key={item.phone} className="row hb-row">
                    <button
                      type="button"
                      className="hb-main"
                      onClick={() => onCheckPhone(item.phone)}
                    >
                      <div className="av danger">
                        <PhoneOff />
                      </div>
                      <div className="t">
                        <div className="n">
                          <CarrierIcon phone={item.phone} size="sm" />
                          <span className="n-num">{formatPhone(item.phone)}</span>
                        </div>
                        <div className="s">{item.carrier || getCarrierLabel(item.phone)}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className="link"
                      onClick={() => onUnblockPhone(item.phone)}
                    >
                      Bỏ chặn
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {blocked.length > 0 && (
            <p className="muted mini" style={{ margin: '0 4px', lineHeight: 1.5 }}>
              Mẹo: Xuất tệp <b>.vcf</b> để nhập toàn bộ số lừa đảo vào một liên hệ duy nhất trên iPhone/Android rồi bấm <b>Chặn người gọi này</b> trong Danh bạ hệ thống.
            </p>
          )}
        </>
      )}
    </>
  );
};
