import React, { useEffect, useState } from 'react';
import {
  Banknote,
  Briefcase,
  Check,
  Copy,
  Flag,
  HeartHandshake,
  Landmark,
  Lock,
  Megaphone,
  Package,
  Search,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  formatMoneyVnd,
  formatPhone,
  getCarrierLabel,
  getPhoneInfo,
  GOV_NUMBERS,
  isValidPhone,
  normalizePhone,
  SCAM_CATEGORIES,
} from '../data/phoneIntelligence';
import type { ReportChannel, ReportWhenLabel, ScamCategoryKey, ViewName } from '../types';
import { LegalChip, LegalHintBanner } from './LegalViews';
import { CarrierIcon } from './TelecomBadges';

interface ReportViewProps {
  initialPhone?: string;
  defaultAnonymous: boolean;
  isAuthenticated: boolean;
  onBack?: () => void;
  onLogin: () => Promise<void>;
  onPeekLegal: (id: string) => void;
  onSubmitReport: (params: {
    phone: string;
    category: ScamCategoryKey;
    content: string;
    amount: number;
    area: string;
    anonymous: boolean;
    channel: ReportChannel;
    whenLabel: ReportWhenLabel;
    evidenceCount: number;
  }) => Promise<void>;
}

const CAT_CONFIG: Array<{
  key: ScamCategoryKey;
  shortLabel: string;
  color: string;
  icon: React.ReactNode;
}> = [
  { key: 'police', shortLabel: 'Công an', color: '#c2261d', icon: <ShieldAlert /> },
  { key: 'bank', shortLabel: 'Ngân hàng', color: '#e0702a', icon: <Landmark /> },
  { key: 'ship', shortLabel: 'Giao hàng', color: '#2b7bbf', icon: <Package /> },
  { key: 'job', shortLabel: 'Việc làm', color: '#7c4dbd', icon: <Briefcase /> },
  { key: 'invest', shortLabel: 'Đầu tư', color: '#0b6e5f', icon: <TrendingUp /> },
  { key: 'loan', shortLabel: 'Đòi nợ', color: '#b7791f', icon: <Banknote /> },
  { key: 'ads', shortLabel: 'Spam', color: '#5b6d69', icon: <Megaphone /> },
  { key: 'other', shortLabel: 'Khác', color: '#8a5a44', icon: <Flag /> },
];

const AREAS = [
  'Hà Nội',
  'TP.HCM',
  'Đà Nẵng',
  'Hải Phòng',
  'Cần Thơ',
  'Bình Dương',
  'Đồng Nai',
  'Nghệ An',
  'Khánh Hòa',
  'Tỉnh/thành khác',
];

const CHANNELS: Array<{ key: ReportChannel; label: string }> = [
  { key: 'call', label: 'Cuộc gọi' },
  { key: 'sms', label: 'Tin nhắn' },
  { key: 'zalo', label: 'Zalo / MXH' },
  { key: 'link', label: 'Link giả mạo' },
  { key: 'other', label: 'Khác' },
];

const WHEN_LABELS: Array<{ key: ReportWhenLabel; label: string }> = [
  { key: 'now', label: 'Vừa xong' },
  { key: 'today', label: 'Hôm nay' },
  { key: 'yest', label: 'Hôm qua' },
  { key: 'week', label: 'Tuần này' },
  { key: 'old', label: 'Lâu hơn' },
];

const QUICK_SUGGESTIONS = [
  'Tự xưng công an dọa liên quan vụ án',
  'Gửi link cập nhật VNeID / ngân hàng giả',
  'Yêu cầu chuyển tiền vào tài khoản an toàn',
];

const QUICK_AMOUNTS = [500000, 2000000, 5000000, 20000000];

