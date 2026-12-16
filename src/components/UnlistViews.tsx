import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  FileText,
  FileUp,
  Lock,
  Mail,
  Search,
  SearchCheck,
  Send,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react';
import {
  formatPhone,
  getCarrierLabel,
  getRiskLevel,
  isValidPhone,
  normalizePhone,
  RISK_LABELS,
  UNLIST_REASONS,
  UNLIST_ROLES,
} from '../data/phoneIntelligence';
import { lookupPhone } from '../services/checksoService';
import type { PhoneRecord, UnlistRequestItem } from '../types';
import { CAT_IMG } from '../data/brandAssets';
import { LegalChip, LegalHintBanner } from './LegalViews';
import { CarrierIcon, CategoryBadgeIcon } from './TelecomBadges';

interface UnlistFormViewProps {
  initialPhone?: string;
  userEmail?: string | null;
  userName?: string | null;
  isAuthenticated: boolean;
  onLogin: () => Promise<void>;
  onBack: () => void;
  onPeekLegal: (id: string) => void;
  onSubmitUnlist: (params: {
    phone: string;
    role: UnlistRequestItem['role'];
    reason: string;
    note: string;
    evidenceNames: string[];
    contactName: string;
    contactEmail: string;
    reportsSnapshot: number;
  }) => Promise<UnlistRequestItem>;
}

function getRoleIcon(key: UnlistRequestItem['role']): React.ReactNode {
  switch (key) {
    case 'owner':
      return <UserRound />;
    case 'biz':
      return <Building2 />;
    case 'moved':
      return <UserCheck />;
    default:
      return <ShieldCheck />;
  }
}

