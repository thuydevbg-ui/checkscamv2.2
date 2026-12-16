import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowUp,
  BellRing,
  BookOpen,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Eye,
  FileText,
  Gavel,
  Globe,
  HeartHandshake,
  IdCard,
  Info,
  KeyRound,
  Landmark,
  Lightbulb,
  Link2,
  ListChecks,
  Megaphone,
  MessageSquare,
  Package,
  Phone,
  PhoneCall,
  PhoneOff,
  Scale,
  Scissors,
  Search,
  Share2,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  TriangleAlert,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  getLawById,
  getLawShortName,
  LAWS,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
  QUICK_LAW_MAP,
  QUICK_LEGAL_SUMMARIES,
  SAFETY_TIPS_22,
  SCAM_HELP_STEPS,
  TERMS_SECTIONS,
  TERMS_SUMMARY,
  TIP_CATEGORIES,
  type LawItem,
  type LegalDocSection,
  type TipCategoryKey,
} from '../data/legalAndTipsData';
import type { ViewName } from '../types';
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
} from '../utils/legalAndTipsUtils';
import { LegalInfoIcon } from './TelecomBadges';

export const GOV_EMBLEM_SRC = '/assets/aistudio/image_cf10834f.png';
export const POLICE_EMBLEM_SRC = '/assets/aistudio/image_93ab1190.png';

const TIPS_SAVED_LS_KEY = 'checkso_tips_saved_v1';
const TIP_CATEGORY_ORDER: TipCategoryKey[] = ['call', 'sms', 'bank', 'net', 'shop', 'fam'];

function readSavedTips(): number[] {
  try {
    const raw = localStorage.getItem(TIPS_SAVED_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function buildDefaultCollapsedMap(sections: LegalDocSection[]): Record<number, boolean> {
  const map: Record<number, boolean> = {};
  sections.forEach((_, idx) => {
    map[idx + 1] = idx > 0;
  });
  return map;
}

function OfficialSeal({
  kind,
  size = 'md',
  className,
}: {
  kind: 'gov' | 'police';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = kind === 'gov' ? GOV_EMBLEM_SRC : POLICE_EMBLEM_SRC;
  const alt =
    kind === 'gov'
      ? 'Quốc huy nước Cộng hòa xã hội chủ nghĩa Việt Nam'
      : 'Công an hiệu Công an nhân dân Việt Nam';

  return (
    <span
      className={`lw-seal lw-seal-${size} lw-seal-${kind}${className ? ` ${className}` : ''}`}
      title={alt}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setFailed(true)}
        />
      ) : kind === 'gov' ? (
        <Landmark aria-hidden="true" />
      ) : (
        <ShieldAlert aria-hidden="true" />
      )}
    </span>
  );
}

export function DynamicTipIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'phone-off':
      return <PhoneOff className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'link':
      return <Link2 className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'triangle-alert':
      return <TriangleAlert className={className} />;
    case 'key-round':
      return <KeyRound className={className} />;
    case 'shield-ban':
      return <ShieldBan className={className} />;
    case 'bell-ring':
      return <BellRing className={className} />;
    case 'app-window':
      return <AppWindow className={className} />;
    case 'id-card':
      return <IdCard className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'package':
      return <Package className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'users':
    case 'baby':
      return <Users className={className} />;
    case 'phone-call':
      return <PhoneCall className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'message-square':
      return <MessageSquare className={className} />;
    case 'phone':
      return <Phone className={className} />;
    default:
      return <Lightbulb className={className} />;
  }
}

function LawBadge({ law, size = 'md' }: { law: LawItem; size?: 'md' | 'lg' }) {
  if (law.kind !== 'hs') {
    return (
      <span
        className={`lw-bd lw-bd-seal${size === 'lg' ? ' lw-bd-lg' : ''}`}
        style={{ '--tc': law.tc } as React.CSSProperties}
      >
        <OfficialSeal kind="gov" size="sm" />
      </span>
    );
  }
  const wide = (law.no || '').length > 4;
  return (
    <span
      className={`lw-bd${wide ? ' w' : ''}${size === 'lg' ? ' lw-bd-lg' : ''}`}
      style={{ '--tc': law.tc } as React.CSSProperties}
    >
      <small>ĐIỀU</small>
      <b>{law.no}</b>
    </span>
  );
}

export function LegalChip({
  id,
  label,
  onPeek,
  subtle,
}: {
  id: string;
  label: string;
  onPeek: (id: string) => void;
  subtle?: boolean;
}) {
  const isDoc = id === 'terms' || id === 'privacy';
  return (
    <button
      type="button"
      className="lw-ref"
      onClick={() => onPeek(id)}
      style={
        subtle
          ? {
              background: 'none',
              padding: '0 2px',
              textDecoration: 'underline',
              textUnderlineOffset: 2,
              fontWeight: 600,
            }
          : undefined
      }
    >
      {isDoc ? <FileText /> : <Scale />}
      {label}
    </button>
  );
}

