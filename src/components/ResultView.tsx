import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  Ban,
  Banknote,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Clock3,
  Copy,
  CornerDownRight,
  Eye,
  Flag,
  Globe2,
  Info,
  KeyRound,
  Landmark,
  Link2Off,
  MapPin,
  Megaphone,
  MessagesSquare,
  Package,
  PhoneCall,
  PhoneOff,
  RadioTower,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import {
  formatPhone,
  getPhoneInfo,
  getRiskLevel,
  RISK_LABELS,
  RISK_TITLES,
  SCAM_CATEGORIES,
  timeAgoVi,
} from '../data/phoneIntelligence';
import type {
  PhoneComment,
  PhoneRecord,
  ScamCategoryKey,
  UnlistRequestItem,
  VerifiedPhoneConfig,
  ViewName,
} from '../types';
import { CARRIER_LOGOS, CAT_IMG } from '../data/brandAssets';
import { LegalChip, LegalHintBanner } from './LegalViews';
import {
  CarrierIcon,
  CategoryBadgeIcon,
  ContributorVerifiedBadge,
  CountryFlag,
  GovCardIcon,
  LegalInfoIcon,
  VerifiedBadge,
} from './TelecomBadges';

interface ResultViewProps {
  record: PhoneRecord;
  comments: PhoneComment[];
  loadingComments: boolean;
  isBlocked: boolean;
  userVote: 'safe' | 'scam' | null;
  currentUid: string | null;
  existingUnlist: UnlistRequestItem | undefined;
  verifiedPhoneEntry?: VerifiedPhoneConfig;
  dangerMin: number;
  warnMin: number;
  onBack: () => void;
  onToggleBlock: (phone: string) => void;
  onCopy: (phone: string) => void;
  onReportPhone: (phone: string) => void;
  onShareCard: (record: PhoneRecord) => void;
  onVote: (phone: string, type: 'safe' | 'scam') => Promise<void>;
  onGoUnlist: (phone: string) => void;
  onOpenUnlistTicket: (ticket: UnlistRequestItem) => void;
  onPeekLegal: (id: string) => void;
  onNavigate: (view: ViewName) => void;
  onPostComment: (params: {
    content: string;
    category: ScamCategoryKey | 'none';
    lostMoney: boolean;
  }) => Promise<void>;
  onPostReply: (commentId: string, content: string) => Promise<void>;
  onToggleLike: (commentId: string, liked: boolean) => Promise<void>;
  onFlagComment: (commentId: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
}

const CAT_TONE: Record<ScamCategoryKey, string> = {
  police: '#c2261d',
  bank: '#e0702a',
  ship: '#d9a21b',
  job: '#9a6dd7',
  invest: '#0b6e5f',
  loan: '#2f8fb3',
  ads: '#5b6d69',
  other: '#8a5a44',
};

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

const MINI_TIPS: Record<'danger' | 'warn' | 'safe', Array<{ icon: React.ReactNode; text: string }>> = {
  danger: [
    { icon: <KeyRound />, text: 'Không đọc mã OTP' },
    { icon: <Ban />, text: 'Không chuyển tiền' },
    { icon: <AppWindow />, text: 'Không cài app lạ' },
    { icon: <PhoneCall />, text: 'Gọi 113 xác minh' },
    { icon: <Link2Off />, text: 'Không bấm link' },
  ],
  warn: [
    { icon: <ShieldQuestion />, text: 'Xác minh qua kênh chính thức' },
    { icon: <KeyRound />, text: 'Không đọc mã OTP' },
    { icon: <Clock />, text: 'Bình tĩnh, đừng vội' },
    { icon: <Link2Off />, text: 'Không bấm link' },
  ],
  safe: [
    { icon: <Eye />, text: 'Vẫn nên cảnh giác' },
    { icon: <KeyRound />, text: 'Không ai được hỏi OTP' },
    { icon: <Flag />, text: 'Thấy lạ? Báo cáo ngay' },
  ],
};

const nf = (n: number) => n.toLocaleString('vi-VN');

function cmHue(name: string): number {
  let acc = 0;
  for (let i = 0; i < name.length; i += 1) acc += name.charCodeAt(i);
  return 150 + (acc % 70);
}

export const ResultView: React.FC<ResultViewProps> = ({
  record,
  comments,
  loadingComments,
  isBlocked,
  userVote,
  currentUid,
  existingUnlist,
  verifiedPhoneEntry,
  dangerMin,
  warnMin,
  onBack,
  onToggleBlock,
  onCopy,
  onReportPhone,
  onShareCard,
  onVote,
  onGoUnlist,
  onOpenUnlistTicket,
  onPeekLegal,
  onNavigate,
  onPostComment,
  onPostReply,
  onToggleLike,
  onFlagComment,
  onDeleteComment,
}) => {
  const [sortMode, setSortMode] = useState<'new' | 'top'>('new');
  const [showAllComments, setShowAllComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentCat, setCommentCat] = useState<ScamCategoryKey | 'none'>('none');
  const [lostMoney, setLostMoney] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [voting, setVoting] = useState(false);
  const [displayScore, setDisplayScore] = useState(record.score);
  const [arcMounted, setArcMounted] = useState(false);

  useEffect(() => {
    setShowAllComments(false);
    setTagsOpen(false);
    setReplyOpenId(null);
    setReplyText('');
  }, [record.phone]);

  const info = getPhoneInfo(record.phone);
  const isGov = Boolean(record.govLabel);
  const isCustomVerified = !isGov && Boolean(verifiedPhoneEntry);
  const isSafeStatusVerified = !isGov && !isCustomVerified && record.status === 'verified_safe';
  const isVerifiedPhone = isGov || isCustomVerified || isSafeStatusVerified;
  const effectiveScore = isVerifiedPhone ? 0 : record.score;
  const lv = getRiskLevel(effectiveScore, dangerMin, warnMin);
  const col = `var(--${lv})`;

  useEffect(() => {
    setArcMounted(false);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || effectiveScore === 0) {
      setDisplayScore(effectiveScore);
      setArcMounted(true);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 520;
    const target = effectiveScore;
    setDisplayScore(0);

    const frame = requestAnimationFrame(() => {
      setArcMounted(true);
    });

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(target * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(rafId);
    };
  }, [record.phone, effectiveScore]);

  const gaugeRadius = 78;
  const gaugeArcLen = Math.PI * gaugeRadius;
  const targetOffset = gaugeArcLen * (1 - Math.max(0, Math.min(100, effectiveScore)) / 100);

  const catEntries = Object.entries(record.cat || {})
    .filter(([, v]) => (v || 0) > 0)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0));
  const totalCatCount = catEntries.reduce((sum, [, v]) => sum + (v || 0), 0) || 1;
  const topCat = catEntries[0]?.[0] as ScamCategoryKey | undefined;
  const isPolice = topCat === 'police' && lv !== 'safe';

  const basis = isGov
    ? 'Số điện thoại chính thức của cơ quan nhà nước'
    : isCustomVerified
    ? `Số đã xác thực tích xanh · ${verifiedPhoneEntry!.label}`
    : isSafeStatusVerified
    ? 'Số đã được CheckSố xác minh an toàn'
    : record.reports > 0
    ? `Căn cứ: ${nf(record.reports)} báo cáo · ${comments.length} bình luận${
        record.lastAt ? ' · gần nhất ' + new Date(record.lastAt).toLocaleDateString('vi-VN') : ''
      }`
    : effectiveScore > 0
    ? 'Căn cứ: dấu hiệu kỹ thuật của đầu số, chưa có báo cáo cộng đồng'
    : 'Căn cứ: chưa có báo cáo từ cộng đồng';

  const verdictText = isPolice
    ? 'Công an không gọi điện, nhắn tin để yêu cầu chuyển tiền, đọc OTP hay cài ứng dụng. Hãy cúp máy và gọi 113 xác minh.'
    : !record.reports && !isGov && lv !== 'safe'
    ? lv === 'danger'
      ? 'Đầu số này có dấu hiệu giả mạo hoặc lừa đảo theo phân tích kỹ thuật, dù chưa có báo cáo từ cộng đồng. Không cung cấp OTP, không chuyển tiền.'
      : 'Đầu số thuộc nhóm hay bị lợi dụng để lừa đảo, dù chưa có báo cáo cụ thể từ cộng đồng. Hãy cẩn trọng và xác minh qua kênh chính thức.'
    : lv === 'danger'
    ? 'Số này bị nhiều người báo cáo lừa đảo. Không cung cấp OTP, không chuyển tiền, không cài ứng dụng theo yêu cầu.'
    : lv === 'warn'
    ? 'Số có một số báo cáo đáng ngờ. Hãy cẩn trọng và xác minh qua kênh chính thức.'
    : record.reports
    ? 'Số này có ít báo cáo từ cộng đồng nên chưa đủ căn cứ kết luận. Vẫn nên cảnh giác nếu bị yêu cầu chuyển tiền.'
    : 'Chưa có báo cáo nào từ cộng đồng về số này. Không có báo cáo không có nghĩa là an toàn, hãy xác minh nếu bị yêu cầu chuyển tiền hoặc đọc OTP.';

  const sortedComments = [...comments].sort((a, b) =>
    sortMode === 'top' ? b.likesCount - a.likesCount : b.createdAtMs - a.createdAtMs
  );
  const visibleComments = showAllComments ? sortedComments : sortedComments.slice(0, 3);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim().length < 10) return;
    setSubmittingComment(true);
    try {
      await onPostComment({
        content: commentText.trim(),
        category: commentCat,
        lostMoney,
      });
      setCommentText('');
      setCommentCat('none');
      setLostMoney(false);
      setTagsOpen(false);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    await onPostReply(commentId, replyText.trim());
    setReplyText('');
    setReplyOpenId(null);
  };

  const handleVoteClick = async (type: 'safe' | 'scam') => {
    setVoting(true);
    try {
      await onVote(record.phone, type);
    } finally {
      setVoting(false);
    }
  };

  const typeLabel =
    info.type === 'mobile'
      ? 'Di động'
      : info.type === 'landline'
      ? 'Cố định'
      : info.type === 'service'
      ? 'Tổng đài'
      : info.type === 'spoof'
      ? 'Giả mạo'
      : 'Nhà nước';

  return (
    <div className="res-layout">
      <div className="res-side">
        {/* Main Result Header Card */}
        <section className="card res-head-card">
        <div className="res-head">
          <div className="gauge" aria-label={`Điểm rủi ro ${effectiveScore} trên 100`}>
            <svg viewBox="0 0 180 100">
              <path
                d="M12 92 A78 78 0 0 1 168 92"
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {effectiveScore > 0 && (
                <path
                  className="gauge-arc"
                  d="M12 92 A78 78 0 0 1 168 92"
                  fill="none"
                  stroke={col}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={gaugeArcLen}
                  strokeDashoffset={arcMounted ? targetOffset : gaugeArcLen}
                />
              )}
            </svg>
            <div className="v" style={{ color: col }}>
              {displayScore}
              <small>/100</small>
            </div>
          </div>

          <span
            className={`pill ${lv}${!record.reports && !isVerifiedPhone && lv === 'safe' ? ' nodata' : ''}`}
          >
            {isGov
              ? 'Chính thức'
              : isCustomVerified || isSafeStatusVerified
              ? 'Đã xác thực'
              : !record.reports && lv === 'safe'
              ? 'Chưa có báo cáo'
              : RISK_LABELS[lv]}
          </span>

          <div className="basis">{basis}</div>

          <div className="res-num">
            {!record.phone.startsWith('+') && <CarrierIcon phone={record.phone} size="md" />}
            {formatPhone(record.phone)}
            {isVerifiedPhone && (
              <VerifiedBadge
                title={
                  record.govLabel ||
                  verifiedPhoneEntry?.label ||
                  'Số đã được CheckSố xác minh'
                }
              />
            )}
            {lv === 'danger' && <span className="scam" title="Đã xác nhận lừa đảo">SCAM</span>}
          </div>
        </div>

        {isVerifiedPhone ? (
          <div className="gov-card">
            <GovCardIcon label={record.govLabel || verifiedPhoneEntry?.label} />
            <div>
              <b>{isGov ? 'Số chính thức' : 'Số đã cấp tích xanh'}</b>
              {isGov
                ? `${record.govLabel}. Số do cơ quan nhà nước quản lý, đã được xác thực.`
                : isCustomVerified
                ? `${verifiedPhoneEntry!.label}. Số điện thoại đã được CheckSố xác thực chính chủ.`
                : 'Số điện thoại đã được quản trị viên CheckSố xác minh an toàn.'}
            </div>
          </div>
        ) : (
          <div className="flags">
            <div className={`verdict ${lv}${isPolice ? ' police' : ''}`}>
              {isPolice ? (
                <span className="vic">
                  <CategoryBadgeIcon category="police" fallback={<ShieldAlert />} />
                </span>
              ) : lv === 'danger' ? (
                <ShieldAlert />
              ) : lv === 'warn' ? (
                <TriangleAlert />
              ) : (
                <ShieldCheck />
              )}
              <span>
                <b>{isPolice ? 'Giả danh công an' : RISK_TITLES[lv]}</b>
                {verdictText}
              </span>
            </div>

            {record.flags.map((f, idx) => (
              <div key={idx} className={`verdict ${f.lv}`}>
                <RadioTower />
                <span>{f.t}</span>
              </div>
            ))}
          </div>
        )}

        {/* Unlist Entry */}
        {!isVerifiedPhone && (record.reports > 0 || lv !== 'safe') && (
          existingUnlist ? (
            <button
              type="button"
              className="un-entry on"
              onClick={() => onOpenUnlistTicket(existingUnlist)}
            >
              <span className="ue-ic">
                <Clock3 />
              </span>
              <span className="ue-t">
                <b>
                  {existingUnlist.status === 'approved'
                    ? 'Đã gỡ số theo yêu cầu'
                    : existingUnlist.status === 'rejected'
                    ? 'Yêu cầu gỡ số bị từ chối'
                    : 'Đang xử lý yêu cầu gỡ số'}
                </b>
                <small>Mã hồ sơ {existingUnlist.ticketCode}</small>
              </span>
              <ChevronRight />
            </button>
          ) : (
            <button
              type="button"
              className="un-entry"
              onClick={() => onGoUnlist(record.phone)}
            >
              <span className="ue-ic">
                <Undo2 />
              </span>
              <span className="ue-t">
                <b>Số này là của bạn?</b>
                <small>Bị báo nhầm hoặc mạo danh? Gửi yêu cầu gỡ</small>
              </span>
              <ChevronRight />
            </button>
          )
        )}
      </section>

      {/* Actions Card */}
      <div className="card actions res-actions-card">
        <button
          type="button"
          className={`btn ${isBlocked || lv === 'safe' ? 'act-quiet' : 'act-block'}`}
          onClick={() => onToggleBlock(record.phone)}
        >
          {isBlocked ? <PhoneOff /> : <Ban />}
          {isBlocked ? 'Đã chặn (bấm bỏ chặn)' : 'Chặn số'}
        </button>

        <div className="act-row">
          <button
            type="button"
            className="act-btn t-d"
            onClick={() => onReportPhone(record.phone)}
          >
            <Flag />
            Báo cáo
          </button>
          <button
            type="button"
            className="act-btn t-b"
            onClick={() => onCopy(record.phone)}
          >
            <Copy />
            Sao chép
          </button>
          <button
            type="button"
            disabled={voting}
            className={`act-btn t-s ${userVote === 'safe' ? 'voted-safe' : ''}`}
            onClick={() => handleVoteClick('safe')}
          >
            <ThumbsUp />
            Số an toàn
          </button>
        </div>

        {!isVerifiedPhone && (
          <button
            type="button"
            disabled={voting}
            className={`btn act-quiet ${userVote === 'scam' ? 'voted-scam' : ''}`}
            style={{ width: '100%' }}
            onClick={() => handleVoteClick('scam')}
          >
            <ThumbsDown />
            {userVote === 'scam' ? 'Đã đánh dấu Nguy hiểm' : 'Đánh dấu số nguy hiểm'}
          </button>
        )}

        <button
          type="button"
          className="btn act-quiet"
          style={{ width: '100%' }}
          onClick={() => onShareCard(record)}
        >
          <Share2 />
          Chia sẻ thẻ cảnh báo
        </button>
      </div>
      </div>

      <div className="res-main">
        {/* KV Telecom Info Grid */}
        <div className="kv res-kv">
        <div className="kvi">
          <span className="kic brand">
            <RadioTower />
          </span>
          <span className="k">Nhà mạng</span>
          <span className="v">
            {CARRIER_LOGOS[info.carrier] ? (
              <CarrierIcon phone={record.phone} size="sm" />
            ) : (
              <span className="tx">{info.carrier}</span>
            )}
          </span>
          <span className="sub">
            {typeLabel}
            {info.area ? ` · ${info.area}` : ''}
          </span>
        </div>

        <div className="kvi">
          <span className="kic danger">
            <Flag />
          </span>
          <span className="k">Lượt báo cáo</span>
          <span className="v">
            <span className="tx">{nf(record.reports)}</span>
          </span>
          <span className="sub">{nf(record.views)} lượt tra cứu</span>
        </div>

        <div className="kvi">
          <span className="kic brand">
            <Globe2 />
          </span>
          <span className="k">Quốc gia</span>
          <span className="v">
            <span className="tx fl">
              <CountryFlag cc={info.cc} country={info.country} />
              <span>{info.country}</span>
            </span>
          </span>
          <span className="sub">Mã +{info.cc}</span>
        </div>

        <div className="kvi">
          <span className="kic warn">
            <Clock3 />
          </span>
          <span className="k">Báo cáo gần nhất</span>
          <span className="v">
            <span className="tx">
              {record.lastAt ? new Date(record.lastAt).toLocaleDateString('vi-VN') : 'Chưa có'}
            </span>
          </span>
          <span className="sub">
            {record.firstAt
              ? `Đầu tiên ${new Date(record.firstAt).toLocaleDateString('vi-VN')}`
              : 'Chưa ghi nhận'}
          </span>
        </div>
      </div>

      {/* Mini Safety Tips */}
      <div className="mtips res-mtips" aria-label="Mẹo an toàn">
        {MINI_TIPS[lv].map((tip, i) => (
          <span key={i} className={`mt ${lv}`}>
            {tip.icon}
            {tip.text}
          </span>
        ))}
      </div>

      {/* Legal Hint */}
      <div className="res-legal-wrap">
        <LegalHintBanner>
          {lv === 'danger' || lv === 'warn' ? (
            <span>
              Hành vi chiếm đoạt tài sản qua điện thoại có thể bị xử lý theo{' '}
              <LegalChip id="174" label="Điều 174 BLHS" onPeek={onPeekLegal} /> hoặc{' '}
              <LegalChip id="290" label="Điều 290 BLHS" onPeek={onPeekLegal} />. Lưu bằng chứng và gọi{' '}
              <strong>113</strong> nếu bị đe dọa hoặc mất tiền.{' '}
              <button
                type="button"
                className="link"
                style={{ padding: 0, minHeight: 0 }}
                onClick={() => onNavigate('law')}
              >
                Xem quyền & luật
              </button>
            </span>
          ) : (
            <span>
              Báo cáo và bình luận phải trung thực (<LegalChip id="155" label="Điều 155–156" onPeek={onPeekLegal} />).{' '}
              <button
                type="button"
                className="link"
                style={{ padding: 0, minHeight: 0 }}
                onClick={() => onNavigate('tips')}
              >
                Xem 22 mẹo phòng tránh
              </button>
              .
            </span>
          )}
        </LegalHintBanner>
      </div>

      {/* Category Breakdown */}
      {catEntries.length > 0 && (
        <section className="card cat-card res-cat-card">
          <div className="sec-h">
            <h2>Loại lừa đảo</h2>
            <span className="muted mini">{nf(totalCatCount)} lượt phân loại</span>
          </div>

          <div className="stack" role="img" aria-label="Tỷ lệ loại lừa đảo">
            {catEntries.map(([key, val]) => (
              <i
                key={key}
                style={{
                  flex: val || 1,
                  background: CAT_TONE[key as ScamCategoryKey] || '#5b6d69',
                }}
              />
            ))}
          </div>

          <div className="crow-list">
            {catEntries.map(([key, val]) => {
              const meta = SCAM_CATEGORIES[key as ScamCategoryKey] || SCAM_CATEGORIES.other;
              const tone = CAT_TONE[key as ScamCategoryKey] || '#5b6d69';
              const pc = Math.round(((val || 0) / totalCatCount) * 100);
              return (
                <div key={key} className="crow">
                  <span className="cic" style={{ '--c': tone } as React.CSSProperties}>
                    <CategoryBadgeIcon category={key} fallback={getCatIcon(key as ScamCategoryKey)} />
                  </span>
                  <div className="cmain">
                    <div className="ctop">
                      <b>{meta.label}</b>
                      <span>
                        <b>{nf(val || 0)}</b> · {pc}%
                      </span>
                    </div>
                    <div className="cbar">
                      <em style={{ width: `${pc}%`, background: tone }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {topCat && (
            <div className="cnote">
              <Info />
              <span className="cn-t">
                <span className="cn-l">Phổ biến nhất:</span>
                <b className="cn-k">
                  {SCAM_CATEGORIES[topCat]?.label}
                  {CAT_IMG[topCat] && <CategoryBadgeIcon category={topCat} fallback={null} />}
                </b>
                <span className="cn-p">
                  ({Math.round(((catEntries[0][1] || 0) / totalCatCount) * 100)}%)
                </span>
              </span>
            </div>
          )}
        </section>
      )}

      {/* Community Comments */}
      <section className="card res-cm-card">
        <div className="sec-h">
          <h2>Phản hồi cộng đồng</h2>
          <span className="muted mini">{comments.length} bình luận</span>
        </div>

        <form className="cm-box" onSubmit={handleCommentSubmit}>
          <div className="cm-row">
            <span className="cm-av" style={{ '--h': cmHue('Bạn') } as React.CSSProperties}>
              B
            </span>
            <textarea
              className="cm-ta"
              rows={2}
              maxLength={300}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Chia sẻ trải nghiệm với số này (tối thiểu 10 ký tự)…"
              aria-label="Viết bình luận"
            />
          </div>

          {tagsOpen && (
            <div className="cm-ext">
              <div className="cm-chips" role="group" aria-label="Loại lừa đảo và thiệt hại">
                <button
                  type="button"
                  className="cm-chip"
                  style={{ '--c': 'var(--danger)' } as React.CSSProperties}
                  aria-pressed={lostMoney}
                  onClick={() => {
                    setLostMoney((prev) => !prev);
                    setTagsOpen(false);
                  }}
                >
                  <Banknote />
                  Đã mất tiền
                </button>
                {(Object.keys(SCAM_CATEGORIES) as ScamCategoryKey[]).map((key) => {
                  const active = commentCat === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="cm-chip"
                      style={{ '--c': CAT_TONE[key] } as React.CSSProperties}
                      aria-pressed={active}
                      onClick={() => {
                        setCommentCat(active ? 'none' : key);
                        setTagsOpen(false);
                      }}
                    >
                      {getCatIcon(key)}
                      {SCAM_CATEGORIES[key].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="cm-foot">
            {(() => {
              const tagCount = (lostMoney ? 1 : 0) + (commentCat !== 'none' ? 1 : 0);
              const singleLabel = lostMoney
                ? 'Đã mất tiền'
                : commentCat !== 'none'
                ? SCAM_CATEGORIES[commentCat].label
                : '';
              const btnLabel = tagsOpen
                ? tagCount > 0
                  ? `Phân loại (${tagCount})`
                  : 'Ẩn phân loại'
                : tagCount === 2
                ? 'Đã chọn 2 thẻ'
                : tagCount === 1
                ? singleLabel
                : 'Phân loại';
              return (
                <button
                  type="button"
                  className={`cm-tag-btn ${tagCount > 0 ? 'has-tag' : ''}`}
                  aria-expanded={tagsOpen}
                  onClick={() => setTagsOpen((prev) => !prev)}
                >
                  <Tag />
                  <span>{btnLabel}</span>
                  {tagsOpen ? <ChevronUp /> : <ChevronDown />}
                </button>
              );
            })()}

            <div className="cm-submit-row">
              <span
                className={`cm-cnt ${commentText.trim().length >= 10 ? 'ready' : ''}`}
                aria-live="polite"
              >
                {commentText.length}/300
              </span>
              <button
                type="submit"
                className="btn btn-p cm-send"
                disabled={submittingComment || commentText.trim().length < 10}
              >
                <Send />
                <span>{submittingComment ? 'Đang đăng…' : 'Đăng'}</span>
              </button>
            </div>
          </div>
        </form>
        <p className="cm-privacy">Không ghi số tài khoản, CCCD hay mã OTP.</p>

        {comments.length >= 2 && (
          <div className="cm-sort" role="tablist" aria-label="Sắp xếp bình luận">
            <button
              type="button"
              role="tab"
              aria-selected={sortMode === 'new'}
              onClick={() => setSortMode('new')}
            >
              Mới nhất
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sortMode === 'top'}
              onClick={() => setSortMode('top')}
            >
              Hữu ích nhất
            </button>
          </div>
        )}

        {loadingComments ? (
          <div className="empty">Đang tải bình luận…</div>
        ) : visibleComments.length === 0 ? (
          <div className="cm-empty">
            <span className="ic">
              <MessagesSquare />
            </span>
            <b>Chưa có bình luận nào</b>
            Bạn là người đầu tiên chia sẻ, mọi người sẽ cảnh giác hơn.
          </div>
        ) : (
          <>
            <div className="cm-list">
              {visibleComments.map((c) => {
                const isOwn = currentUid === c.authorId;
                const liked = Boolean(likedIds[c.id]);
                const flagged = Boolean(flaggedIds[c.id]);
                const ct = c.category !== 'none' ? SCAM_CATEGORIES[c.category] : null;
                return (
                  <article key={c.id} className={`cm ${flagged ? 'flagged' : ''}`}>
                    <span
                      className="cm-av"
                      style={{ '--h': cmHue(c.authorName) } as React.CSSProperties}
                    >
                      {c.authorName.charAt(0).toUpperCase()}
                    </span>

                    <div className="cm-body">
                      <div className="cm-head">
                        <div className="cm-who">
                          <b>{c.authorName}</b>
                          {isOwn && <span className="cm-me">Của bạn</span>}
                          {c.verified && (
                            <ContributorVerifiedBadge title="Người đóng góp được CheckSố xác minh" />
                          )}
                          <div className="cm-meta">
                            {c.location && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                <MapPin style={{ width: 12, height: 12 }} />
                                {c.location}
                              </span>
                            )}
                            <span>{timeAgoVi(c.createdAtMs)}</span>
                          </div>
                        </div>

                        {isOwn ? (
                          <button
                            type="button"
                            className="cm-ico"
                            aria-label="Xóa bình luận"
                            onClick={() => onDeleteComment(c.id)}
                          >
                            <Trash2 />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="cm-ico"
                            disabled={flagged}
                            aria-label="Báo cáo bình luận"
                            onClick={async () => {
                              await onFlagComment(c.id);
                              setFlaggedIds((prev) => ({ ...prev, [c.id]: true }));
                            }}
                          >
                            <Flag />
                          </button>
                        )}
                      </div>

                      {(ct || c.lostMoney) && (
                        <div className="cm-tags">
                          {ct && (
                            <span
                              className="cm-tag"
                              style={{ '--c': CAT_TONE[c.category as ScamCategoryKey] } as React.CSSProperties}
                            >
                              <CategoryBadgeIcon
                                category={c.category}
                                fallback={getCatIcon(c.category as ScamCategoryKey)}
                              />
                              {ct.label}
                            </span>
                          )}
                          {c.lostMoney && (
                            <span className="cm-tag loss">
                              <Banknote />
                              Đã mất tiền
                            </span>
                          )}
                        </div>
                      )}

                      <p>{c.content}</p>

                      <div className="cm-act">
                        <button
                          type="button"
                          className={`cm-btn ${liked ? 'on' : ''}`}
                          aria-pressed={liked}
                          onClick={async () => {
                            await onToggleLike(c.id, liked);
                            setLikedIds((prev) => ({ ...prev, [c.id]: !liked }));
                          }}
                        >
                          <ThumbsUp />
                          Hữu ích
                          {c.likesCount > 0 && <span className="n">{c.likesCount}</span>}
                        </button>

                        <button
                          type="button"
                          className="cm-btn ghost"
                          onClick={() => setReplyOpenId(replyOpenId === c.id ? null : c.id)}
                        >
                          <CornerDownRight />
                          Trả lời
                          {c.replies.length > 0 && <span className="n">{c.replies.length}</span>}
                        </button>
                      </div>

                      {c.replies.length > 0 && (
                        <div className="cm-reps">
                          {c.replies.map((rep) => (
                            <div key={rep.id} className="cm-rep">
                              <span
                                className="cm-av sm"
                                style={{ '--h': cmHue(rep.authorName) } as React.CSSProperties}
                              >
                                {rep.authorName.charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <b>{rep.authorName}</b>
                                <span className="t">{timeAgoVi(rep.createdAtMs)}</span>
                                <p>{rep.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyOpenId === c.id && (
                        <form
                          className="cm-rf"
                          onSubmit={(e) => handleReplySubmit(e, c.id)}
                        >
                          <input
                            type="text"
                            className="inp"
                            maxLength={200}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Viết phản hồi…"
                          />
                          <button type="submit" className="btn btn-p" aria-label="Gửi phản hồi">
                            <Send />
                          </button>
                        </form>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {sortedComments.length > 3 && (
              <button
                type="button"
                className="cm-more"
                onClick={() => setShowAllComments(!showAllComments)}
              >
                {showAllComments ? (
                  <>
                    Thu gọn <ChevronUp style={{ width: 16, height: 16 }} />
                  </>
                ) : (
                  <>
                    Xem thêm {sortedComments.length - 3} bình luận{' '}
                    <ChevronDown style={{ width: 16, height: 16 }} />
                  </>
                )}
              </button>
            )}
          </>
        )}
      </section>

      {/* Subtle Legal Disclaimer */}
      <div className="lw-foot res-foot">
        <LegalInfoIcon />
        <span>
          Điểm rủi ro tổng hợp tự động từ phản ánh cộng đồng và đầu số kỹ thuật, chỉ mang tính tham khảo. Xem{' '}
          <LegalChip id="terms" label="Điều khoản sử dụng" onPeek={onPeekLegal} subtle /> và{' '}
          <LegalChip id="privacy" label="Chính sách bảo mật" onPeek={onPeekLegal} subtle />.
        </span>
      </div>
      </div>
    </div>
  );
};