export const UnlistFormView: React.FC<UnlistFormViewProps> = ({
  initialPhone = '',
  userEmail,
  userName,
  isAuthenticated,
  onLogin,
  onBack,
  onPeekLegal,
  onSubmitUnlist,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [role, setRole] = useState<UnlistRequestItem['role']>('owner');
  const [reason, setReason] = useState(UNLIST_REASONS[0]);
  const [note, setNote] = useState('');
  const [evidenceNames, setEvidenceNames] = useState<string[]>([]);
  const [contactName, setContactName] = useState(userName || '');
  const [contactEmail, setContactEmail] = useState(userEmail || '');
  const [confirmedTruth, setConfirmedTruth] = useState(false);
  const [phoneLookup, setPhoneLookup] = useState<PhoneRecord | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialPhone) setPhone(initialPhone);
  }, [initialPhone]);

  useEffect(() => {
    if (userName && !contactName) setContactName(userName);
    if (userEmail && !contactEmail) setContactEmail(userEmail);
  }, [userName, userEmail, contactName, contactEmail]);

  const normalized = normalizePhone(phone);
  const validPhone = isValidPhone(normalized);

  useEffect(() => {
    let cancelled = false;
    if (!validPhone) {
      setPhoneLookup(null);
      return;
    }
    lookupPhone(normalized)
      .then((rec) => {
        if (!cancelled) setPhoneLookup(rec);
      })
      .catch(() => {
        if (!cancelled) setPhoneLookup(null);
      });
    return () => {
      cancelled = true;
    };
  }, [normalized, validPhone]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const next = [...evidenceNames];
    for (const file of files) {
      if (next.length >= 3) break;
      if (file.size > 5 * 1024 * 1024) {
        setError(`Tệp "${file.name}" vượt quá giới hạn 5 MB.`);
        continue;
      }
      if (!next.includes(file.name)) {
        next.push(file.name);
      }
    }
    setEvidenceNames(next);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isAuthenticated) {
      setError('Vui lòng đăng nhập Google trước khi gửi hồ sơ xác minh gỡ số.');
      return;
    }
    if (!validPhone) {
      setError('Số điện thoại không hợp lệ.');
      return;
    }
    if (note.trim().length < 20) {
      setError('Nội dung mô tả chi tiết cần tối thiểu 20 ký tự.');
      return;
    }
    if (!contactName.trim()) {
      setError('Vui lòng nhập họ tên / tên đơn vị.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setError('Vui lòng nhập email nhận kết quả hợp lệ.');
      return;
    }
    if (!confirmedTruth) {
      setError('Vui lòng tích cam đoan thông tin trên là trung thực.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitUnlist({
        phone: normalized,
        role,
        reason,
        note: note.trim(),
        evidenceNames,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        reportsSnapshot: phoneLookup?.reports || 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi yêu cầu gỡ số.');
    } finally {
      setSubmitting(false);
    }
  };

  const lookupLv = phoneLookup ? getRiskLevel(phoneLookup.score) : 'safe';
  const lookupTopCat = phoneLookup
    ? (Object.entries(phoneLookup.cat || {}).sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0] as
        | string
        | undefined)
    : undefined;
  const lookupBadgeCat =
    phoneLookup && phoneLookup.reports > 0 && lookupTopCat && CAT_IMG[lookupTopCat]
      ? lookupTopCat
      : phoneLookup?.govLabel && /Công an|Cảnh sát/.test(phoneLookup.govLabel)
      ? 'police'
      : undefined;

  return (
    <>
      <div>
        <div className="sec-h">
          <h2 className="lt">Yêu cầu gỡ số</h2>
        </div>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 'calc(13.5px*var(--fs,1))' }}>
          Dành cho chủ số bị báo cáo nhầm hoặc bị kẻ xấu mạo danh. Mỗi hồ sơ được người kiểm duyệt xem xét thủ công.
        </p>
      </div>

      <section className="card un-steps" aria-label="Quy trình xử lý">
        <div className="us on">
          <i>1</i>
          <b>Gửi hồ sơ</b>
          <small>Hôm nay</small>
        </div>
        <div className="us">
          <i>2</i>
          <b>Xác minh</b>
          <small>1–3 ngày làm việc</small>
        </div>
        <div className="us">
          <i>3</i>
          <b>Có kết quả</b>
          <small>Gửi qua email</small>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="av warn">
              <Lock />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ display: 'block', fontSize: 'calc(14px*var(--fs,1))' }}>
                Cần đăng nhập Google để gửi hồ sơ
              </b>
              <span className="muted mini">Theo dõi tiến độ xử lý minh bạch trong mục Tài khoản.</span>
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

      <form className="card form un-form" onSubmit={handleSubmit} noValidate>
        {phoneLookup && (
          <div className={`un-stat ${lookupLv}`}>
            {lookupBadgeCat ? (
              <span className="cic" style={{ '--c': `var(--${lookupLv})` } as React.CSSProperties}>
                <CategoryBadgeIcon category={lookupBadgeCat} fallback={null} />
              </span>
            ) : (
              <div className="av">
                {lookupLv === 'danger' ? (
                  <ShieldAlert style={{ color: 'var(--danger)' }} />
                ) : lookupLv === 'warn' ? (
                  <TriangleAlert style={{ color: 'var(--warn)' }} />
                ) : (
                  <ShieldCheck style={{ color: 'var(--safe)' }} />
                )}
              </div>
            )}
            <div className="t">
              <div className="n">
                <CarrierIcon phone={phoneLookup.phone} size="sm" />
                <span>{formatPhone(phoneLookup.phone)}</span>
                <span className={`pill ${lookupLv}`}>{RISK_LABELS[lookupLv]}</span>
              </div>
              <div className="s">
                {getCarrierLabel(phoneLookup.phone)} · {phoneLookup.reports} lượt báo cáo · Điểm{' '}
                {phoneLookup.score}/100
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="lbl" htmlFor="uPhone">
            Số điện thoại cần gỡ *
          </label>
          <input
            className="inp"
            id="uPhone"
            type="tel"
            inputMode="tel"
            maxLength={22}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="VD: 0912 345 678"
            style={{ fontFamily: 'var(--f-num)', fontWeight: 700 }}
          />
        </div>

        <div>
          <span className="lbl">Bạn là ai? *</span>
          <div className="un-roles">
            {UNLIST_ROLES.map((item) => (
              <button
                key={item.key}
                type="button"
                className="cat"
                aria-pressed={role === item.key}
                onClick={() => setRole(item.key)}
              >
                {getRoleIcon(item.key)}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="lbl" htmlFor="uReason">
            Lý do yêu cầu gỡ *
          </label>
          <select
            className="inp"
            id="uReason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            {UNLIST_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="lbl" htmlFor="uNote">
            Mô tả chi tiết *
          </label>
          <textarea
            className="inp"
            id="uNote"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nêu rõ vì sao số này không lừa đảo: bạn dùng số vào việc gì, từ khi nào, có bị ai mạo danh không…"
          />
          <div className="un-cnt">
            <span>Tối thiểu 20 ký tự</span>
            <span>{note.length}/500</span>
          </div>
        </div>

        <div>
          <span className="lbl">Giấy tờ minh chứng</span>
          <div className="un-hint">
            <ShieldCheck />
            <span>
              Ví dụ: hợp đồng SIM, giấy phép kinh doanh, hóa đơn cước. Che các thông tin nhạy cảm không cần thiết. Tối đa 3 tệp, mỗi tệp dưới 5 MB.
            </span>
          </div>
          <label className="drop" htmlFor="uFile">
            <FileUp />
            <span>Tải lên ảnh hoặc PDF minh chứng</span>
          </label>
          <input
            type="file"
            id="uFile"
            accept="image/*,application/pdf"
            multiple
            hidden
            onChange={handleFilePick}
          />
          {evidenceNames.length > 0 && (
            <div className="un-files">
              {evidenceNames.map((name) => (
                <div key={name} className="un-file">
                  <span className="uf-ic">
                    <FileText />
                  </span>
                  <div className="uf-n">
                    <b>{name}</b>
                    <small>Đã đính kèm tên tệp</small>
                  </div>
                  <button
                    type="button"
                    className="uf-x"
                    aria-label={`Xóa ${name}`}
                    onClick={() => setEvidenceNames((prev) => prev.filter((n) => n !== name))}
                  >
                    <X />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="un-2">
          <div>
            <label className="lbl" htmlFor="uName">
              Họ tên / tên đơn vị *
            </label>
            <input
              className="inp"
              id="uName"
              maxLength={80}
              autoComplete="name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div>
            <label className="lbl" htmlFor="uMail">
              Email nhận kết quả *
            </label>
            <input
              className="inp"
              id="uMail"
              type="email"
              maxLength={120}
              autoComplete="email"
              inputMode="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="ban@email.com"
            />
          </div>
        </div>

        <LegalHintBanner inForm>
          <span>
            Hồ sơ gỡ số được xét duyệt theo{' '}
            <LegalChip id="terms" label="Điều khoản sử dụng" onPeek={onPeekLegal} subtle /> &amp;{' '}
            <LegalChip id="privacy" label="Chính sách bảo mật" onPeek={onPeekLegal} subtle />. Cung cấp tài liệu giả mạo có thể vi phạm{' '}
            <LegalChip id="155" label="Điều 155–156" onPeek={onPeekLegal} />.
          </span>
        </LegalHintBanner>

        <label className="check">
          <input
            type="checkbox"
            checked={confirmedTruth}
            onChange={(e) => setConfirmedTruth(e.target.checked)}
          />
          Tôi cam đoan thông tin trên là trung thực và đồng ý để CheckSố xác minh với nhà mạng khi cần.
        </label>

        {error && <div className="err">{error}</div>}

        <button className="btn btn-p" type="submit" disabled={submitting}>
          <Send />
          {submitting ? 'Đang gửi hồ sơ…' : 'Gửi yêu cầu gỡ số'}
        </button>
      </form>
    </>
  );
};

interface UnlistDoneViewProps {
  ticket: UnlistRequestItem;
  onRecheckPhone: (phone: string) => void;
  onBackHome: () => void;
  onToast: (msg: string) => void;
}

export const UnlistDoneView: React.FC<UnlistDoneViewProps> = ({
  ticket,
  onRecheckPhone,
  onBackHome,
  onToast,
}) => {
  const [copied, setCopied] = useState(false);

  const copyTicket = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopied(true);
      onToast('Đã sao chép mã hồ sơ.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Không sao chép được tự động.');
    }
  };

  const etaDate = new Date(ticket.createdAtMs + 3 * 86400000).toLocaleDateString('vi-VN');
  const roleLabel = UNLIST_ROLES.find((r) => r.key === ticket.role)?.label || ticket.role;
  const createdTime = new Date(ticket.createdAtMs).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const createdDay = new Date(ticket.createdAtMs).toLocaleDateString('vi-VN');

  const isDone = ticket.status === 'approved' || ticket.status === 'rejected';
  const isVerifying = ticket.status === 'verifying';

  return (
    <>
      <section className="card un-ok">
        <span className="ok-badge">
          <BadgeCheck />
        </span>
        <h2>
          {ticket.status === 'approved'
            ? 'Đã gỡ số'
            : ticket.status === 'rejected'
            ? 'Yêu cầu bị từ chối'
            : 'Đã nhận yêu cầu gỡ số'}
        </h2>
        <p>
          {ticket.status === 'approved'
            ? `${formatPhone(ticket.phone)} đã được gỡ khỏi danh sách cảnh báo.`
            : ticket.status === 'rejected'
            ? `Hồ sơ chưa được chấp thuận${ticket.adminNote ? `. Lý do: ${ticket.adminNote}` : '.'}`
            : `${formatPhone(ticket.phone)} vẫn hiển thị cảnh báo trong lúc chờ xác minh.`}
        </p>

        <div className="ok-code">
          <div>
            <small>Mã hồ sơ</small>
            <b>{ticket.ticketCode}</b>
          </div>
          <button type="button" className="link" onClick={copyTicket}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Đã chép' : 'Sao chép'}
          </button>
        </div>
      </section>

      <section className="card">
        <div className="sec-h">
          <h2>Tiến độ xử lý</h2>
        </div>
        <ol className="un-tl">
          <li className="done">
            <i>
              <Check />
            </i>
            <div>
              <b>Đã tiếp nhận</b>
              <small>
                {createdTime}, {createdDay} · {ticket.evidenceNames.length} tệp minh chứng
              </small>
            </div>
          </li>
          <li className={isVerifying || isDone ? 'done' : 'now'}>
            <i>{isVerifying || isDone ? <Check /> : <SearchCheck />}</i>
            <div>
              <b>Đang xác minh</b>
              <small>Đối chiếu minh chứng và báo cáo cộng đồng</small>
            </div>
          </li>
          <li className={isDone ? 'done' : isVerifying ? 'now' : ''}>
            <i>
              <Mail />
            </i>
            <div>
              <b>
                {ticket.status === 'approved'
                  ? 'Đã gỡ số khỏi danh sách cảnh báo'
                  : ticket.status === 'rejected'
                  ? 'Yêu cầu bị từ chối'
                  : 'Thông báo kết quả'}
              </b>
              <small>
                {isDone
                  ? `Đã gửi kết quả tới ${ticket.contactEmail}`
                  : `Dự kiến trước ${etaDate}, gửi tới ${ticket.contactEmail}`}
              </small>
            </div>
          </li>
        </ol>
      </section>

      {ticket.adminNote && (
        <div className="lw-note">
          <BadgeCheck />
          <span>
            <b>Ghi chú từ kiểm duyệt viên:</b> {ticket.adminNote}
          </span>
        </div>
      )}

      <section className="card un-sum">
        <div className="sec-h">
          <h2>Thông tin đã gửi</h2>
        </div>
        <dl>
          <div>
            <dt>Vai trò</dt>
            <dd>{roleLabel}</dd>
          </div>
          <div>
            <dt>Lý do</dt>
            <dd>{ticket.reason}</dd>
          </div>
          <div>
            <dt>Báo cáo khi gửi</dt>
            <dd>{ticket.reportsSnapshot ? `${ticket.reportsSnapshot} lượt` : 'Chưa có'}</dd>
          </div>
          <div>
            <dt>Người gửi</dt>
            <dd>{ticket.contactName}</dd>
          </div>
          <div className="full">
            <dt>Mô tả</dt>
            <dd>{ticket.note}</dd>
          </div>
        </dl>
      </section>

      <div className="un-cta">
        <button
          type="button"
          className="btn btn-p"
          onClick={() => onRecheckPhone(ticket.phone)}
        >
          <Search />
          Tra cứu lại số này
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBackHome}>
          Về trang chủ
        </button>
      </div>
    </>
  );
};
