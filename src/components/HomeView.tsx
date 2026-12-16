import React, { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Banknote,
  BookOpen,
  Briefcase,
  ChevronRight,
  ClipboardPaste,
  Database,
  Eye,
  Flag,
  GraduationCap,
  Landmark,
  Lightbulb,
  ListChecks,
  Megaphone,
  MessageSquareWarning,
  Package,
  PhoneCall,
  PhoneIncoming,
  Pin,
  RadioTower,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  getDailyTipIndex,
  SAFETY_TIPS_22,
  TIP_CATEGORIES,
  TREND_SIGNS,
} from '../data/legalAndTipsData';
import {
  formatPhone,
  getPhoneInfo,
  getRiskLevel,
  GOV_NUMBERS,
  isValidPhone,
  normalizePhone,
  RISK_LABELS,
  SCAM_CATEGORIES,
  timeAgoVi,
} from '../data/phoneIntelligence';
import type {
  AppConfig,
  GlobalStats,
  HistoryEntry,
  ScamCategoryKey,
  ScamReportItem,
  ViewName,
} from '../types';
import { computeLiveCategoryTrends } from '../utils/appPolishUtils';
import { findVerifiedPhone } from '../utils/verifiedBadgeUtils';
import { DynamicTipIcon } from './LegalViews';
import { CarrierIcon, CategoryBadgeIcon, VerifiedBadge } from './TelecomBadges';

interface HomeViewProps {
  stats: GlobalStats;
  reports: ScamReportItem[];
  history: HistoryEntry[];
  blockedCount: number;
  quizDone: boolean;
  famDone: boolean;
  isSeeded: boolean | null;
  isAuthenticated: boolean;
  appConfig: AppConfig;
  bannerDismissed: boolean;
  onDismissBanner: () => void;
  onCheckPhone: (raw: string) => void;
  onNavigate: (view: ViewName) => void;
  onOpenTool: (tool: 'msg' | 'sos' | 'quiz' | 'bulk' | 'fam') => void;
  onSeedSampleData: () => Promise<void>;
}

const nf = (n: number) => n.toLocaleString('vi-VN');

