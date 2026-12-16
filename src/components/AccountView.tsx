import React from 'react';
import {
  BellRing,
  ChevronRight,
  Download,
  EyeOff,
  FileText,
  Info,
  Lightbulb,
  LogIn,
  LogOut,
  Moon,
  PhoneCall,
  Scale,
  ShieldBan,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { User } from '../firebase';
import { formatPhone, SCAM_CATEGORIES, timeAgoVi } from '../data/phoneIntelligence';
import type { ScamReportItem, UnlistRequestItem, UserSettings, ViewName } from '../types';
import { PWAInstallButton } from './PWAControls';
import { ContributorVerifiedBadge } from './TelecomBadges';

interface AccountViewProps {
  user: User | null;
  isAdmin: boolean;
  isAccountVerified?: boolean;
  darkMode: boolean;
  fontScale: number;
  settings: UserSettings;
  historyCount: number;
  blockedCount: number;
  myUnlistRequests: UnlistRequestItem[];
  myReports: ScamReportItem[];
  onToggleDark: () => void;
  onChangeFontScale: (scale: number) => void;
  onUpdateSetting: (key: 'alert' | 'autoblock' | 'anon', value: boolean) => void;
  onLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onNavigate: (view: ViewName) => void;
  onCheckPhone: (phone: string) => void;
  onOpenUnlistForm: () => void;
  onOpenUnlistTicket: (ticket: UnlistRequestItem) => void;
  onExportBlockedVCard: () => void;
  onToast: (msg: string) => void;
}

const TICKET_PILL: Record<UnlistRequestItem['status'], { label: string; cls: string }> = {
  pending: { label: 'Chờ duyệt', cls: 'warn' },
  verifying: { label: 'Xác minh', cls: 'warn' },
  approved: { label: 'Đã gỡ số', cls: 'safe' },
  rejected: { label: 'Từ chối', cls: 'danger' },
};

const REPORT_PILL: Record<'pending' | 'approved' | 'rejected', { label: string; cls: string }> = {
  pending: { label: 'Chờ duyệt', cls: 'warn' },
  approved: { label: 'Đã duyệt', cls: 'safe' },
  rejected: { label: 'Không duyệt', cls: 'danger' },
};

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  isAdmin,
  isAccountVerified = false,
  darkMode,
  fontScale,
  settings,
  historyCount,
  blockedCount,
  myUnlistRequests,
  myReports,
  onToggleDark,
  onChangeFontScale,
  onUpdateSetting,
  onLogin,
  onLogout,
  onNavigate,
  onCheckPhone,
  onOpenUnlistForm,
  onOpenUnlistTicket,
  onExportBlockedVCard,
  onToast,
}) => {
  const fontPct = Math.round(fontScale * 100);
  const sliderPct = Math.round(((fontPct - 90) / (150 - 90)) * 100);
  const totalMyReports = Math.max(settings.myReportsCount, myReports.length);
  const avatarInitial = (user?.displayName || 'K').trim().charAt(0).toUpperCase();

  return (
    <>
      <section className="card me">
        {user?.photoURL ? (
          <div className="av">
            <img
              src={user.photoURL}
              alt={user.displayName || 'Ảnh đại diện'}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <div className="av">{avatarInitial}</div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <b style={{ fontSize: 'calc(16px*var(--fs,1))' }}>
              {user ? user.displayName || 'Thành viên CheckSố' : 'Khách'}
            </b>
            {user && isAccountVerified && (
              <>
                <ContributorVerifiedBadge title="Tài khoản đã được cấp tích xanh" />
                <span className="pill safe" style={{ textTransform: 'none', letterSpacing: 0 }}>
                  Tài khoản tích xanh
                </span>
              </>
            )}
          </div>
          <div className="muted mini" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user ? user.email : 'Đăng nhập để đồng bộ dữ liệu'}
          </div>
        </div>

        {user ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {isAdmin && (
              <button
                type="button"
                className="btn btn-p"
                onClick={() => onNavigate('admin')}
              >
                <ShieldCheck />
                Kiểm duyệt
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={onLogout}>
              <LogOut />
              Đăng xuất
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-p" onClick={onLogin}>
            <LogIn />
            Đăng nhập
          </button>
        )}
      </section>

      <div className="stats">
        <div className="stat">
          <b>{historyCount}</b>
          <span>Lượt tra</span>
        </div>
        <div className="stat">
          <b>{totalMyReports}</b>
          <span>Báo cáo</span>
        </div>
        <div className="stat">
          <b>{blockedCount}</b>
          <span>Đã chặn</span>
        </div>
      </div>

      <PWAInstallButton onToast={onToast} />

      <div className="me-grid">
        <div className="me-col">
          <section className="card">
            <div className="sec-h">
              <h2>Yêu cầu gỡ số</h2>
          <button type="button" className="link" onClick={onOpenUnlistForm}>
            Gửi mới
          </button>
        </div>
        {myUnlistRequests.length === 0 ? (
          <p className="muted mini" style={{ margin: '4px 0 0' }}>
            Chưa có yêu cầu gỡ số nào. Chủ số bị báo nhầm có thể gửi hồ sơ xác minh.
          </p>
        ) : (
          <div className="list">
            {myUnlistRequests.map((req) => {
              const st = TICKET_PILL[req.status];
              return (
                <button
                  key={req.id}
                  type="button"
                  className="row"
                  onClick={() => onOpenUnlistTicket(req)}
                >
                  <div className="t">
                    <div className="n">
                      <span>{formatPhone(req.phone)}</span>
                      <span className="muted mini" style={{ fontWeight: 600 }}>
                        · {req.ticketCode}
                      </span>
                    </div>
                    <div className="s">
                      {req.reason} · {timeAgoVi(req.createdAtMs)}
                    </div>
                  </div>
                  <span className={`pill ${st.cls}`}>{st.label}</span>
                  <ChevronRight style={{ width: 16, height: 16, color: 'var(--muted)' }} />
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="card fsc">
        <div className="fs-top">
          <h2 style={{ margin: 0, fontSize: 'calc(16px*var(--fs,1))', fontWeight: 700 }}>
            Cỡ chữ
          </h2>
          <b className="fs-val">{fontPct}%</b>
        </div>
        <div className="fs-row">
          <span className="fs-a sm">A</span>
          <input
            type="range"
            className="fs-range"
            min={90}
            max={150}
            step={5}
            value={fontPct}
            aria-label="Điều chỉnh cỡ chữ"
            style={{ '--pct': `${sliderPct}%` } as React.CSSProperties}
            onChange={(e) => onChangeFontScale(Number(e.target.value) / 100)}
          />
          <span className="fs-a lg">A</span>
        </div>
        <div className="fs-lb">
          <span>Nhỏ</span>
          <span>Mặc định</span>
          <span>Lớn</span>
        </div>
        <p className="fs-pv">
          Không đọc mã OTP, không chuyển tiền cho người lạ qua điện thoại.
        </p>
        {fontPct !== 100 && (
          <button
            type="button"
            className="fs-reset"
            onClick={() => onChangeFontScale(1)}
          >
            Về mặc định 100%
          </button>
        )}
      </section>

      <section className="card">
        <div className="sec-h">
          <h2>Cài đặt</h2>
        </div>

        <div className="set">
          <div className="av brand">{darkMode ? <Sun /> : <Moon />}</div>
          <div className="t">
            <b>Giao diện tối</b>
            <div className="muted mini">Dễ nhìn hơn vào ban đêm</div>
          </div>
          <button
            type="button"
            className="sw"
            role="switch"
            aria-checked={darkMode}
            aria-label="Giao diện tối"
            onClick={onToggleDark}
          />
        </div>

        <div className="set">
          <div className="av brand">
            <BellRing />
          </div>
          <div className="t">
            <b>Nhắc cảnh báo khi tra cứu</b>
            <div className="muted mini">Nổi bật cảnh báo khi gặp số có báo cáo xấu</div>
          </div>
          <button
            type="button"
            className="sw"
            role="switch"
            aria-checked={settings.alert}
            aria-label="Nhắc cảnh báo khi tra cứu"
            onClick={() => onUpdateSetting('alert', !settings.alert)}
          />
        </div>

        <div className="set">
          <div className="av brand">
            <ShieldBan />
          </div>
          <div className="t">
            <b>Tự động đưa vào danh sách chặn</b>
            <div className="muted mini">Lưu tự động số có điểm rủi ro từ 90 vào mục Đã chặn</div>
          </div>
          <button
            type="button"
            className="sw"
            role="switch"
            aria-checked={settings.autoblock}
            aria-label="Tự động đưa vào danh sách chặn"
            onClick={() => onUpdateSetting('autoblock', !settings.autoblock)}
          />
        </div>

        <div className="set">
          <div className="av brand">
            <EyeOff />
          </div>
          <div className="t">
            <b>Báo cáo ẩn danh</b>
            <div className="muted mini">Mặc định ẩn tên khi gửi báo cáo</div>
          </div>
          <button
            type="button"
            className="sw"
            role="switch"
            aria-checked={settings.anon}
            aria-label="Báo cáo ẩn danh"
            onClick={() => onUpdateSetting('anon', !settings.anon)}
          />
        </div>

        <button
          type="button"
          className="lw-row"
          style={{ marginTop: 4 }}
          onClick={onExportBlockedVCard}
        >
          <span className="av brand">
            <Download />
          </span>
          <span className="t">
            <b>Xuất danh bạ chặn (.vcf)</b>
            <div className="muted mini">
              {blockedCount > 0
                ? `Tải tệp danh bạ gồm ${blockedCount} số để chặn trên điện thoại`
                : 'Chặn ít nhất 1 số để xuất tệp nhập vào Danh bạ'}
            </div>
          </span>
          <ChevronRight />
        </button>
      </section>
        </div>

        <div className="me-col">
      <section className="card" style={{ paddingBlock: 6 }}>
        <div className="sec-h" style={{ paddingTop: 10 }}>
          <h2>Pháp lý và kiến thức</h2>
        </div>

        <button type="button" className="lw-row" onClick={() => onNavigate('law')}>
          <span className="av warn">
            <Scale />
          </span>
          <span className="t">
            <b>Pháp luật về lừa đảo</b>
            <div className="muted mini">Điều 174, 290 và các quy định mới</div>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lw-row" onClick={() => onNavigate('tips')}>
          <span className="av brand">
            <Lightbulb />
          </span>
          <span className="t">
            <b>Mẹo an toàn</b>
            <div className="muted mini">22 mẹo nhận diện lừa đảo</div>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lw-row" onClick={() => onNavigate('terms')}>
          <span className="av brand">
            <FileText />
          </span>
          <span className="t">
            <b>Điều khoản sử dụng</b>
            <div className="muted mini">Quyền và nghĩa vụ khi dùng CheckSố</div>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lw-row" onClick={() => onNavigate('privacy')}>
          <span className="av brand">
            <ShieldCheck />
          </span>
          <span className="t">
            <b>Chính sách bảo mật</b>
            <div className="muted mini">Dữ liệu và quyền của bạn</div>
          </span>
          <ChevronRight />
        </button>
      </section>

      <section className="card">
        <div className="sec-h">
          <h2>Báo cáo của tôi</h2>
          <button type="button" className="link" onClick={() => onNavigate('report')}>
            Báo cáo mới
          </button>
        </div>
        {myReports.length === 0 ? (
          <p className="muted mini" style={{ margin: '4px 0 0' }}>
            {user
              ? 'Bạn chưa gửi báo cáo nào từ tài khoản này.'
              : 'Đăng nhập Google để xem danh sách báo cáo bạn đã gửi.'}
          </p>
        ) : (
          <div className="list">
            {myReports.map((rep) => {
              const stKey = rep.moderationStatus || 'approved';
              const stMeta = REPORT_PILL[stKey];
              return (
                <button
                  key={rep.id}
                  type="button"
                  className="row"
                  onClick={() => onCheckPhone(rep.phone)}
                >
                  <div className="t">
                    <div className="n">
                      <span>{formatPhone(rep.phone)}</span>
                    </div>
                    <div className="s">
                      {SCAM_CATEGORIES[rep.category]?.label || 'Khác'} ·{' '}
                      {timeAgoVi(rep.createdAtMs)}
                    </div>
                    {rep.adminNote && (
                      <div
                        className="mini"
                        style={{ color: 'var(--warn)', marginTop: 2, fontWeight: 600 }}
                      >
                        Phản hồi: {rep.adminNote}
                      </div>
                    )}
                  </div>
                  <span className={`pill ${stMeta.cls}`}>{stMeta.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <div className="sec-h">
          <h2>Hỗ trợ</h2>
        </div>
        <div className="set">
          <div className="av warn">
            <PhoneCall />
          </div>
          <div className="t">
            <b>Đường dây nóng</b>
            <div className="muted mini">
              Bộ Công an:{' '}
              <span style={{ fontFamily: 'var(--f-num)', fontWeight: 700, color: 'var(--fg)' }}>
                113
              </span>{' '}
              · Thư rác:{' '}
              <span style={{ fontFamily: 'var(--f-num)', fontWeight: 700, color: 'var(--fg)' }}>
                5656
              </span>
            </div>
          </div>
        </div>
        <div className="set">
          <div className="av brand">
            <Info />
          </div>
          <div className="t">
            <b>Về CheckSố</b>
            <div className="muted mini">Phiên bản 1.0.0 · Cơ sở dữ liệu cộng đồng</div>
          </div>
        </div>
      </section>
        </div>
      </div>
    </>
  );
};