export const ReportView: React.FC<ReportViewProps> = ({
  initialPhone = '',
  defaultAnonymous,
  isAuthenticated,
  onBack,
  onLogin,
  onPeekLegal,
  onSubmitReport,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [category, setCategory] = useState<ScamCategoryKey | null>(null);
  const [channel, setChannel] = useState<ReportChannel>('call');
  const [whenLabel, setWhenLabel] = useState<ReportWhenLabel>('today');
  const [content, setContent] = useState('');
  const [lostMoney, setLostMoney] = useState(false);
  const [amountRaw, setAmountRaw] = useState('');
  const [area, setArea] = useState('Hà Nội');
  const [anonymous, setAnonymous] = useState(defaultAnonymous);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialPhone) setPhone(initialPhone);
  }, [initialPhone]);

  useEffect(() => {
    setAnonymous(defaultAnonymous);
  }, [defaultAnonymous]);

  const normalized = normalizePhone(phone);
  const liveInfo = normalized.length >= 3 ? getPhoneInfo(normalized) : null;
  const validPhone = isValidPhone(normalized);
  const isGov = Boolean(GOV_NUMBERS[normalized]);
  const parsedAmount = lostMoney ? Number(amountRaw.replace(/[^\d]/g, '') || 0) : 0;

  const handleAmountChange = (val: string) => {
    const digits = val.replace(/[^\d]/g, '').slice(0, 12);
    if (!digits) {
      setAmountRaw('');
      return;
    }
    setAmountRaw(Number(digits).toLocaleString('vi-VN'));
  };

  const handleAppendSuggestion = (phrase: string) => {
    setContent((prev) => {
      if (prev.includes(phrase)) return prev;
      const next = prev.trim() ? `${prev.trim().replace(/[.\s]*$/, '')}. ${phrase}.` : `${phrase}.`;
      return next.slice(0, 600);
    });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validPhone) {
      setError('Kiểm tra lại số: số VN bắt đầu bằng 0, số quốc tế dạng +855…');
      return;
    }
    if (isGov) {
      setError('Đây là đường dây nóng chính thức của cơ quan nhà nước, không thể báo cáo.');
      return;
    }
    if (!category) {
      setError('Hãy chọn hình thức lừa đảo.');
      return;
    }
    if (content.trim().length < 10) {
      setError('Mô tả ít nhất 10 ký tự để người khác hiểu tình huống.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReport({
        phone: normalized,
        category,
        content: content.trim(),
        amount: parsedAmount,
        area,
        anonymous,
        channel,
        whenLabel,
        evidenceCount: 0,
      });
      setContent('');
      setAmountRaw('');
      setLostMoney(false);
      setCategory(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi báo cáo. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="r2-head">
        <h2 className="lt">Báo cáo số lừa đảo</h2>
        <p>Mô tả ngắn gọn, trung thực để cộng đồng kịp thời cảnh giác. Chỉ mất 1 phút.</p>
      </div>

      <div className="rp-layout">
        <div className="rp-aside">
          {!isAuthenticated && (
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="av warn">
                  <Lock />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 'calc(14px*var(--fs,1))' }}>
                    Yêu cầu xác thực Google để gửi
                  </b>
                  <span className="muted mini">
                    Chống spam báo cáo ảo (vẫn có thể chọn hiển thị ẩn danh).
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-p"
                  style={{ minHeight: 40, padding: '8px 14px', fontSize: 'calc(13px*var(--fs,1))' }}
                  onClick={onLogin}
                >
                  Đăng nhập
                </button>
              </div>
            </section>
          )}

          <section className="card rp-guide">
            <h3>Mẹo báo cáo chính xác</h3>
            <ul>
              <li>Kiểm tra đúng từng chữ số trước khi gửi để tránh báo nhầm số người vô tội.</li>
              <li>Mô tả rõ kịch bản: giả danh ai, gửi link gì hoặc yêu cầu chuyển tiền thế nào.</li>
              <li>Tuyệt đối không nhập số tài khoản, mật khẩu, mã OTP hay số CCCD của bạn.</li>
            </ul>
          </section>
        </div>

        <form className="rp r2 rp-main" onSubmit={handleSubmit} noValidate>
        <section className="card r2-card">
          <label className="r2-l" htmlFor="rPhone">
            Số điện thoại
          </label>
          <div className="rp-phone">
            <span className="pre">
              {liveInfo && liveInfo.carrier !== 'Không rõ' ? (
                <CarrierIcon phone={normalized} size="sm" />
              ) : (
                '+84'
              )}
            </span>
            <input
              className="inp"
              id="rPhone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              maxLength={22}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              placeholder="0912 345 678"
              aria-label="Số điện thoại cần báo cáo"
            />
            <span className={`rp-chk ${validPhone && !isGov ? 'ok' : phone ? 'bad' : ''}`} />
          </div>
          {(phone || isGov) && (
            <small className={`rp-hint ${!validPhone || isGov ? 'bad' : ''}`}>
              {isGov
                ? `${GOV_NUMBERS[normalized]} — Đường dây nóng nhà nước`
                : validPhone
                ? getCarrierLabel(normalized)
                : 'Số chưa hợp lệ. Số VN bắt đầu bằng 0, số quốc tế dạng +855…'}
            </small>
          )}

          <span className="r2-l">Hình thức lừa đảo</span>
          <div className="r2-cats">
            {CAT_CONFIG.map((c) => {
              const active = category === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  className="cat"
                  aria-pressed={active}
                  aria-label={SCAM_CATEGORIES[c.key].label}
                  style={{ '--c': c.color } as React.CSSProperties}
                  onClick={() => {
                    setCategory(c.key);
                    if (error) setError('');
                  }}
                >
                  <span className="cic">{c.icon}</span>
                  <b>{c.shortLabel}</b>
                  <Check className="r2-tick" />
                </button>
              );
            })}
          </div>

          <span className="r2-l">Kênh liên hệ</span>
          <div className="rp-chips">
            {CHANNELS.map((ch) => (
              <button
                key={ch.key}
                type="button"
                className="rp-chip"
                aria-pressed={channel === ch.key}
                onClick={() => setChannel(ch.key)}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <span className="r2-l">Thời điểm</span>
          <div className="rp-chips">
            {WHEN_LABELS.map((w) => (
              <button
                key={w.key}
                type="button"
                className="rp-chip"
                aria-pressed={whenLabel === w.key}
                onClick={() => setWhenLabel(w.key)}
              >
                {w.label}
              </button>
            ))}
          </div>

          <label className="r2-l" htmlFor="rContent">
            Lý do báo cáo
          </label>
          <div className="rp-sug">
            {QUICK_SUGGESTIONS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                className="rp-chip sm"
                onClick={() => handleAppendSuggestion(phrase)}
              >
                + {phrase}
              </button>
            ))}
          </div>
          <textarea
            className="inp"
            id="rContent"
            maxLength={600}
            rows={4}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            placeholder="Họ nói gì, yêu cầu gì, xưng là ai…"
          />
          <div className="rp-cnt">
            <span className="rp-hint">Không ghi CCCD, OTP hay số tài khoản của bạn.</span>
            <span>{content.length}/600</span>
          </div>

          <span className="r2-l">Thiệt hại tiền</span>
          <div className="rp-loss">
            <button
              type="button"
              aria-pressed={!lostMoney}
              onClick={() => setLostMoney(false)}
            >
              Chưa mất tiền
            </button>
            <button
              type="button"
              className="bad"
              aria-pressed={lostMoney}
              onClick={() => setLostMoney(true)}
            >
              Đã mất tiền
            </button>
          </div>

          {lostMoney && (
            <>
              <div className="rp-money">
                <input
                  type="text"
                  inputMode="numeric"
                  className="inp"
                  value={amountRaw}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="Số tiền thiệt hại ước tính"
                />
                <span>₫</span>
              </div>
              <div className="rp-chips">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="rp-chip sm"
                    onClick={() => setAmountRaw(amt.toLocaleString('vi-VN'))}
                  >
                    {formatMoneyVnd(amt)}
                  </button>
                ))}
              </div>
            </>
          )}

          <label className="r2-l" htmlFor="rArea">
            Khu vực
          </label>
          <select
            id="rArea"
            className="inp"
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </section>

        <LegalHintBanner inForm>
          <span>
            Nội dung tố cáo phải trung thực (<LegalChip id="155" label="Điều 155–156" onPeek={onPeekLegal} />). Xem{' '}
            <LegalChip id="terms" label="Điều khoản" onPeek={onPeekLegal} subtle /> &{' '}
            <LegalChip id="privacy" label="Bảo mật" onPeek={onPeekLegal} subtle />.
          </span>
        </LegalHintBanner>

        <label className="r2-anon">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          <span>Gửi ẩn danh</span>
        </label>

        {error && <div className="err">{error}</div>}

        <button className="btn btn-danger rp-go" type="submit" disabled={submitting}>
          <Send />
          {submitting ? 'Đang gửi…' : 'Gửi báo cáo'}
        </button>
      </form>
      </div>
    </>
  );
};