function getCategoryIcon(cat: ScamCategoryKey): React.ReactNode {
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

export const HomeView: React.FC<HomeViewProps> = ({
  stats,
  reports,
  history,
  blockedCount,
  quizDone,
  famDone,
  isSeeded,
  isAuthenticated,
  appConfig,
  bannerDismissed,
  onDismissBanner,
  onCheckPhone,
  onNavigate,
  onOpenTool,
  onSeedSampleData,
}) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [tipIdx, setTipIdx] = useState<number>(() => getDailyTipIndex());
  const [trendModalCat, setTrendModalCat] = useState<ScamCategoryKey | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const normalized = normalizePhone(input);
  const liveInfo = normalized.length >= 3 ? getPhoneInfo(normalized) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePhone(input);
    if (!isValidPhone(p)) {
      setError(
        'Số không hợp lệ. Nhập số VN bắt đầu bằng 0, hoặc số quốc tế dạng +855…, 00855…'
      );
      return;
    }
    setError('');
    onCheckPhone(p);
  };

  const handlePaste = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        setInput(txt.trim());
        setError('');
        return;
      }
    } catch {
      // Clipboard blocked
    }
    phoneInputRef.current?.focus();
    setError('Nhấn giữ vào ô nhập rồi chọn "Dán" để dán số.');
  };

  const nowMs = Date.now();
  const bannerInWindow =
    (!appConfig.bannerFromMs || nowMs >= appConfig.bannerFromMs) &&
    (!appConfig.bannerToMs || nowMs <= appConfig.bannerToMs);
  const showEmergencyBanner =
    appConfig.bannerOn && Boolean(appConfig.bannerMsg.trim()) && bannerInWindow && !bannerDismissed;

  const hotReport = reports.find(
    (r) => r.level === 'danger' && !appConfig.pinnedPhones.includes(r.phone)
  );

  const safetyChecks = [
    {
      k: 'block' as const,
      icon: <PhoneCall />,
      label: 'Chặn 1 số lạ',
      ok: blockedCount > 0,
    },
    {
      k: 'look' as const,
      icon: <ShieldCheck />,
      label: 'Tra cứu 3 số',
      ok: history.length >= 3,
    },
    {
      k: 'quiz' as const,
      icon: <GraduationCap />,
      label: 'Làm đố vui',
      ok: quizDone,
    },
    {
      k: 'fam' as const,
      icon: <Users />,
      label: 'Nhắn người thân',
      ok: famDone,
    },
  ];
  const safetyDoneCount = safetyChecks.filter((c) => c.ok).length;
  const safetyPct = safetyDoneCount * 25;
  const safetyLabel =
    safetyPct >= 75 ? 'Rất tốt' : safetyPct >= 50 ? 'Khá ổn' : 'Cần bổ sung';

  const trendData = useMemo(() => computeLiveCategoryTrends(reports), [reports]);
  const topTrendRows = trendData.rows.slice(0, 4);

  const activeTip = SAFETY_TIPS_22[tipIdx % SAFETY_TIPS_22.length];
  const activeTipCat = TIP_CATEGORIES[activeTip.cat];

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  const selectedTrendInfo = trendModalCat
    ? trendData.rows.find((r) => r.key === trendModalCat) || null
    : null;
  const selectedTrendReports = trendModalCat
    ? reports.filter((r) => r.category === trendModalCat).slice(0, 4)
    : [];

  const dayNames = useMemo(() => {
    const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return Array.from({ length: 7 }, (_, i) =>
      i === 6 ? 'Nay' : labels[new Date(Date.now() - (6 - i) * 864e5).getDay()]
    );
  }, []);

  return (
    <div className="home-page">
      <div className="home-grid">
      <div className="home-col-main">
        {/* Hero Check Card (.h6) */}
        <section className="h6">
          <span className="h6-badge">
            <ShieldCheck />
            {nf(stats.totalReports)} báo cáo từ cộng đồng
          </span>
          <h2>Số lạ vừa gọi? Kiểm tra trước khi nghe máy.</h2>

          <form className="field" onSubmit={handleSubmit} noValidate>
            <span className="pre" id="preCarrier">
              {liveInfo && liveInfo.carrier !== 'Không rõ' ? (
                <CarrierIcon phone={normalized} size="sm" />
              ) : (
                '+84'
              )}
            </span>
            <input
              ref={phoneInputRef}
              id="phoneInput"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="Nhập số cần tra"
              maxLength={22}
              aria-label="Số điện thoại"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError('');
              }}
            />
            <button className="btn btn-dark" type="submit">
              Kiểm tra
            </button>
          </form>

          {error && <div className="err">{error}</div>}

          <div className="h6-chips">
            <button className="chip" type="button" onClick={handlePaste}>
              <ClipboardPaste />
              Dán số
            </button>
            <button
              className="chip"
              type="button"
              onClick={() => {
                setInput('0912 345 678');
                onCheckPhone('0912345678');
              }}
            >
              <Sparkles />
              0912 345 678
            </button>
            <button
              className="chip"
              type="button"
              onClick={() => {
                setInput('+84 024 1234 5678');
                onCheckPhone('+8402412345678');
              }}
            >
              <RadioTower />
              +84 024 giả mạo
            </button>
            <button
              className="chip"
              type="button"
              onClick={() => {
                setInput('113');
                onCheckPhone('113');
              }}
            >
              <BadgeCheck />
              113
            </button>
          </div>

          <div className="h6-stats">
            <div>
              <b>{nf(stats.totalPhones)}</b>
              <span>Số bị báo cáo</span>
            </div>
            <div>
              <b>{nf(stats.checksToday)}</b>
              <span>Tra hôm nay</span>
            </div>
            <div>
              <b>{nf(blockedCount)}</b>
              <span>Đã chặn</span>
            </div>
          </div>
        </section>

        {/* Emergency Admin Banner (.ban) */}
        {showEmergencyBanner && (
          <div className="ban" role="alert">
            <Siren />
            <span>{appConfig.bannerMsg}</span>
            <button type="button" onClick={onDismissBanner} aria-label="Đóng">
              <X />
            </button>
          </div>
        )}

        {/* Pinned Urgent Numbers */}
        {appConfig.pinnedPhones.map((pinnedPhone) => {
          const verifiedLabel =
            GOV_NUMBERS[pinnedPhone] || findVerifiedPhone(pinnedPhone, appConfig.verifiedPhones)?.label;
          return (
            <button
              key={pinnedPhone}
              type="button"
              className="hn"
              onClick={() => onCheckPhone(pinnedPhone)}
            >
              <span className="hn-ic">
                <Pin />
              </span>
              <span className="hn-t">
                <small>Cảnh báo ghim nổi bật</small>
                <b>
                  {formatPhone(pinnedPhone)}
                  {verifiedLabel && <VerifiedBadge title={verifiedLabel} />}
                </b>
                <span>Cần đề phòng khẩn cấp</span>
              </span>
              <span className="hn-r">
                <em>Ghim</em>
                <ChevronRight />
              </span>
            </button>
          );
        })}

        {/* Hot Alert Banner (.hn) */}
        {hotReport && (
          <button
            type="button"
            className="hn"
            onClick={() => onCheckPhone(hotReport.phone)}
          >
            <span className="hn-ic">
              <CategoryBadgeIcon category={hotReport.category} fallback={getCategoryIcon(hotReport.category)} />
            </span>
            <span className="hn-t">
              <small>Cảnh báo nóng · {hotReport.area}</small>
              <b>{formatPhone(hotReport.phone)}</b>
              <span>{SCAM_CATEGORIES[hotReport.category]?.label || 'Lừa đảo'}</span>
            </span>
            <span className="hn-r">
              <em>{timeAgoVi(hotReport.createdAtMs)}</em>
              <ChevronRight />
            </span>
          </button>
        )}

        {/* 3x2 Tools Grid (.tools) */}
        <section className="tools" aria-label="Công cụ nhanh">
          <button type="button" className="tool t1" onClick={() => onOpenTool('msg')}>
            <span className="ti">
              <MessageSquareWarning />
            </span>
            <b>Kiểm tra tin nhắn</b>
          </button>
          <button type="button" className="tool t2" onClick={() => onOpenTool('sos')}>
            <span className="ti">
              <PhoneCall />
            </span>
            <b>Số khẩn cấp</b>
          </button>
          <button type="button" className="tool t3" onClick={() => onOpenTool('quiz')}>
            <span className="ti">
              <GraduationCap />
            </span>
            <b>Đố vui 3 câu</b>
          </button>
          <button type="button" className="tool t4" onClick={() => onNavigate('report')}>
            <span className="ti">
              <Megaphone />
            </span>
            <b>Báo cáo nhanh</b>
          </button>
          <button type="button" className="tool t3" onClick={() => onOpenTool('bulk')}>
            <span className="ti">
              <ListChecks />
            </span>
            <b>Kiểm tra nhiều số</b>
          </button>
          <button type="button" className="tool t1" onClick={() => onOpenTool('fam')}>
            <span className="ti">
              <Users />
            </span>
            <b>Bảo vệ người thân</b>
          </button>
        </section>

        {/* Recent Lookups (.recs) */}
        {history.length > 0 && (
          <section className="card">
            <div className="sec-h">
              <h2>Tra cứu gần đây</h2>
              <button type="button" className="link" onClick={() => onNavigate('history')}>
                Xem tất cả
              </button>
            </div>
            <div className="recs">
              {history.slice(0, 5).map((h) => {
                const lv = getRiskLevel(h.score, appConfig.dangerMin, appConfig.warnMin);
                return (
                  <button
                    key={h.phone}
                    type="button"
                    className="rec"
                    onClick={() => onCheckPhone(h.phone)}
                  >
                    <i className={`d ${lv}`} />
                    {formatPhone(h.phone)}
                    <small>{h.score}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <div className="home-col-side">
        {/* Latest Reports Feed (.card > .list) */}
        <section className="card">
          <div className="sec-h">
            <h2>Mới bị báo cáo</h2>
            <button type="button" className="link" onClick={() => onNavigate('feed')}>
              Xem tất cả
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="empty">
              <ShieldAlert />
              <span>Chưa có báo cáo công khai nào trong cơ sở dữ liệu.</span>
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
          ) : (
            <div className="list">
              {reports.slice(0, 4).map((item) => {
                const lv = item.level;
                const verifiedLabel =
                  GOV_NUMBERS[item.phone] ||
                  findVerifiedPhone(item.phone, appConfig.verifiedPhones)?.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="row"
                    onClick={() => onCheckPhone(item.phone)}
                  >
                    <div className={`av ${lv}`}>
                      <CategoryBadgeIcon category={item.category} fallback={getCategoryIcon(item.category)} />
                    </div>
                    <div className="t">
                      <div className="n">
                        <CarrierIcon phone={item.phone} size="sm" />
                        <span className="n-num">{formatPhone(item.phone)}</span>
                        {verifiedLabel && <VerifiedBadge title={verifiedLabel} />}
                        {lv === 'danger' && <span className="scam" title="Đã xác nhận lừa đảo">SCAM</span>}
                      </div>
                      <div className="s">
                        {SCAM_CATEGORIES[item.category]?.label || 'Khác'} · {item.area} ·{' '}
                        {timeAgoVi(item.createdAtMs)}
                      </div>
                    </div>
                    <span className={`pill ${lv}`}>{RISK_LABELS[lv]}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Trending Categories (.card.rtc) */}
        <section className="card rtc">
          <div className="sec-h">
            <h2>Đang rộ gần đây</h2>
            <span className="muted mini">Dữ liệu thực tế</span>
          </div>
          {trendData.hasData ? (
            <div className="rt-list">
              {topTrendRows.map((row) => {
                const up = row.pct >= 0;
                return (
                  <button
                    key={row.key}
                    type="button"
                    className="rt"
                    style={{ '--c': row.color } as React.CSSProperties}
                    onClick={() => setTrendModalCat(row.key)}
                  >
                    <span className="rt-ic">
                      <CategoryBadgeIcon category={row.key} fallback={getCategoryIcon(row.key)} />
                    </span>
                    <span className="rt-t">
                      <b>{row.label}</b>
                      <small className={up ? 'up' : 'dn'}>
                        {row.today > 0
                          ? `${up ? '↑' : '↓'} ${Math.abs(row.pct)}% so với hôm qua`
                          : `${nf(row.sum7)} lượt trong 7 ngày`}
                      </small>
                    </span>
                    <span className="rt-n">{nf(row.sum7)}</span>
                    <ChevronRight />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="empty" style={{ paddingBlock: 18 }}>
              <TrendingUp />
              <span>Chưa có báo cáo nào để thống kê xu hướng.</span>
            </div>
          )}
        </section>
      </div>
    </div>

    <div className="home-bottom-grid">
      {/* Compact Safety & Knowledge Hub */}
      <section className="card sx home-hub">
          <div className="sec-h">
            <h2>Mức an toàn của bạn</h2>
            <span
              className={`pill ${
                safetyPct >= 75 ? 'safe' : safetyPct >= 50 ? 'warn' : 'danger'
              }`}
              style={{ textTransform: 'none', letterSpacing: 0 }}
            >
              {safetyLabel}
            </span>
          </div>

          <div className="sx-top">
            <div className="sx-pct">
              <b>{safetyPct}</b>
              <small>%</small>
            </div>
            <div className="sx-msg">
              <b>{safetyDoneCount}/4 bước hoàn thành</b>
              <span>{safetyDoneCount < 4 ? 'Hoàn thành để bảo vệ tốt hơn' : 'Bạn đã sẵn sàng!'}</span>
            </div>
          </div>

          <div
            className="sx-seg"
            role="progressbar"
            aria-label="Mức an toàn"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={safetyPct}
          >
            {safetyChecks.map((_, idx) => (
              <i key={idx} className={idx < safetyDoneCount ? 'on' : ''} />
            ))}
          </div>

          <div className="sx-steps">
            {safetyChecks.map((ck) => (
              <button
                key={ck.k}
                type="button"
                className={`sx-s ${ck.ok ? 'ok' : ''}`}
                aria-label={`${ck.label}${ck.ok ? ' (đã xong)' : ''}`}
                onClick={() => {
                  if (ck.k === 'quiz' || ck.k === 'fam') {
                    onOpenTool(ck.k);
                  } else {
                    phoneInputRef.current?.focus({ preventScroll: true });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                <span className="sx-c">{ck.ok ? <ShieldCheck /> : ck.icon}</span>
                <span className="sx-l">{ck.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Compact Daily Tip + Legal Hub shortcuts */}
        <section
          className="tp"
          style={{ '--c': activeTipCat?.color || '#0b6e5f' } as React.CSSProperties}
        >
          <div className="tp-top">
            <span className="tp-lb">
              <Lightbulb />
              Mẹo hôm nay · {activeTipCat?.label || 'Mẹo'}
            </span>
            <span className="tp-n">
              {(tipIdx % SAFETY_TIPS_22.length) + 1}/{SAFETY_TIPS_22.length}
            </span>
          </div>

          <div className="tp-body">
            <span className="tp-ic">
              <DynamicTipIcon name={activeTip.icon} />
            </span>
            <div>
              <h3>{activeTip.title}</h3>
            </div>
          </div>

          <p>{activeTip.desc}</p>

          <div className="tp-act">
            <button
              type="button"
              onClick={() => setTipIdx((prev) => (prev + 1) % SAFETY_TIPS_22.length)}
            >
              <RefreshCw />
              Mẹo khác
            </button>
            <button type="button" onClick={() => onNavigate('tips')}>
              <BookOpen />
              22 mẹo an toàn
            </button>
            <button type="button" onClick={() => onNavigate('law')}>
              <Scale />
              Pháp luật
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Sheet Trend Modal (.sheet-bg > .sheet) */}
      {selectedTrendInfo && (
        <div className="sheet-bg" onClick={() => setTrendModalCat(null)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={selectedTrendInfo.label}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grab" />
            <b style={{ fontSize: 'calc(16px*var(--fs,1))' }}>{selectedTrendInfo.label}</b>

            <div className="tool-body">
              <div
                className="td"
                style={{ '--c': selectedTrendInfo.color } as React.CSSProperties}
              >
                <div className="td-h">
                  <span className="td-ic">
                    <CategoryBadgeIcon
                      category={selectedTrendInfo.key}
                      fallback={getCategoryIcon(selectedTrendInfo.key)}
                    />
                  </span>
                  <div>
                    <div className="td-n">
                      <b>{nf(selectedTrendInfo.today)}</b>
                      <span>báo cáo hôm nay</span>
                    </div>
                    <span className={`tx-dl ${selectedTrendInfo.pct >= 0 ? 'up' : 'dn'}`}>
                      {selectedTrendInfo.pct >= 0 ? <TrendingUp /> : <TrendingDown />}
                      {selectedTrendInfo.pct >= 0 ? '+' : '−'}
                      {Math.abs(selectedTrendInfo.pct)}%
                    </span>
                    <span className="td-vs"> so với hôm qua</span>
                  </div>
                </div>

                {(() => {
                  const mx = Math.max(...selectedTrendInfo.series, 1);
                  const W = 320;
                  const H = 128;
                  const pb = 22;
                  const pt = 22;
                  const bw = 30;
                  const gap = (W - 7 * bw) / 8;
                  return (
                    <svg
                      className="tc td-c"
                      viewBox={`0 0 ${W} ${H}`}
                      role="img"
                      aria-label="Số báo cáo 7 ngày"
                    >
                      {selectedTrendInfo.series.map((v, i) => {
                        const h = Math.max(4, ((H - pt - pb) * v) / mx);
                        const x = gap + i * (bw + gap);
                        const y = H - pb - h;
                        return (
                          <g key={i}>
                            <rect
                              x={x.toFixed(1)}
                              y={y.toFixed(1)}
                              width={bw}
                              height={h.toFixed(1)}
                              rx={8}
                              fill={selectedTrendInfo.color}
                              opacity={i === 6 ? 1 : 0.3}
                            />
                            <text
                              x={(x + bw / 2).toFixed(1)}
                              y={(y - 6).toFixed(1)}
                              textAnchor="middle"
                              className={`tc-t2 ${i === 6 ? 'on' : ''}`}
                            >
                              {v}
                            </text>
                            <text
                              x={(x + bw / 2).toFixed(1)}
                              y={H - 6}
                              textAnchor="middle"
                              className={`tc-d ${i === 6 ? 'on' : ''}`}
                            >
                              {dayNames[i]}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  );
                })()}

                <div className="td-g">
                  <div>
                    <small>Tổng 7 ngày</small>
                    <b>{nf(selectedTrendInfo.sum7)}</b>
                  </div>
                  <div>
                    <small>Trung bình/ngày</small>
                    <b>{nf(Math.round(selectedTrendInfo.sum7 / 7))}</b>
                  </div>
                  <div>
                    <small>Tỉ trọng hôm nay</small>
                    <b>
                      {trendData.totalToday > 0
                        ? Math.round((selectedTrendInfo.today / trendData.totalToday) * 100)
                        : 0}
                      %
                    </b>
                  </div>
                </div>

                <h4>
                  <Eye />
                  Dấu hiệu nhận biết
                </h4>
                <ul className="td-s">
                  {(TREND_SIGNS[selectedTrendInfo.key] || []).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>

                <h4>
                  <PhoneIncoming />
                  Số vừa bị báo cáo
                </h4>
                {selectedTrendReports.length > 0 ? (
                  <div className="td-f">
                    {selectedTrendReports.map((rep) => (
                      <button
                        key={rep.id}
                        type="button"
                        className="td-r"
                        onClick={() => {
                          setTrendModalCat(null);
                          onCheckPhone(rep.phone);
                        }}
                      >
                        <i className={`d ${rep.level}`} />
                        <b>{formatPhone(rep.phone)}</b>
                        <small>
                          {rep.area} · {timeAgoVi(rep.createdAtMs)}
                        </small>
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="td-e">
                    Chưa có số nào trong dạng này được ghi nhận gần đây.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-p"
              style={{ width: '100%', marginTop: 14 }}
              onClick={() => setTrendModalCat(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