export function LegalHintBanner({
  children,
  inForm,
}: {
  children: React.ReactNode;
  inForm?: boolean;
}) {
  return (
    <div className={`lw-hint${inForm ? ' in-form' : ''}`}>
      <LegalInfoIcon />
      <p>{children}</p>
    </div>
  );
}

export function LegalPeekModal({
  peekId,
  onClose,
  onOpenLaw,
  onNavigate,
}: {
  peekId: string | null;
  onClose: () => void;
  onOpenLaw: (lawId: string) => void;
  onNavigate: (view: ViewName) => void;
}) {
  if (!peekId) return null;
  const law = getLawById(peekId);
  const docSum =
    peekId === 'terms' || peekId === 'privacy' ? QUICK_LEGAL_SUMMARIES[peekId] : null;
  if (!law && !docSum) return null;

  return (
    <div className="sheet-bg" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet au-sheet lw-peek" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />

        {law ? (
          <>
            <div className="lw-pk-h">
              <LawBadge law={law} size="lg" />
              <div>
                <b>{getLawShortName(law)}</b>
                <small>{law.src}</small>
              </div>
            </div>
            <p className="lw-pk-g">{law.gist}</p>
            {law.tiers.length > 0 ? (
              <div className="lw-pk-ts">
                {law.tiers.map((t) => (
                  <div
                    key={t.k}
                    className="lw-pk-t"
                    style={{ '--tc': t.lv } as React.CSSProperties}
                  >
                    <span>{t.k}</span>
                    <b>{t.p}</b>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="lw-ul">
                {(law.points || []).slice(0, 3).map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            )}
          </>
        ) : docSum ? (
          <>
            <div className="lw-pk-h">
              <OfficialSeal kind={docSum.id === 'terms' ? 'gov' : 'police'} size="md" />
              <div>
                <b>{docSum.title}</b>
                <small>{docSum.subtitle}</small>
              </div>
            </div>
            <ul className="lw-ul">
              {docSum.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </>
        ) : null}

        <div className="lw-pk-b">
          <button
            type="button"
            className="btn btn-p"
            onClick={() => {
              onClose();
              if (law) {
                onOpenLaw(law.id);
              } else if (peekId === 'terms' || peekId === 'privacy') {
                onNavigate(peekId);
              }
            }}
          >
            {law ? 'Xem chi tiết' : 'Đọc đầy đủ'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   1. TIPS VIEW — Mẹo an toàn (Compact grouped list app layout)
   ========================================================================== */

export function TipsView({
  onBack,
  onNavigate,
  onToast,
}: {
  onBack: () => void;
  onNavigate?: (view: ViewName) => void;
  onToast?: (msg: string) => void;
}) {
  const [filterCat, setFilterCat] = useState<'all' | TipCategoryKey>('all');
  const [query, setQuery] = useState('');
  const [savedIndices, setSavedIndices] = useState<number[]>(() => readSavedTips());

  useEffect(() => {
    try {
      localStorage.setItem(TIPS_SAVED_LS_KEY, JSON.stringify(savedIndices));
    } catch {
      // ignore quota error
    }
  }, [savedIndices]);

  const counts = useMemo(() => getTipCategoryCounts(SAFETY_TIPS_22), []);
  const visibleTips = useMemo(
    () => filterSafetyTips(SAFETY_TIPS_22, filterCat, query),
    [filterCat, query]
  );
  const groupedTips = useMemo(
    () => groupTipsByCategory(visibleTips, TIP_CATEGORY_ORDER),
    [visibleTips]
  );
  const progress = useMemo(
    () => computeTipProgress(savedIndices, SAFETY_TIPS_22.length),
    [savedIndices]
  );

  const isAllUngrouped = filterCat === 'all' && query.trim().length === 0;

  const toggleRememberTip = (idx: number) => {
    setSavedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const handleCopyTip = async (tipIndex: number) => {
    const tip = SAFETY_TIPS_22[tipIndex];
    if (!tip) return;
    const catLabel = TIP_CATEGORIES[tip.cat].label;
    const payload = formatTipShareText(tip, catLabel);
    try {
      await navigator.clipboard.writeText(payload);
      onToast?.('Đã sao chép mẹo để gửi cho người thân.');
    } catch {
      onToast?.('Không thể truy cập clipboard tự động.');
    }
  };

  const renderTipRow = ({
    tip,
    index,
    tipNumber,
  }: {
    tip: (typeof SAFETY_TIPS_22)[number];
    index: number;
    tipNumber: number;
  }) => {
    const catMeta = TIP_CATEGORIES[tip.cat];
    const isSaved = savedIndices.includes(index);
    return (
      <article
        key={tipNumber}
        className={`lw-tip-row${isSaved ? ' is-saved' : ''}`}
        style={{ '--c': catMeta.color } as React.CSSProperties}
      >
        <span className="lw-ic">
          <DynamicTipIcon name={tip.icon} />
        </span>

        <div className="lw-tip-body">
          <h3>
            <span className="lw-tip-idx">{String(tipNumber).padStart(2, '0')}</span>
            {tip.title}
          </h3>
          <p>{tip.desc}</p>
        </div>

        <div className="lw-tip-acts">
          <button
            type="button"
            className="lw-act-btn"
            aria-label={`Sao chép mẹo gửi người thân: ${tip.title}`}
            title="Sao chép gửi người thân"
            onClick={() => handleCopyTip(index)}
          >
            <Share2 />
          </button>
          <button
            type="button"
            className={`lw-act-btn lw-check-btn${isSaved ? ' on' : ''}`}
            aria-pressed={isSaved}
            aria-label={
              isSaved ? `Bỏ đánh dấu đã nhớ: ${tip.title}` : `Đánh dấu đã nhớ: ${tip.title}`
            }
            title={isSaved ? 'Đã nhớ' : 'Đánh dấu đã nhớ'}
            onClick={() => toggleRememberTip(index)}
          >
            <Check />
          </button>
        </div>
      </article>
    );
  };

  return (
    <>
      <header className="lw-hero lw-hero-tips" id="lwTop">
        <div className="lw-hr">
          <span className="lw-hi">
            <Lightbulb />
          </span>
          <div className="lw-ht-wrap">
            <div className="lw-doc-kicker">Cẩm nang an toàn · CheckSố</div>
            <h1 className="lw-ht">Mẹo an toàn</h1>
          </div>
          <OfficialSeal kind="police" size="sm" className="lw-hero-seal" />
        </div>
        <p className="lw-hero-sub">
          {SAFETY_TIPS_22.length} nguyên tắc thực tế giúp nhận diện sớm bẫy cuộc gọi, tin nhắn và
          mạng xã hội.
        </p>

        <div className="lw-hero-band lw-hero-prog">
          <div className="lw-tip-prog-top">
            <span>Tiến độ ghi nhớ</span>
            <strong className="font-num">
              {progress.count}/{progress.total} mẹo ({progress.percent}%)
            </strong>
          </div>
          <div
            className="lw-prog-track"
            role="progressbar"
            aria-label="Tiến độ ghi nhớ mẹo an toàn"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.count}
          >
            <span className="lw-prog-fill" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
      </header>

      <div className="lw-search-wrap">
        <Search className="lw-search-ic" aria-hidden="true" />
        <input
          type="search"
          className="lw-search-inp"
          placeholder="Tìm mẹo (VD: OTP, công an, link...)"
          aria-label="Tìm kiếm mẹo an toàn"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="lw-search-clr"
            onClick={() => setQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <X />
          </button>
        )}
      </div>

      <div className="lw-chips" role="group" aria-label="Lọc mẹo theo nhóm">
        <button
          type="button"
          className="lw-chip"
          aria-pressed={filterCat === 'all'}
          onClick={() => setFilterCat('all')}
        >
          Tất cả <span className="lw-chip-num">{counts.all}</span>
        </button>
        {TIP_CATEGORY_ORDER.map((key) => {
          const meta = TIP_CATEGORIES[key];
          return (
            <button
              key={key}
              type="button"
              className="lw-chip"
              aria-pressed={filterCat === key}
              onClick={() => setFilterCat(key)}
            >
              <DynamicTipIcon name={meta.icon} />
              {meta.label} <span className="lw-chip-num">{counts[key]}</span>
            </button>
          );
        })}
      </div>

      {visibleTips.length === 0 ? (
        <section className="card lw-empty-box">
          <Search />
          <b>Không tìm thấy mẹo phù hợp</b>
          <p>Thử từ khóa khác như “OTP”, “ngân hàng”, “link” hoặc xem toàn bộ 22 mẹo.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setFilterCat('all');
              setQuery('');
            }}
          >
            Xem tất cả mẹo
          </button>
        </section>
      ) : isAllUngrouped ? (
        groupedTips.map((group) => (
          <React.Fragment key={group.category}>
            <div className="lw-h">
              <h2>{TIP_CATEGORIES[group.category].label}</h2>
              <span>{group.items.length} mẹo</span>
            </div>
            <section className="card lw-grp">{group.items.map(renderTipRow)}</section>
          </React.Fragment>
        ))
      ) : (
        <>
          <div className="lw-h">
            <h2>
              {filterCat === 'all' ? 'Kết quả tìm kiếm' : TIP_CATEGORIES[filterCat].label}
            </h2>
            <span>{visibleTips.length} mẹo</span>
          </div>
          <section className="card lw-grp">{visibleTips.map(renderTipRow)}</section>
        </>
      )}

      <section className="card rule3 lw-rule3-pro">
        <div className="r3-h">
          <b>Quy tắc 3 KHÔNG</b>
          <span>Nhớ vững 3 nguyên tắc vàng này để tránh hầu hết bẫy lừa đảo</span>
        </div>
        <div className="r3">
          <div>
            <KeyRound />
            <strong>01 · Không OTP</strong>
            <small>Không ai được phép hỏi mã OTP</small>
          </div>
          <div>
            <Landmark />
            <strong>02 · Không chuyển</strong>
            <small>Không có tài khoản tạm để xác minh</small>
          </div>
          <div>
            <AppWindow />
            <strong>03 · Không app lạ</strong>
            <small>Không cài file .apk từ link gửi tới</small>
          </div>
        </div>
        {onNavigate && (
          <div className="lw-rule3-actions">
            <button
              type="button"
              className="lw-rule3-btn"
              onClick={() => onNavigate('law')}
            >
              <Scale />
              <span>Xem khung pháp luật xử lý</span>
              <ChevronRight className="lw-rule3-arr" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </>
  );
}

/* ==========================================================================
   2. LAW HUB VIEW — Pháp luật về lừa đảo
   ========================================================================== */

export function LawHubView({
  onBack,
  onOpenLaw,
  onNavigate,
}: {
  onBack: () => void;
  onOpenLaw: (id: string) => void;
  onNavigate: (view: ViewName) => void;
}) {
  const [kindFilter, setKindFilter] = useState<'all' | 'hs' | 'vb'>('all');
  const [query, setQuery] = useState('');

  const allHsLaws = useMemo(() => LAWS.filter((l) => l.kind === 'hs'), []);
  const allVbLaws = useMemo(() => LAWS.filter((l) => l.kind === 'vb'), []);

  const filteredLaws = useMemo(
    () => filterLaws(LAWS, kindFilter, query),
    [kindFilter, query]
  );
  const hsLaws = useMemo(
    () => filteredLaws.filter((l) => l.kind === 'hs'),
    [filteredLaws]
  );
  const vbLaws = useMemo(
    () => filteredLaws.filter((l) => l.kind === 'vb'),
    [filteredLaws]
  );

  const isFiltering = kindFilter !== 'all' || query.trim().length > 0;

  return (
    <>
      <header className="lw-hero lw-hero-doc" id="lwTop">
        <div className="lw-hr">
          <span className="lw-hi">
            <Scale />
          </span>
          <div className="lw-ht-wrap">
            <div className="lw-doc-kicker">Tra cứu quy định · Việt Nam</div>
            <h1 className="lw-ht">Pháp luật về lừa đảo</h1>
          </div>
          <OfficialSeal kind="gov" size="sm" className="lw-hero-seal" />
        </div>
        <p className="lw-hero-sub">
          Điều luật hình sự, văn bản bảo vệ dữ liệu và 6 bước xử lý khẩn cấp khi gặp lừa đảo.
        </p>

        <div className="lw-hero-band lw-hero-stats">
          <div>
            <b>{allHsLaws.length}</b>
            <span>Điều luật</span>
          </div>
          <div>
            <b>{allVbLaws.length}</b>
            <span>Văn bản NN</span>
          </div>
          <div>
            <b>{SCAM_HELP_STEPS.length}</b>
            <span>Bước xử lý</span>
          </div>
        </div>
      </header>

      <a className="lw-sos" href="tel:113">
        <OfficialSeal kind="police" size="md" />
        <span className="lw-sos-copy">
          <b>Đang bị lừa hoặc bị đe dọa?</b>
          <span className="s">Gọi Cảnh sát 113 rồi làm theo 6 bước bảo vệ bên dưới.</span>
        </span>
        <span className="lw-go">
          <PhoneCall aria-hidden="true" />
          Gọi 113
        </span>
      </a>

      <div className="lw-search-wrap">
        <Search className="lw-search-ic" aria-hidden="true" />
        <input
          type="search"
          className="lw-search-inp"
          placeholder="Tìm điều luật (VD: 174, OTP...)"
          aria-label="Tìm kiếm điều luật và hành vi vi phạm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="lw-search-clr"
            onClick={() => setQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <X />
          </button>
        )}
      </div>

      <div className="seg" role="tablist" aria-label="Phân loại văn bản pháp luật">
        <button
          type="button"
          role="tab"
          aria-selected={kindFilter === 'all'}
          onClick={() => setKindFilter('all')}
        >
          Tất cả ({LAWS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={kindFilter === 'hs'}
          onClick={() => setKindFilter('hs')}
        >
          Hình sự ({allHsLaws.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={kindFilter === 'vb'}
          onClick={() => setKindFilter('vb')}
        >
          Văn bản NN ({allVbLaws.length})
        </button>
      </div>

      {!isFiltering && (
        <>
          <div className="lw-h">
            <h2>Tra nhanh theo hành vi</h2>
            <span>{QUICK_LAW_MAP.length} tình huống</span>
          </div>
          <section className="card lw-grp">
            {QUICK_LAW_MAP.map((q) => (
              <button
                key={q.lawId}
                type="button"
                className="lw-q"
                onClick={() => onOpenLaw(q.lawId)}
              >
                <span className="lw-q-ic">
                  <DynamicTipIcon name={q.icon} />
                </span>
                <span className="lw-q-tx">{q.text}</span>
                <em>{q.badge}</em>
              </button>
            ))}
          </section>
        </>
      )}

      {filteredLaws.length === 0 ? (
        <section className="card lw-empty-box">
          <Scale />
          <b>Không tìm thấy quy định phù hợp</b>
          <p>Thử tìm theo số điều (174, 290, 324) hoặc từ khóa như “tài khoản”, “dữ liệu”.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setKindFilter('all');
              setQuery('');
            }}
          >
            Hiện tất cả văn bản
          </button>
        </section>
      ) : (
        <>
          {hsLaws.length > 0 && (
            <>
              <div className="lw-h">
                <h2>Bộ luật Hình sự</h2>
                <span>{hsLaws.length} điều</span>
              </div>
              <section className="card lw-grp">
                {hsLaws.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className="lw-li"
                    style={{ '--tc': l.tc } as React.CSSProperties}
                    onClick={() => onOpenLaw(l.id)}
                  >
                    <LawBadge law={l} />
                    <span className="lw-t">
                      <b>{getLawShortName(l)}</b>
                      <span className="lw-mx">
                        <Gavel />
                        {l.max}
                      </span>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </section>
            </>
          )}

          {vbLaws.length > 0 && (
            <>
              <div className="lw-h">
                <h2>Văn bản Chính phủ &amp; Quốc hội</h2>
                <span>{vbLaws.length} văn bản</span>
              </div>
              <section className="card lw-grp">
                {vbLaws.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className="lw-li"
                    style={{ '--tc': l.tc } as React.CSSProperties}
                    onClick={() => onOpenLaw(l.id)}
                  >
                    <LawBadge law={l} />
                    <span className="lw-t">
                      <b>{getLawShortName(l)}</b>
                      <span className="lw-mx">
                        <Gavel />
                        {l.max}
                      </span>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </section>
            </>
          )}
        </>
      )}

      <div className="lw-h">
        <h2>Lỡ bị lừa thì làm gì?</h2>
        <span>{SCAM_HELP_STEPS.length} bước</span>
      </div>
      <section className="card lw-c">
        <ol className="lw-steps">
          {SCAM_HELP_STEPS.map((st, idx) => (
            <li key={idx}>
              <i>{idx + 1}</i>
              <div>
                <b>{st.title}</b>
                <p>{st.desc}</p>
                {idx === 3 && (
                  <a href="tel:113" className="lw-step-act danger">
                    <PhoneCall />
                    Gọi khẩn cấp 113
                  </a>
                )}
                {idx === 5 && (
                  <button
                    type="button"
                    className="lw-step-act"
                    onClick={() => onNavigate('report')}
                  >
                    <Megaphone />
                    Báo cáo số lừa đảo ngay
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="lw-h">
        <h2>Liên quan</h2>
      </div>
      <section className="card lw-grp">
        <button type="button" className="lw-row" onClick={() => onNavigate('terms')}>
          <OfficialSeal kind="gov" size="md" />
          <span className="t">
            <b>Điều khoản sử dụng</b>
            <div className="muted mini">Quyền, nghĩa vụ và quy định pháp lý</div>
          </span>
          <ChevronRight />
        </button>
        <button type="button" className="lw-row" onClick={() => onNavigate('privacy')}>
          <OfficialSeal kind="police" size="md" />
          <span className="t">
            <b>Chính sách bảo mật</b>
            <div className="muted mini">Bảo vệ dữ liệu cá nhân &amp; quyền công dân</div>
          </span>
          <ChevronRight />
        </button>
        <button type="button" className="lw-row" onClick={() => onNavigate('tips')}>
          <span className="av brand">
            <Lightbulb />
          </span>
          <span className="t">
            <b>{SAFETY_TIPS_22.length} mẹo an toàn thực chiến</b>
            <div className="muted mini">Nhận diện bẫy cuộc gọi, OTP và link giả</div>
          </span>
          <ChevronRight />
        </button>
      </section>

      <p className="lw-fine">
        <Info />
        <span>
          Thông tin chỉ mang tính tham khảo, không thay thế kết luận của cơ quan có thẩm quyền.
        </span>
      </p>
    </>
  );
}

/* ==========================================================================
   3. LAW DETAIL VIEW — Chi tiết điều luật
   ========================================================================== */

export function LawDetailView({
  lawId,
  onBack,
  onOpenLaw,
  onNavigate,
  onToast,
}: {
  lawId: string;
  onBack: () => void;
  onOpenLaw: (id: string) => void;
  onNavigate?: (view: ViewName) => void;
  onToast?: (msg: string) => void;
}) {
  const law = getLawById(lawId) || LAWS[0];

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatLawShareText(law));
      onToast?.('Đã sao chép tóm tắt quy định pháp luật.');
    } catch {
      onToast?.('Không thể truy cập clipboard tự động.');
    }
  };

  return (
    <>
      <div className="lw-topbar-row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="lw-copy-pill" onClick={handleCopySummary}>
          <Copy />
          Sao chép tóm tắt
        </button>
      </div>

      <section
        className="card lw-c lw-dh"
        style={{ '--tc': law.tc } as React.CSSProperties}
      >
        <div className="lw-top">
          <LawBadge law={law} size="lg" />
          <div className="lw-dh-title">
            <h2>{law.name}</h2>
            <p className="lw-src">{law.src}</p>
          </div>
        </div>
        <p className="lw-gist">{law.gist}</p>
        <div className="lw-facts">
          <div>
            <small>{law.kind === 'hs' ? 'Mức cao nhất' : 'Nội dung'}</small>
            <b>{law.max}</b>
          </div>
          <div className="n">
            <small>Loại văn bản</small>
            <b>{law.kind === 'hs' ? 'Bộ luật Hình sự' : 'Văn bản Nhà nước'}</b>
          </div>
        </div>
      </section>

      {law.acts.length > 0 && (
        <section className="card lw-c">
          <h3>
            <Eye />
            Hành vi thường gặp
          </h3>
          <ul className="lw-ul">
            {law.acts.map((act, i) => (
              <li key={i}>{act}</li>
            ))}
          </ul>
        </section>
      )}

      {law.tiers.length > 0 && (
        <section className="card lw-c">
          <h3>
            <Scale />
            Khung hình phạt ({law.tiers.length} mức)
          </h3>
          <div className="lw-tier-list">
            {law.tiers.map((tier, idx) => {
              const weight = getPenaltyTierWeight(idx, law.tiers.length);
              return (
                <div
                  key={tier.k}
                  className="lw-tier lw-tier-stacked"
                  style={{ '--tc': tier.lv } as React.CSSProperties}
                >
                  <div className="lw-tier-top">
                    <span className="lw-kb">{tier.k}</span>
                    <div className="lw-tier-meter" aria-hidden="true">
                      <span style={{ width: `${weight}%` }} />
                    </div>
                  </div>
                  <span className="lw-p">{tier.p}</span>
                  <span className="lw-w">{tier.w}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {law.points && law.points.length > 0 && (
        <section className="card lw-c">
          <h3>
            <ListChecks />
            Nội dung chính
          </h3>
          <ul className="lw-ul">
            {law.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </section>
      )}

      {law.extra && (
        <section className="card lw-c">
          <h3>
            <TriangleAlert />
            {law.kind === 'hs' ? 'Hình phạt bổ sung, lưu ý' : 'Lưu ý'}
          </h3>
          <p>{law.extra}</p>
        </section>
      )}

      {law.age && (
        <section className="card lw-c">
          <h3>
            <UserRound />
            Độ tuổi chịu trách nhiệm
          </h3>
          <p>{law.age}</p>
        </section>
      )}

      {law.tip && (
        <div className="lw-note">
          <Lightbulb />
          <span>{law.tip}</span>
        </div>
      )}

      {law.kind === 'hs' && (
        <a className="lw-sos" href="tel:113">
          <OfficialSeal kind="police" size="md" />
          <span className="lw-sos-copy">
            <b>Cần trình báo hành vi có dấu hiệu phạm tội?</b>
            <span className="s">Liên hệ Cảnh sát 113 hoặc Công an nơi gần nhất.</span>
          </span>
          <span className="lw-go">
            <PhoneCall aria-hidden="true" />
            Gọi 113
          </span>
        </a>
      )}

      {law.rel.length > 0 && (
        <>
          <div className="lw-h">
            <h2>Quy định liên quan</h2>
          </div>
          <div className="lw-rel">
            {law.rel.map((rid) => {
              const target = getLawById(rid);
              if (!target) return null;
              return (
                <button key={rid} type="button" onClick={() => onOpenLaw(rid)}>
                  <Scale className="lw-rel-ic" aria-hidden="true" />
                  <span>
                    {target.kind === 'hs'
                      ? `Điều ${target.no}`
                      : getLawShortName(target).replace(
                          'Luật Bảo vệ dữ liệu cá nhân 2025',
                          'Luật BVDLCN 2025'
                        )}
                  </span>
                  <ChevronRight className="lw-rel-arr" aria-hidden="true" />
                </button>
              );
            })}
            {onNavigate && (
              <button type="button" onClick={() => onNavigate('tips')}>
                <Lightbulb className="lw-rel-ic" aria-hidden="true" />
                <span>Xem mẹo phòng tránh</span>
                <ChevronRight className="lw-rel-arr" aria-hidden="true" />
              </button>
            )}
          </div>
        </>
      )}

      <p className="lw-fine">
        <Info />
        <span>
          Thông tin chỉ mang tính tham khảo, không phải tư vấn pháp lý. Hãy đối chiếu văn bản gốc
          khi cần.
        </span>
      </p>
    </>
  );
}

/* ==========================================================================
   4. TERMS & PRIVACY VIEW — Điều khoản sử dụng & Chính sách bảo mật
   ========================================================================== */

export function TermsAndPrivacyView({
  mode,
  onBack,
  onSwitchMode,
  onWipeLocalData,
  onOpenLawHub,
  onNavigate,
}: {
  mode: 'terms' | 'privacy';
  onBack: () => void;
  onSwitchMode?: (mode: 'terms' | 'privacy') => void;
  onWipeLocalData: () => void;
  onOpenLawHub?: () => void;
  onNavigate?: (view: ViewName) => void;
}) {
  const isTerms = mode === 'terms';
  const sections = isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS;
  const summary = isTerms ? TERMS_SUMMARY : PRIVACY_SUMMARY;

  const [confirmWipe, setConfirmWipe] = useState(false);
  const [activeSec, setActiveSec] = useState(0);
  const [query, setQuery] = useState('');
  const [collapsedMap, setCollapsedMap] = useState<Record<number, boolean>>(() =>
    buildDefaultCollapsedMap(sections)
  );
  const tocRef = useRef<HTMLElement | null>(null);

  const title = isTerms ? 'Điều khoản sử dụng' : 'Chính sách bảo mật';
  const sub = isTerms
    ? 'Quy định minh bạch về quyền, trách nhiệm và chuẩn mực cộng đồng trên CheckSố.'
    : 'Cam kết xử lý dữ liệu an toàn, tôn trọng quyền riêng tư công dân theo luật định.';
  const prefix = isTerms ? 'tm' : 'pv';

  const visibleSections = useMemo(
    () => filterLegalSections(sections, query),
    [sections, query]
  );
  const hasQuery = query.trim().length > 0;

  // Reset state cleanly when switching between Terms and Privacy
  useEffect(() => {
    setActiveSec(0);
    setQuery('');
    setCollapsedMap(buildDefaultCollapsedMap(isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS));
  }, [mode, isTerms]);

  // Scroll-spy for TOC active item
  useEffect(() => {
    if (visibleSections.length === 0) return;
    const ids = visibleSections.map((v) => `${prefix}-${v.sectionNumber}`);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const id = visible[0].target.id;
          const num = Number(id.split('-')[1]);
          if (!Number.isNaN(num)) setActiveSec(num - 1);
        }
      },
      { rootMargin: '-22% 0px -65% 0px', threshold: 0 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [prefix, visibleSections]);

  useEffect(() => {
    const toc = tocRef.current;
    if (!toc) return;
    const activeBtn = toc.querySelector<HTMLButtonElement>('button.on');
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeSec]);

  const scrollToId = (id: string, idx?: number) => {
    if (typeof idx === 'number') {
      setActiveSec(idx);
      setCollapsedMap((prev) => ({ ...prev, [idx + 1]: false }));
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const anyCollapsed =
    visibleSections.length > 0 &&
    visibleSections.some((s) => Boolean(collapsedMap[s.sectionNumber]));

  const toggleAllSections = () => {
    if (anyCollapsed) {
      const expanded: Record<number, boolean> = {};
      visibleSections.forEach((s) => {
        expanded[s.sectionNumber] = false;
      });
      setCollapsedMap(expanded);
    } else {
      const collapsed: Record<number, boolean> = {};
      visibleSections.forEach((s) => {
        collapsed[s.sectionNumber] = true;
      });
      setCollapsedMap(collapsed);
    }
  };

  return (
    <>
      {onSwitchMode && (
        <div className="seg" role="tablist" aria-label="Chuyển văn bản pháp lý">
          <button
            type="button"
            role="tab"
            aria-selected={isTerms}
            onClick={() => onSwitchMode('terms')}
          >
            Điều khoản sử dụng
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isTerms}
            onClick={() => onSwitchMode('privacy')}
          >
            Chính sách bảo mật
          </button>
        </div>
      )}

      <header className="lw-hero lw-hero-doc" id={`${prefix}-top`}>
        <div className="lw-hr">
          <span className="lw-hi">{isTerms ? <FileText /> : <ShieldCheck />}</span>
          <div className="lw-ht-wrap">
            <div className="lw-doc-kicker">
              {isTerms ? 'Văn bản quy định · CheckSố' : 'Chính sách dữ liệu · CheckSố'}
            </div>
            <h1 className="lw-ht">{title}</h1>
          </div>
          <OfficialSeal
            kind={isTerms ? 'gov' : 'police'}
            size="sm"
            className="lw-hero-seal"
          />
        </div>
        <p className="lw-hero-sub">{sub}</p>

        <div className="lw-hero-band lw-hero-stats">
          <div>
            <b>12/2026</b>
            <span>Cập nhật</span>
          </div>
          <div>
            <b>{sections.length} mục</b>
            <span>Nội dung</span>
          </div>
          <div>
            <b>~{isTerms ? '4' : '3'} phút</b>
            <span>Thời gian đọc</span>
          </div>
        </div>
      </header>

      <section className="card lw-sum">
        <div className="lw-sum-head">
          <h3>
            <CheckCircle2 />
            Trọng tâm cần nắm
          </h3>
          <span>{summary.length} điểm</span>
        </div>
        <ul>
          {summary.map((item, i) => (
            <li key={i}>
              <span className="lw-sum-num">{String(i + 1).padStart(2, '0')}</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="lw-doc-toolbar">
        <div className="lw-search-wrap">
          <Search className="lw-search-ic" aria-hidden="true" />
          <input
            type="search"
            className="lw-search-inp"
            placeholder={isTerms ? 'Tìm điều khoản...' : 'Tìm chính sách...'}
            aria-label={`Tìm kiếm trong ${title}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="lw-search-clr"
              onClick={() => setQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X />
            </button>
          )}
        </div>
        {visibleSections.length > 0 && !hasQuery && (
          <button
            type="button"
            className="lw-collapse-all"
            onClick={toggleAllSections}
          >
            <BookOpen />
            {anyCollapsed ? 'Mở tất cả' : 'Thu gọn'}
          </button>
        )}
      </div>

      {visibleSections.length > 0 && (
        <nav className="lw-toc" ref={tocRef} aria-label="Mục lục">
          {visibleSections.map(({ section, sectionNumber }) => (
            <button
              key={section.title}
              type="button"
              className={activeSec === sectionNumber - 1 ? 'on' : undefined}
              onClick={() => scrollToId(`${prefix}-${sectionNumber}`, sectionNumber - 1)}
            >
              <i>{String(sectionNumber).padStart(2, '0')}</i>
              {section.title}
            </button>
          ))}
        </nav>
      )}

      {visibleSections.length === 0 ? (
        <section className="card lw-empty-box">
          <FileText />
          <b>Không tìm thấy mục phù hợp</b>
          <p>Không có điều khoản nào khớp với từ khóa “{query}”.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            Hiện toàn bộ văn bản
          </button>
        </section>
      ) : (
        <section className="card lw-docs">
          {visibleSections.map(({ section, sectionNumber }) => {
            const isCollapsed = hasQuery ? false : Boolean(collapsedMap[sectionNumber]);
            return (
              <article
                key={section.title}
                className={`lw-sec${isCollapsed ? ' is-collapsed' : ''}`}
                id={`${prefix}-${sectionNumber}`}
              >
                <button
                  type="button"
                  className="lw-dt-btn"
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setCollapsedMap((prev) => ({
                      ...prev,
                      [sectionNumber]: !prev[sectionNumber],
                    }))
                  }
                >
                  <span className="lw-dt">
                    <i>{String(sectionNumber).padStart(2, '0')}</i>
                    <h3>{section.title}</h3>
                  </span>
                  <ChevronDown className="lw-dt-chev" aria-hidden="true" />
                </button>

                {!isCollapsed && (
                  <div className="lw-sec-body">
                    {section.blocks.map((b, bi) =>
                      Array.isArray(b) ? (
                        <ul key={bi}>
                          {b.map((li, lii) => (
                            <li key={lii}>{li}</li>
                          ))}
                        </ul>
                      ) : (
                        <p key={bi}>{b}</p>
                      )
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {!isTerms && (
        <section className="card lw-wipe">
          <span className="lw-wipe-ic">
            <Trash2 />
          </span>
          <div className="t">
            <b>Xóa dữ liệu trên máy này</b>
            <div className="muted mini">Lịch sử tra cứu, số đã chặn, mẹo đã nhớ</div>
          </div>
          <button
            type="button"
            className="lw-wipe-btn"
            onClick={() => setConfirmWipe(true)}
          >
            Xóa
          </button>
        </section>
      )}

      {(onOpenLawHub || onNavigate) && (
        <>
          <div className="lw-h">
            <h2>Liên quan</h2>
          </div>
          <section className="card lw-grp">
            {onOpenLawHub && (
              <button type="button" className="lw-row" onClick={onOpenLawHub}>
                <span className="av warn">
                  <Scale />
                </span>
                <span className="t">
                  <b>Pháp luật về lừa đảo</b>
                  <div className="muted mini">Điều 174, 290 &amp; Luật Bảo vệ dữ liệu 2025</div>
                </span>
                <ChevronRight />
              </button>
            )}
            {onNavigate && (
              <button type="button" className="lw-row" onClick={() => onNavigate('tips')}>
                <span className="av brand">
                  <Lightbulb />
                </span>
                <span className="t">
                  <b>{SAFETY_TIPS_22.length} mẹo an toàn thực chiến</b>
                  <div className="muted mini">Thực hành quy tắc 3 KHÔNG hằng ngày</div>
                </span>
                <ChevronRight />
              </button>
            )}
          </section>
        </>
      )}

      <section className="card lw-sign lw-sign-pro">
        <OfficialSeal kind={isTerms ? 'gov' : 'police'} size="md" />
        <div className="t">
          <b>{title} · Phiên bản 1.0</b>
          <span>
            Đối chiếu BLHS 2015 &amp; Luật BVDLCN 2025. Mang tính tham khảo cộng đồng.
          </span>
        </div>
        <button
          type="button"
          className="lw-top-btn"
          onClick={() => scrollToId(`${prefix}-top`)}
        >
          <ArrowUp />
          Lên đầu
        </button>
      </section>

      {confirmWipe && (
        <div
          className="sheet-bg"
          onClick={() => setConfirmWipe(false)}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="lwW"
        >
          <div className="sheet au-sheet au-small" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <h2 id="lwW">Xóa dữ liệu trên máy này?</h2>
            <p>
              Lịch sử tra cứu, số đã chặn, mẹo đã đánh dấu và tùy chọn cỡ chữ lưu cục bộ sẽ bị xóa
              khỏi thiết bị. Báo cáo bạn đã gửi không bị ảnh hưởng.
            </p>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setConfirmWipe(false);
                onWipeLocalData();
              }}
            >
              Xóa dữ liệu
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setConfirmWipe(false)}
            >
              Giữ lại
            </button>
          </div>
        </div>
      )}
    </>
  );
}