export interface SubmittedReportSummary {
  id: string;
  phone: string;
  category: ScamCategoryKey;
  channel: ReportChannel;
  whenLabel: ReportWhenLabel;
  amount: number;
  area: string;
  evidenceCount: number;
  content: string;
}

const CHANNEL_LABEL_MAP: Record<ReportChannel, string> = {
  call: 'Cuộc gọi',
  sms: 'Tin nhắn SMS',
  zalo: 'Zalo / MXH',
  link: 'Link giả mạo',
  other: 'Kênh khác',
};

const WHEN_LABEL_MAP: Record<ReportWhenLabel, string> = {
  now: 'Vừa xong',
  today: 'Hôm nay',
  yest: 'Hôm qua',
  week: 'Tuần này',
  old: 'Lâu hơn',
};

export const ReportDoneView: React.FC<{
  summary: SubmittedReportSummary;
  onCheckPhone: (phone: string) => void;
  onReportAnother: () => void;
  onNavigate: (view: ViewName) => void;
  onPeekLegal: (id: string) => void;
  onToast: (msg: string) => void;
}> = ({
  summary,
  onCheckPhone,
  onReportAnother,
  onNavigate,
  onPeekLegal,
  onToast,
}) => {
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(summary.id);
      setCopied(true);
      onToast(`Đã sao chép mã báo cáo ${summary.id}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Không thể sao chép tự động.');
    }
  };

  return (
    <>
      <section className="card un-ok">
        <span className="ok-badge">
          <HeartHandshake />
        </span>
        <h2>Cảm ơn bạn đã báo cáo!</h2>
        <p>
          {formatPhone(summary.phone)} đang chờ kiểm duyệt, thường trong 24 giờ. Kết quả sẽ báo ở chuông thông báo.
        </p>
        <div className="ok-code">
          <div>
            <small>Mã báo cáo</small>
            <b>{summary.id.slice(0, 14)}</b>
          </div>
          <button type="button" className="link" onClick={copyId}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Đã chép' : 'Sao chép'}
          </button>
        </div>
      </section>

      <section className="card">
        <dl className="rp-sum">
          <div>
            <dt>Hình thức</dt>
            <dd>{SCAM_CATEGORIES[summary.category]?.label || 'Khác'}</dd>
          </div>
          <div>
            <dt>Hình ảnh</dt>
            <dd>{summary.evidenceCount ? `${summary.evidenceCount} ảnh` : 'Không có'}</dd>
          </div>
          <div>
            <dt>Kênh · Thời điểm</dt>
            <dd>
              {CHANNEL_LABEL_MAP[summary.channel]} · {WHEN_LABEL_MAP[summary.whenLabel]}
            </dd>
          </div>
          <div>
            <dt>Khu vực</dt>
            <dd>{summary.area}</dd>
          </div>
          {summary.amount > 0 && (
            <div className="full">
              <dt>Thiệt hại ghi nhận</dt>
              <dd style={{ color: 'var(--danger)' }}>{formatMoneyVnd(summary.amount)}</dd>
            </div>
          )}
          <div className="full">
            <dt>Lý do</dt>
            <dd>{summary.content}</dd>
          </div>
        </dl>
      </section>

      <LegalHintBanner>
        <span>
          Nếu bạn đã chuyển tiền cho kẻ xấu, hãy giữ sao kê và tham khảo{' '}
          <LegalChip id="174" label="Điều 174 BLHS" onPeek={onPeekLegal} /> /{' '}
          <LegalChip id="290" label="Điều 290 BLHS" onPeek={onPeekLegal} /> hoặc{' '}
          <button
            type="button"
            className="link"
            style={{ padding: 0, minHeight: 0 }}
            onClick={() => onNavigate('law')}
          >
            hướng dẫn trình báo 113
          </button>
          .
        </span>
      </LegalHintBanner>

      <div className="un-cta">
        <button
          type="button"
          className="btn btn-p"
          onClick={() => onCheckPhone(summary.phone)}
        >
          <Search />
          Tra cứu số này
        </button>
        <button type="button" className="btn btn-ghost" onClick={onReportAnother}>
          Báo cáo số khác
        </button>
      </div>
    </>
  );
};
