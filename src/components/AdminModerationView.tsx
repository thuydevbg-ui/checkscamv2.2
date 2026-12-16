import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  Check,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  Flag,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  Megaphone,
  MessageSquare,
  MessageSquareX,
  Package,
  Pencil,
  PenLine,
  Phone,
  PhoneOff,
  Pin,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Undo2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  formatMoneyVnd,
  formatPhone,
  getRiskLevel,
  RISK_LABELS,
  SCAM_CATEGORIES,
  timeAgoVi,
  UNLIST_ROLES,
} from '../data/phoneIntelligence';
import {
  adminModerateComment,
  adminModerateReport,
  adminReviewUnlistRequest,
  adminUpdatePhoneRecord,
  DEFAULT_APP_CONFIG,
  fetchAdminLogsAdmin,
  fetchAllPhonesAdmin,
  fetchAllReportsAdmin,
  fetchAllUnlistRequestsAdmin,
  fetchRecentCommentsAdmin,
  fetchVerifiedAccountsAdmin,
  logAdminAction,
  saveVerifiedAccountsAdmin,
  type AdminCommentRow,
} from '../services/checksoService';
import type {
  AdminLogEntry,
  AppConfig,
  GlobalStats,
  PhoneRecord,
  RiskLevel,
  ScamCategoryKey,
  ScamReportItem,
  UnlistRequestItem,
  VerifiedAccountConfig,
} from '../types';
import {
  upsertVerifiedAccount,
  upsertVerifiedPhone,
} from '../utils/verifiedBadgeUtils';
import { ContributorVerifiedBadge, VerifiedBadge } from './TelecomBadges';

type AdminTab = 'dash' | 'rep' | 'unl' | 'ph' | 'cm' | 'cfg' | 'log';

interface AdminModerationViewProps {
  appConfig: AppConfig;
  stats: GlobalStats;
  onSaveAppConfig: (cfg: AppConfig) => Promise<void>;
  onCheckPhone: (phone: string) => void;
  onToast: (msg: string) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onExitAdmin: () => void;
}

const nf = (n: number) => n.toLocaleString('vi-VN');

function toDatetimeLocalValue(ms: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getCatIcon(cat: ScamCategoryKey): React.ReactNode {
  switch (cat) {
    case 'police':
      return <Siren />;
    case 'bank':
      return <Landmark />;
    case 'ship':
      return <Package />;
    case 'job':
      return <Briefcase />;
    case 'invest':
      return <TrendingUp />;
    case 'loan':
      return <ShieldAlert />;
    case 'ads':
      return <Megaphone />;
    default:
      return <Flag />;
  }
}

function getLevelCssVar(lv: RiskLevel): string {
  return lv === 'danger' ? 'var(--danger)' : lv === 'warn' ? 'var(--warn)' : 'var(--safe)';
}

function getTopCategory(p: PhoneRecord): ScamCategoryKey {
  const entries = Object.entries(p.cat || {}) as Array<[ScamCategoryKey, number]>;
  entries.sort((a, b) => (b[1] || 0) - (a[1] || 0));
  return entries[0]?.[0] || 'other';
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const pts = data
    .map((v, i) => `${i * (64 / Math.max(data.length - 1, 1))},${24 - ((v - min) / (max - min || 1)) * 20}`)
    .join(' ');
  return (
    <svg className="sp" width="64" height="26" viewBox="0 0 64 26" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const AdminModerationView: React.FC<AdminModerationViewProps> = ({
  appConfig,
  stats,
  onSaveAppConfig,
  onCheckPhone,
  onToast,
  darkMode,
  onToggleDark,
  onExitAdmin,
}) => {
  const [tab, setTab] = useState<AdminTab>('dash');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reports, setReports] = useState<ScamReportItem[]>([]);
  const [unlists, setUnlists] = useState<UnlistRequestItem[]>([]);
  const [phones, setPhones] = useState<PhoneRecord[]>([]);
  const [comments, setComments] = useState<AdminCommentRow[]>([]);
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);

  // Modals & sheets
  const [bellOpen, setBellOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  // Report filters & modals
  const [repFilter, setRepFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [repSearch, setRepSearch] = useState('');
  const [detailReport, setDetailReport] = useState<ScamReportItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ScamReportItem | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('');

  // Unlist Kanban / done view & ticket modal
  const [unlSubTab, setUnlSubTab] = useState<'open' | 'done'>('open');
  const [activeUnlist, setActiveUnlist] = useState<UnlistRequestItem | null>(null);
  const [unlistNoteInput, setUnlistNoteInput] = useState('');

  // Phone management
  const [phSearch, setPhSearch] = useState('');
  const [phFilter, setPhFilter] = useState<'all' | RiskLevel | 'pinned'>('all');
  const [detailPhone, setDetailPhone] = useState<PhoneRecord | null>(null);
  const [editingPhone, setEditingPhone] = useState<PhoneRecord | null>(null);
  const [editScore, setEditScore] = useState(0);
  const [editStatus, setEditStatus] = useState<PhoneRecord['status']>('active');

  // Comment management
  const [cmFilter, setCmFilter] = useState<'all' | 'flagged' | 'hidden' | 'verified'>('all');
  const [deleteCommentTarget, setDeleteCommentTarget] = useState<AdminCommentRow | null>(null);

  // Config editor draft
  const [draftCfg, setDraftCfg] = useState<AppConfig>(appConfig);
  const [draftVerifiedAccounts, setDraftVerifiedAccounts] = useState<VerifiedAccountConfig[]>([]);
  const [newReason, setNewReason] = useState('');
  const [newTipH, setNewTipH] = useState('');
  const [newTipP, setNewTipP] = useState('');
  const [newVPhone, setNewVPhone] = useState('');
  const [newVPhoneLabel, setNewVPhoneLabel] = useState('');
  const [newVEmail, setNewVEmail] = useState('');
  const [newVNote, setNewVNote] = useState('');
  const [savingCfg, setSavingCfg] = useState(false);
  const [confirmResetCfg, setConfirmResetCfg] = useState(false);

  useEffect(() => {
    setDraftCfg(appConfig);
  }, [appConfig]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [repList, unlList, phList, logList, verifiedAccList] = await Promise.all([
        fetchAllReportsAdmin(),
        fetchAllUnlistRequestsAdmin(),
        fetchAllPhonesAdmin(),
        fetchAdminLogsAdmin(),
        fetchVerifiedAccountsAdmin().catch(() => [] as VerifiedAccountConfig[]),
      ]);
      setReports(repList);
      setUnlists(unlList);
      setPhones(phList);
      setLogs(logList);
      setDraftVerifiedAccounts(verifiedAccList);

      const cmtList = await fetchRecentCommentsAdmin(phList);
      setComments(cmtList);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Derived counters
  const pendingReportsCount = useMemo(
    () => reports.filter((r) => (r.moderationStatus || 'approved') === 'pending').length,
    [reports]
  );
  const openUnlistsCount = useMemo(
    () => unlists.filter((u) => u.status === 'pending' || u.status === 'verifying').length,
    [unlists]
  );
  const doneUnlistsCount = useMemo(
    () => unlists.filter((u) => u.status === 'approved' || u.status === 'rejected').length,
    [unlists]
  );
  const flaggedCommentsCount = useMemo(
    () => comments.filter((c) => c.comment.flagCount > 0 && c.comment.flagCount < 10).length,
    [comments]
  );

  // 14-day activity trend computed from real reports + clean baseline
  const trend14Days = useMemo(() => {
    const baseline = [18, 22, 19, 25, 29, 27, 31, 28, 34, 33, 38, 36, 40, 42];
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    const endMs = now.getTime();
    const counts = [...baseline];
    reports.forEach((r) => {
      if (!r.createdAtMs) return;
      const daysAgo = Math.floor((endMs - r.createdAtMs) / 86400000);
      if (daysAgo >= 0 && daysAgo < 14) {
        counts[13 - daysAgo] += 4;
      }
    });
    return counts;
  }, [reports]);

  // Top scam categories from reports
  const categoryBreakdown = useMemo(() => {
    const map: Partial<Record<ScamCategoryKey, number>> = {};
    reports.forEach((r) => {
      map[r.category] = (map[r.category] || 0) + 1;
    });
    const entries = (Object.entries(map) as Array<[ScamCategoryKey, number]>).sort(
      (a, b) => b[1] - a[1]
    );
    const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
    return { entries: entries.slice(0, 5), max: entries[0]?.[1] || 1, total };
  }, [reports]);

  // Live threshold preview counts
  const thresholdCounts = useMemo(() => {
    const res = { danger: 0, warn: 0, safe: 0 };
    phones.forEach((p) => {
      const lv = getRiskLevel(p.score, draftCfg.dangerMin, draftCfg.warnMin);
      res[lv] += 1;
    });
    return res;
  }, [phones, draftCfg.dangerMin, draftCfg.warnMin]);

  // Banner live status
  const bannerState = useMemo(() => {
    const now = Date.now();
    if (!draftCfg.bannerMsg.trim()) return { label: 'Chưa soạn', tone: 'mu' as const };
    if (!draftCfg.bannerOn) return { label: 'Đang tắt', tone: 'mu' as const };
    if (draftCfg.bannerFromMs && now < draftCfg.bannerFromMs) {
      return { label: 'Đã hẹn giờ', tone: 'warn' as const };
    }
    if (draftCfg.bannerToMs && now > draftCfg.bannerToMs) {
      return { label: 'Hết hạn', tone: 'mu' as const };
    }
    return { label: 'Đang hiển thị', tone: 'safe' as const };
  }, [draftCfg]);

  // Actions
  const handleReportDecision = async (
    rep: ScamReportItem,
    decision: 'approved' | 'rejected',
    note = ''
  ) => {
    setBusyId(rep.id);
    try {
      await adminModerateReport(rep.id, decision, note);
      await logAdminAction(
        `${decision === 'approved' ? 'Duyệt' : 'Từ chối'} báo cáo số ${formatPhone(rep.phone)}${
          note ? ` (${note})` : ''
        }`
      );
      onToast(
        decision === 'approved'
          ? `Đã duyệt báo cáo số ${formatPhone(rep.phone)}.`
          : `Đã ẩn và từ chối báo cáo số ${formatPhone(rep.phone)}.`
      );
      setDetailReport(null);
      setRejectTarget(null);
      setRejectReasonText('');
      await loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi cập nhật báo cáo.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlistDecision = async (
    req: UnlistRequestItem,
    decision: 'approved' | 'rejected' | 'verifying',
    note: string
  ) => {
    setBusyId(req.id);
    try {
      await adminReviewUnlistRequest(req, decision, note);
      await logAdminAction(
        `Gỡ số ${req.ticketCode} (${formatPhone(req.phone)}): ${
          decision === 'approved' ? 'Chấp thuận' : decision === 'rejected' ? 'Từ chối' : 'Đang xác minh'
        }`
      );
      onToast(
        decision === 'approved'
          ? `Đã phê duyệt gỡ cảnh báo số ${formatPhone(req.phone)}.`
          : decision === 'rejected'
          ? `Đã từ chối hồ sơ ${req.ticketCode}.`
          : `Đã chuyển hồ sơ ${req.ticketCode} sang Đang xác minh.`
      );
      setActiveUnlist(null);
      await loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ gỡ số.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePhoneEdit = async () => {
    if (!editingPhone) return;
    setBusyId(editingPhone.id);
    try {
      await adminUpdatePhoneRecord(editingPhone.id, {
        score: editScore,
        status: editStatus,
      });
      await logAdminAction(
        `Cập nhật số ${formatPhone(editingPhone.phone)}: điểm ${editScore}/100, trạng thái ${editStatus}`
      );
      onToast(`Đã lưu thay đổi cho số ${formatPhone(editingPhone.phone)}.`);
      setEditingPhone(null);
      await loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật số điện thoại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSafePhone = async (p: PhoneRecord) => {
    const nextStatus: PhoneRecord['status'] =
      p.status === 'verified_safe' ? 'active' : 'verified_safe';
    const nextScore = nextStatus === 'verified_safe' ? 0 : p.score;
    setBusyId(p.id);
    try {
      await adminUpdatePhoneRecord(p.id, {
        score: nextScore,
        status: nextStatus,
      });
      await logAdminAction(
        `${nextStatus === 'verified_safe' ? 'Đưa vào danh sách an toàn' : 'Bỏ danh sách an toàn'} ${formatPhone(p.phone)}`
      );
      onToast(
        nextStatus === 'verified_safe'
          ? `Đã đánh dấu ${formatPhone(p.phone)} an toàn.`
          : `Đã khôi phục trạng thái hoạt động cho ${formatPhone(p.phone)}.`
      );
      setDetailPhone(null);
      await loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePinPhone = async (phone: string) => {
    const exists = appConfig.pinnedPhones.includes(phone);
    const nextPinned = exists
      ? appConfig.pinnedPhones.filter((p) => p !== phone)
      : [phone, ...appConfig.pinnedPhones].slice(0, 10);
    const nextCfg: AppConfig = { ...appConfig, pinnedPhones: nextPinned };
    try {
      await onSaveAppConfig(nextCfg);
      await logAdminAction(
        `${exists ? 'Bỏ ghim' : 'Ghim'} số ${formatPhone(phone)} lên Trang chủ`
      );
      onToast(
        exists
          ? `Đã bỏ ghim ${formatPhone(phone)} khỏi trang chủ.`
          : `Đã ghim ${formatPhone(phone)} lên trang chủ.`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật danh sách ghim.');
    }
  };

  const handleCommentAction = async (
    row: AdminCommentRow,
    action: 'hide' | 'restore' | 'verify' | 'unverify' | 'delete'
  ) => {
    setBusyId(row.comment.id);
    try {
      await adminModerateComment(row.phoneDocId, row.comment.id, action);
      await logAdminAction(
        `Bình luận (${formatPhone(row.phone)}): ${
          action === 'hide'
            ? 'Ẩn'
            : action === 'restore'
            ? 'Khôi phục'
            : action === 'verify'
            ? 'Cấp dấu xác minh'
            : action === 'unverify'
            ? 'Bỏ dấu xác minh'
            : 'Xóa vĩnh viễn'
        }`
      );
      onToast('Đã cập nhật trạng thái bình luận.');
      setDeleteCommentTarget(null);
      await loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật bình luận.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveConfig = async () => {
    if (draftCfg.warnMin >= draftCfg.dangerMin) {
      onToast('Ngưỡng "Nghi ngờ" phải nhỏ hơn ngưỡng "Lừa đảo".');
      return;
    }
    setSavingCfg(true);
    try {
      const hashes = await saveVerifiedAccountsAdmin(draftVerifiedAccounts);
      const nextCfg: AppConfig = {
        ...draftCfg,
        verifiedAccountHashes: hashes,
      };
      await onSaveAppConfig(nextCfg);
      setDraftCfg(nextCfg);
      await logAdminAction(
        `Cập nhật cấu hình hệ thống & tích xanh (${nextCfg.verifiedPhones.length} số, ${draftVerifiedAccounts.length} tài khoản)`
      );
      onToast('Đã lưu cấu hình hệ thống và danh sách tích xanh.');
      const updatedLogs = await fetchAdminLogsAdmin();
      setLogs(updatedLogs);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể lưu cấu hình.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResetConfig = async () => {
    setSavingCfg(true);
    try {
      await saveVerifiedAccountsAdmin([]);
      await onSaveAppConfig(DEFAULT_APP_CONFIG);
      setDraftCfg(DEFAULT_APP_CONFIG);
      setDraftVerifiedAccounts([]);
      await logAdminAction('Đặt lại cấu hình hệ thống về mặc định');
      onToast('Đã khôi phục cấu hình mặc định.');
      setConfirmResetCfg(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể đặt lại cấu hình.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      config: draftCfg,
      stats,
      reportsCount: reports.length,
      unlistsCount: unlists.length,
      phonesCount: phones.length,
      reports: reports.slice(0, 50),
      unlists: unlists.slice(0, 50),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `checkso-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Đã xuất tệp JSON đồng bộ.');
  };

  // Filtered lists
  const filteredReports = useMemo(() => {
    const q = repSearch.trim().toLowerCase();
    return reports.filter((r) => {
      const st = r.moderationStatus || 'approved';
      if (repFilter !== 'all' && st !== repFilter) return false;
      if (q) {
        const hay = `${r.phone} ${r.content} ${r.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, repFilter, repSearch]);

  const filteredPhones = useMemo(() => {
    const q = phSearch.trim().toLowerCase();
    return phones.filter((p) => {
      const lv = getRiskLevel(p.score, appConfig.dangerMin, appConfig.warnMin);
      if (phFilter === 'pinned' && !appConfig.pinnedPhones.includes(p.phone)) return false;
      if (phFilter !== 'all' && phFilter !== 'pinned' && lv !== phFilter) return false;
      if (q && !p.phone.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [phones, phFilter, phSearch, appConfig.dangerMin, appConfig.warnMin, appConfig.pinnedPhones]);

  const filteredComments = useMemo(() => {
    return comments.filter((row) => {
      const c = row.comment;
      if (cmFilter === 'flagged') return c.flagCount > 0 && c.flagCount < 10;
      if (cmFilter === 'hidden') return c.flagCount >= 10;
      if (cmFilter === 'verified') return Boolean(c.verified);
      return true;
    });
  }, [comments, cmFilter]);

  const NAV: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dash', label: 'Tổng quan', icon: <LayoutDashboard /> },
    { id: 'rep', label: 'Báo cáo', icon: <Inbox />, badge: pendingReportsCount },
    { id: 'unl', label: 'Gỡ số', icon: <Undo2 />, badge: openUnlistsCount },
    { id: 'ph', label: 'Số điện thoại', icon: <Phone /> },
    { id: 'cm', label: 'Bình luận', icon: <MessageSquare />, badge: flaggedCommentsCount },
    { id: 'cfg', label: 'Cấu hình', icon: <SlidersHorizontal /> },
    { id: 'log', label: 'Nhật ký', icon: <History /> },
  ];

  const currentTabTitle = NAV.find((n) => n.id === tab)?.label || 'Tổng quan';
  const totalAlerts = pendingReportsCount + openUnlistsCount + flaggedCommentsCount;

  // Chart SVG calculations
  const maxTrend = Math.max(...trend14Days, 1);
  const chartPts = trend14Days
    .map((v, i) => `${Math.round((i * 560) / 13)},${150 - Math.round((v / maxTrend) * 130)}`)
    .join(' ');
  const lastChartY = 150 - Math.round((trend14Days[13] / maxTrend) * 130);

  return (
    <div className="adm-shell">
      {/* Desktop Sidebar Navigation */}
      <aside aria-label="Điều hướng quản trị">
        <div className="lg">
          <i>
            <ShieldCheck width={22} height={22} />
          </i>
          <span>
            <b>CheckSố</b>
            <small>Quản trị hệ thống</small>
          </span>
        </div>

        {NAV.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`nv ${tab === n.id ? 'on' : ''}`}
            onClick={() => setTab(n.id)}
          >
            {n.icon}
            <span>{n.label}</span>
            {typeof n.badge === 'number' && n.badge > 0 && <span className="n">{n.badge}</span>}
          </button>
        ))}

        <div style={{ flex: 1 }} />

        <button type="button" className="nv" onClick={onExitAdmin}>
          <ArrowLeft />
          <span>Về ứng dụng</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <main>
        <div className="hd">
          <div className="lg">
            <i>
              <ShieldCheck width={22} height={22} />
            </i>
            <span>
              <b>CheckSố</b>
              <small>Quản trị hệ thống</small>
            </span>
          </div>

          <h1>{currentTabTitle}</h1>
          <span className="sp" />

          <button
            type="button"
            className="tgl"
            data-d={darkMode ? '1' : '0'}
            role="switch"
            aria-checked={darkMode}
            title="Sáng/tối"
            aria-label="Đổi giao diện sáng/tối"
            onClick={onToggleDark}
          >
            <span className="k" />
          </button>

          <button
            type="button"
            className="ibt"
            onClick={() => void loadAll()}
            disabled={loading}
            title="Đồng bộ lại"
            aria-label="Đồng bộ lại"
          >
            <RefreshCw className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            className="ibt"
            onClick={() => setBellOpen(true)}
            title="Thông báo"
            aria-label="Thông báo"
          >
            <Bell />
            {totalAlerts > 0 && <span className="dot" />}
          </button>

          <button type="button" className="bt" onClick={onExitAdmin} title="Về ứng dụng">
            <ArrowLeft />
            <span>Về app</span>
          </button>
        </div>

        {loading && reports.length === 0 ? (
          <div className="cd" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--mu)' }}>
            Đang tải bảng điều khiển quản trị…
          </div>
        ) : (
          <>
            {/* TAB 1: DASHBOARD */}
            {tab === 'dash' && (
              <div>
                <div className="hero">
                  <div className="ic">
                    <ShieldCheck />
                  </div>
                  <div>
                    <h2>Xin chào, Admin</h2>
                    <p>
                      {pendingReportsCount} báo cáo, {openUnlistsCount} yêu cầu gỡ số và{' '}
                      {flaggedCommentsCount} bình luận đang chờ bạn xử lý.
                    </p>
                    <div className="hc">
                      <button type="button" onClick={() => setTab('rep')}>
                        Duyệt báo cáo
                      </button>
                      <button type="button" onClick={() => setBellOpen(true)}>
                        Thông báo
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4 KPI Cards */}
                <div className="g k">
                  <button
                    type="button"
                    className="cd kp"
                    style={{ cursor: 'pointer', border: 0 }}
                    onClick={() => setTab('ph')}
                  >
                    <Sparkline data={trend14Days} color="#c2261d" />
                    <span className="cic" style={{ '--c': '#c2261d' } as React.CSSProperties}>
                      <PhoneOff />
                    </span>
                    <small>Số bị báo cáo</small>
                    <b>{nf(stats.totalPhones || phones.length)}</b>
                    <em className="up">{appConfig.pinnedPhones.length} số đang ghim</em>
                  </button>

                  <button
                    type="button"
                    className="cd kp"
                    style={{ cursor: 'pointer', border: 0 }}
                    onClick={() => setTab('ph')}
                  >
                    <Sparkline
                      data={trend14Days.map((v, i) => v + (i % 3) * 4)}
                      color="#0b6e5f"
                    />
                    <span className="cic" style={{ '--c': '#0b6e5f' } as React.CSSProperties}>
                      <Search />
                    </span>
                    <small>Lượt tra hôm nay</small>
                    <b>{nf(stats.checksToday)}</b>
                    <em className="up">Thời gian thực</em>
                  </button>

                  <button
                    type="button"
                    className="cd kp"
                    style={{ cursor: 'pointer', border: 0 }}
                    onClick={() => setTab('rep')}
                  >
                    <Sparkline
                      data={trend14Days.map((v, i) => Math.max(8, v - (i % 4) * 3))}
                      color="#e0702a"
                    />
                    <span className="cic" style={{ '--c': '#e0702a' } as React.CSSProperties}>
                      <Inbox />
                    </span>
                    <small>Báo cáo chờ duyệt</small>
                    <b>{nf(pendingReportsCount)}</b>
                    <em className={pendingReportsCount > 0 ? 'dn' : 'up'}>
                      {pendingReportsCount > 0 ? 'Cần xử lý' : 'Đã duyệt hết'}
                    </em>
                  </button>

                  <button
                    type="button"
                    className="cd kp"
                    style={{ cursor: 'pointer', border: 0 }}
                    onClick={() => setTab('unl')}
                  >
                    <Sparkline
                      data={trend14Days.map((v, i) => Math.max(5, Math.round(v * 0.6) + (i % 2) * 5))}
                      color="#7c4dbd"
                    />
                    <span className="cic" style={{ '--c': '#7c4dbd' } as React.CSSProperties}>
                      <Undo2 />
                    </span>
                    <small>Yêu cầu gỡ số</small>
                    <b>{nf(openUnlistsCount)}</b>
                    <em className={openUnlistsCount > 0 ? 'dn' : 'up'}>
                      {unlists.length} tổng hồ sơ
                    </em>
                  </button>
                </div>

                {/* Activity Chart + Scam Categories Breakdown */}
                <div className="g c2" style={{ marginTop: 12 }}>
                  <div className="cd">
                    <h3>
                      <Activity />
                      Lượt báo cáo & tra cứu
                      <span className="r">14 ngày · {nf(stats.checksToday)} hôm nay</span>
                    </h3>
                    <svg viewBox="0 0 560 160" width="100%" role="img" aria-label="Biểu đồ 14 ngày">
                      <defs>
                        <linearGradient id="admChartGd" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#0b6e5f" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#0b6e5f" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <polygon points={`0,150 ${chartPts} 560,150`} fill="url(#admChartGd)" />
                      <polyline
                        points={chartPts}
                        fill="none"
                        stroke="#0b6e5f"
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                      <circle cx="560" cy={lastChartY} r="5" fill="#0b6e5f" />
                    </svg>
                  </div>

                  <div className="cd">
                    <h3>
                      <BarChart3 />
                      Loại lừa đảo phổ biến
                    </h3>
                    {categoryBreakdown.entries.length === 0 ? (
                      <div style={{ color: 'var(--mu)', padding: '20px 0', textAlign: 'center' }}>
                        Chưa có dữ liệu báo cáo.
                      </div>
                    ) : (
                      categoryBreakdown.entries.map(([key, count]) => {
                        const meta = SCAM_CATEGORIES[key] || SCAM_CATEGORIES.other;
                        const pct = Math.round((count / categoryBreakdown.total) * 100);
                        return (
                          <div className="tp" key={key}>
                            <span
                              className="cic"
                              style={{ '--c': meta.color } as React.CSSProperties}
                            >
                              {getCatIcon(key)}
                            </span>
                            <div className="tm">
                              <div className="tt">
                                <span>{meta.label}</span>
                                <span className="tv">
                                  <b>{count}</b>
                                  <em>{pct}%</em>
                                </span>
                              </div>
                              <div className="bar">
                                <i
                                  style={{
                                    width: `${Math.round((count / categoryBreakdown.max) * 100)}%`,
                                    background: meta.color,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Action Queue + Recent Logs */}
                <div className="g c2" style={{ marginTop: 12 }}>
                  <div className="cd">
                    <h3>
                      <ListChecks />
                      Việc cần làm ngay
                    </h3>
                    <button type="button" className="it" onClick={() => setTab('rep')}>
                      <span className="cic" style={{ '--c': '#e0702a' } as React.CSSProperties}>
                        <Inbox />
                      </span>
                      <div className="tx">
                        <b>{pendingReportsCount} báo cáo chờ duyệt</b>
                        <small>Duyệt để cập nhật điểm số</small>
                      </div>
                      <ChevronRight className="ch" />
                    </button>

                    <button type="button" className="it" onClick={() => setTab('unl')}>
                      <span className="cic" style={{ '--c': '#7c4dbd' } as React.CSSProperties}>
                        <Undo2 />
                      </span>
                      <div className="tx">
                        <b>{openUnlistsCount} yêu cầu gỡ số</b>
                        <small>Hạn xử lý 3 ngày làm việc</small>
                      </div>
                      <ChevronRight className="ch" />
                    </button>

                    <button type="button" className="it" onClick={() => setTab('cm')}>
                      <span className="cic" style={{ '--c': '#c2261d' } as React.CSSProperties}>
                        <Flag />
                      </span>
                      <div className="tx">
                        <b>{flaggedCommentsCount} bình luận bị gắn cờ</b>
                        <small>Có link hoặc dấu hiệu vi phạm</small>
                      </div>
                      <ChevronRight className="ch" />
                    </button>
                  </div>

                  <div className="cd">
                    <h3>
                      <History />
                      Hoạt động gần đây
                      <button
                        type="button"
                        className="r"
                        style={{ background: 'none', border: 0, cursor: 'pointer' }}
                        onClick={() => setTab('log')}
                      >
                        Xem nhật ký
                      </button>
                    </h3>
                    {logs.length === 0 ? (
                      <div style={{ color: 'var(--mu)', padding: '12px 0' }}>
                        Chưa có thao tác nào.
                      </div>
                    ) : (
                      logs.slice(0, 4).map((l) => (
                        <div
                          key={l.id}
                          style={{ padding: '7px 0', borderBottom: '1px solid var(--ln)' }}
                        >
                          <b style={{ fontSize: 'calc(13.5px * var(--fs, 1))' }}>{l.action}</b>
                          <div
                            style={{
                              fontSize: 'calc(12px * var(--fs, 1))',
                              color: 'var(--mu)',
                            }}
                          >
                            {timeAgoVi(l.createdAtMs)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Pinned Hot Numbers */}
                {appConfig.pinnedPhones.length > 0 && (
                  <div className="cd" style={{ marginTop: 12 }}>
                    <h3>
                      <Pin />
                      Đang ghim cảnh báo nóng
                      <span className="r">hiện trên app</span>
                    </h3>
                    {appConfig.pinnedPhones.map((pinned) => {
                      const rec = phones.find((x) => x.phone === pinned);
                      const lv = rec
                        ? getRiskLevel(rec.score, appConfig.dangerMin, appConfig.warnMin)
                        : 'danger';
                      return (
                        <div key={pinned} className="it" style={{ cursor: 'default' }}>
                          <span className="cic" style={{ '--c': '#c2261d' } as React.CSSProperties}>
                            <Pin />
                          </span>
                          <div className="tx">
                            <b>{formatPhone(pinned)}</b>
                            <small>
                              {rec
                                ? `${SCAM_CATEGORIES[getTopCategory(rec)]?.label || 'Lừa đảo'} · ${rec.reports} báo cáo`
                                : 'Đang ghim nổi bật trên Trang chủ'}
                            </small>
                          </div>
                          {rec && <span className={`pl ${lv}`}>{rec.score}</span>}
                          <button
                            type="button"
                            className="bt"
                            onClick={() => onCheckPhone(pinned)}
                          >
                            Xem
                          </button>
                          <button
                            type="button"
                            className="bt o"
                            onClick={() => void handleTogglePinPhone(pinned)}
                          >
                            Bỏ ghim
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: REPORTS MODERATION */}
            {tab === 'rep' && (
              <div>
                <label className="fld">
                  <Search />
                  <input
                    type="text"
                    value={repSearch}
                    onChange={(e) => setRepSearch(e.target.value)}
                    placeholder="Tìm số điện thoại, khu vực hoặc nội dung…"
                  />
                </label>

                <div className="ch2">
                  {[
                    { id: 'pending' as const, label: `Chờ duyệt · ${pendingReportsCount}` },
                    {
                      id: 'approved' as const,
                      label: `Đã duyệt · ${
                        reports.filter((r) => (r.moderationStatus || 'approved') === 'approved').length
                      }`,
                    },
                    {
                      id: 'rejected' as const,
                      label: `Từ chối · ${
                        reports.filter((r) => r.moderationStatus === 'rejected').length
                      }`,
                    },
                    { id: 'all' as const, label: `Tất cả · ${reports.length}` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`chp ${repFilter === f.id ? 'on' : ''}`}
                      onClick={() => setRepFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="cd">
                  <h3>
                    <Inbox />
                    Danh sách báo cáo
                    <span className="r">{filteredReports.length} báo cáo</span>
                  </h3>

                  {filteredReports.length === 0 ? (
                    <div style={{ padding: 30, textAlign: 'center', color: 'var(--mu)' }}>
                      {repFilter === 'pending'
                        ? 'Đã duyệt hết. Làm tốt lắm!'
                        : 'Không có báo cáo nào phù hợp.'}
                    </div>
                  ) : (
                    filteredReports.map((rep) => {
                      const st = rep.moderationStatus || 'approved';
                      const cat = SCAM_CATEGORIES[rep.category] || SCAM_CATEGORIES.other;
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          className="it"
                          onClick={() => setDetailReport(rep)}
                        >
                          <span
                            className="cic"
                            style={{ '--c': cat.color } as React.CSSProperties}
                          >
                            {getCatIcon(rep.category)}
                          </span>
                          <div className="tx">
                            <b>{formatPhone(rep.phone)}</b>
                            <small>
                              {cat.label} · {rep.area} · {timeAgoVi(rep.createdAtMs)}
                              {rep.amount > 0 ? ` · ${formatMoneyVnd(rep.amount)}` : ''}
                            </small>
                          </div>
                          <span
                            className={`pl ${
                              st === 'approved' ? 'safe' : st === 'rejected' ? 'danger' : 'warn'
                            }`}
                          >
                            {st === 'approved' ? 'Đã duyệt' : st === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                          </span>
                          <ChevronRight className="ch" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: UNLIST KANBAN */}
            {tab === 'unl' && (
              <div>
                <div className="ch2">
                  <button
                    type="button"
                    className={`chp ${unlSubTab === 'open' ? 'on' : ''}`}
                    onClick={() => setUnlSubTab('open')}
                  >
                    Đang xử lý · {openUnlistsCount}
                  </button>
                  <button
                    type="button"
                    className={`chp ${unlSubTab === 'done' ? 'on' : ''}`}
                    onClick={() => setUnlSubTab('done')}
                  >
                    Đã xử lý · {doneUnlistsCount}
                  </button>
                </div>

                {unlSubTab === 'open' ? (
                  <div className="kb">
                    {[
                      { key: 'pending' as const, title: 'Đã tiếp nhận', dot: '#e0702a' },
                      { key: 'verifying' as const, title: 'Đang xác minh', dot: '#2b7bbf' },
                      { key: 'approved' as const, title: 'Có kết quả', dot: '#15803d' },
                    ].map((col) => {
                      const colItems = unlists.filter((u) => u.status === col.key);
                      return (
                        <div className="col" key={col.key}>
                          <b>
                            <span>
                              <span className="dot-c" style={{ background: col.dot }} />
                              {col.title}
                            </span>
                            <span className="pl mu">{colItems.length}</span>
                          </b>

                          {colItems.length === 0 ? (
                            <small style={{ color: 'var(--mu)' }}>Trống</small>
                          ) : (
                            colItems.map((u) => {
                              const roleLabel =
                                UNLIST_ROLES.find((r) => r.key === u.role)?.label || u.role;
                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  className="kc"
                                  onClick={() => {
                                    setActiveUnlist(u);
                                    setUnlistNoteInput(u.adminNote || '');
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <b>{formatPhone(u.phone)}</b>
                                    <span
                                      className={`pl ${
                                        u.status === 'approved'
                                          ? 'safe'
                                          : u.status === 'verifying'
                                          ? 'warn'
                                          : 'mu'
                                      }`}
                                      style={{ marginLeft: 'auto' }}
                                    >
                                      {u.ticketCode}
                                    </span>
                                  </div>
                                  <small style={{ color: 'var(--mu)' }}>
                                    {u.contactName} · {roleLabel}
                                  </small>
                                </button>
                              );
                            })
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="cd">
                    {doneUnlistsCount === 0 ? (
                      <div style={{ padding: 24, textAlign: 'center', color: 'var(--mu)' }}>
                        Chưa có hồ sơ nào xử lý xong.
                      </div>
                    ) : (
                      unlists
                        .filter((u) => u.status === 'approved' || u.status === 'rejected')
                        .map((u) => {
                          const roleLabel =
                            UNLIST_ROLES.find((r) => r.key === u.role)?.label || u.role;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              className="it"
                              onClick={() => {
                                setActiveUnlist(u);
                                setUnlistNoteInput(u.adminNote || '');
                              }}
                            >
                              <span
                                className="cic"
                                style={{
                                  '--c': u.status === 'approved' ? 'var(--safe)' : 'var(--danger)',
                                } as React.CSSProperties}
                              >
                                {u.status === 'approved' ? <Check /> : <X />}
                              </span>
                              <div className="tx">
                                <b>{formatPhone(u.phone)}</b>
                                <small>
                                  {u.ticketCode} · {u.contactName} · {roleLabel}
                                </small>
                              </div>
                              <span className={`pl ${u.status === 'approved' ? 'safe' : 'danger'}`}>
                                {u.status === 'approved' ? 'Đã gỡ' : 'Từ chối'}
                              </span>
                              <ChevronRight className="ch" />
                            </button>
                          );
                        })
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: PHONE NUMBERS CATALOG */}
            {tab === 'ph' && (
              <div>
                <label className="fld">
                  <Search />
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phSearch}
                    onChange={(e) => setPhSearch(e.target.value)}
                    placeholder="Tìm số điện thoại…"
                  />
                </label>

                <div className="ch2">
                  {[
                    { id: 'all' as const, label: 'Tất cả' },
                    { id: 'danger' as const, label: 'Lừa đảo' },
                    { id: 'warn' as const, label: 'Nghi ngờ' },
                    { id: 'safe' as const, label: 'An toàn' },
                    { id: 'pinned' as const, label: `Đã ghim · ${appConfig.pinnedPhones.length}` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`chp ${phFilter === f.id ? 'on' : ''}`}
                      onClick={() => setPhFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="cd">
                  {filteredPhones.length === 0 ? (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--mu)' }}>
                      Không tìm thấy số nào.
                    </div>
                  ) : (
                    filteredPhones.map((p) => {
                      const lv = getRiskLevel(p.score, appConfig.dangerMin, appConfig.warnMin);
                      const isPinned = appConfig.pinnedPhones.includes(p.phone);
                      const topCat = getTopCategory(p);
                      const cat = SCAM_CATEGORIES[topCat] || SCAM_CATEGORIES.other;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className="it"
                          onClick={() => setDetailPhone(p)}
                        >
                          <span
                            className="cic"
                            style={{ '--c': cat.color } as React.CSSProperties}
                          >
                            {getCatIcon(topCat)}
                          </span>
                          <div className="tx">
                            <b>
                              {formatPhone(p.phone)}
                              {isPinned ? ' 📌' : ''}
                            </b>
                            <small>
                              {cat.label} · {p.reports} báo cáo · {p.views} tra cứu
                            </small>
                          </div>
                          <span className={`pl ${lv}`}>{p.score}</span>
                          <ChevronRight className="ch" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: COMMENTS MODERATION */}
            {tab === 'cm' && (
              <div>
                <div className="ch2">
                  {[
                    { id: 'all' as const, label: `Tất cả · ${comments.length}` },
                    { id: 'flagged' as const, label: `Bị gắn cờ · ${flaggedCommentsCount}` },
                    {
                      id: 'hidden' as const,
                      label: `Đã ẩn · ${comments.filter((c) => c.comment.flagCount >= 10).length}`,
                    },
                    {
                      id: 'verified' as const,
                      label: `Đã xác minh · ${comments.filter((c) => c.comment.verified).length}`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`chp ${cmFilter === f.id ? 'on' : ''}`}
                      onClick={() => setCmFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredComments.length === 0 ? (
                  <div className="cd" style={{ textAlign: 'center', color: 'var(--mu)', padding: 28 }}>
                    Không còn bình luận nào khớp bộ lọc.
                  </div>
                ) : (
                  <div className="g">
                    {filteredComments.map((row) => {
                      const c = row.comment;
                      const isHidden = c.flagCount >= 10;
                      return (
                        <div
                          key={`${row.phoneDocId}-${c.id}`}
                          className="cd"
                          style={isHidden ? { opacity: 0.58 } : undefined}
                        >
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <b>{c.authorName}</b>
                            {c.verified && (
                              <span className="pl safe">
                                <BadgeCheck width={13} height={13} /> Đã xác minh
                              </span>
                            )}
                            <span style={{ color: 'var(--mu)', fontSize: 'calc(12px * var(--fs, 1))' }}>
                              về {formatPhone(row.phone)} · {timeAgoVi(c.createdAtMs)}
                            </span>
                            {c.flagCount > 0 && !isHidden && (
                              <span className="pl warn">{c.flagCount} cờ</span>
                            )}
                            {isHidden && <span className="pl danger">Đang ẩn</span>}
                          </div>

                          <p style={{ margin: '8px 0 12px', lineHeight: 1.5 }}>{c.content}</p>

                          <div className="row2">
                            <button
                              type="button"
                              className="bt"
                              disabled={busyId === c.id}
                              onClick={() =>
                                void handleCommentAction(row, isHidden ? 'restore' : 'hide')
                              }
                            >
                              {isHidden ? <Eye /> : <EyeOff />}
                              {isHidden ? 'Khôi phục' : 'Ẩn'}
                            </button>

                            <button
                              type="button"
                              className="bt"
                              disabled={busyId === c.id}
                              onClick={() =>
                                void handleCommentAction(row, c.verified ? 'unverify' : 'verify')
                              }
                            >
                              <BadgeCheck />
                              {c.verified ? 'Bỏ dấu' : 'Cấp dấu'}
                            </button>

                            <button
                              type="button"
                              className="bt"
                              onClick={() => onCheckPhone(row.phone)}
                            >
                              <Phone />
                              Xem số
                            </button>

                            <button
                              type="button"
                              className="bt o"
                              disabled={busyId === c.id}
                              onClick={() => setDeleteCommentTarget(row)}
                            >
                              <Trash2 />
                              Xóa
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: CONFIGURATION */}
            {tab === 'cfg' && (
              <div>
                <div className="g c2">
                  {/* Emergency Banner Config */}
                  <div className="cd">
                    <h3>
                      <Siren />
                      Banner khẩn cấp toàn app
                      <span className={`pl ${bannerState.tone} r`}>{bannerState.label}</span>
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={draftCfg.bannerOn}
                          onChange={(e) =>
                            setDraftCfg((prev) => ({ ...prev, bannerOn: e.target.checked }))
                          }
                          style={{ width: 18, height: 18, accentColor: 'var(--brand)', appearance: 'auto' }}
                        />
                        <span>Bật hiển thị banner khẩn cấp trên Trang chủ</span>
                      </label>

                      <textarea
                        rows={3}
                        maxLength={300}
                        value={draftCfg.bannerMsg}
                        onChange={(e) =>
                          setDraftCfg((prev) => ({ ...prev, bannerMsg: e.target.value }))
                        }
                        placeholder="Ví dụ: Cảnh báo làn sóng giả mạo shipper giao hàng…"
                        style={{
                          width: '100%',
                          padding: 12,
                          borderRadius: 13,
                          border: '1px solid var(--ln)',
                          background: 'var(--s2)',
                          outline: 0,
                        }}
                      />

                      <div className="row2">
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'calc(12.5px * var(--fs, 1))', fontWeight: 600 }}>
                          <span>Bắt đầu</span>
                          <input
                            type="datetime-local"
                            value={toDatetimeLocalValue(draftCfg.bannerFromMs)}
                            onChange={(e) =>
                              setDraftCfg((prev) => ({
                                ...prev,
                                bannerFromMs: e.target.value ? new Date(e.target.value).getTime() : 0,
                              }))
                            }
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 13,
                              border: '1px solid var(--ln)',
                              background: 'var(--s2)',
                            }}
                          />
                        </label>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'calc(12.5px * var(--fs, 1))', fontWeight: 600 }}>
                          <span>Kết thúc</span>
                          <input
                            type="datetime-local"
                            value={toDatetimeLocalValue(draftCfg.bannerToMs)}
                            onChange={(e) =>
                              setDraftCfg((prev) => ({
                                ...prev,
                                bannerToMs: e.target.value ? new Date(e.target.value).getTime() : 0,
                              }))
                            }
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 13,
                              border: '1px solid var(--ln)',
                              background: 'var(--s2)',
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Risk Thresholds */}
                  <div className="cd">
                    <h3>
                      <SlidersHorizontal />
                      Ngưỡng phân loại điểm rủi ro
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: 4 }}>
                          <span style={{ color: 'var(--danger)' }}>Lừa đảo (&ge;)</span>
                          <span>{draftCfg.dangerMin}/100</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={95}
                          value={draftCfg.dangerMin}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setDraftCfg((prev) => ({
                              ...prev,
                              dangerMin: v,
                              warnMin: Math.min(prev.warnMin, v - 5),
                            }));
                          }}
                          style={{ width: '100%', accentColor: 'var(--danger)', appearance: 'auto' }}
                        />
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: 4 }}>
                          <span style={{ color: 'var(--warn)' }}>Nghi ngờ (&ge;)</span>
                          <span>{draftCfg.warnMin}/100</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={Math.max(15, draftCfg.dangerMin - 5)}
                          value={draftCfg.warnMin}
                          onChange={(e) =>
                            setDraftCfg((prev) => ({ ...prev, warnMin: Number(e.target.value) }))
                          }
                          style={{ width: '100%', accentColor: 'var(--warn)', appearance: 'auto' }}
                        />
                      </div>

                      <div className="kv" style={{ margin: '4px 0 0' }}>
                        <div>
                          <small>An toàn (0–{draftCfg.warnMin - 1})</small>
                          <b style={{ color: 'var(--safe)' }}>{thresholdCounts.safe} số</b>
                        </div>
                        <div>
                          <small>Nghi ngờ ({draftCfg.warnMin}–{draftCfg.dangerMin - 1})</small>
                          <b style={{ color: 'var(--warn)' }}>{thresholdCounts.warn} số</b>
                        </div>
                        <div className="f">
                          <small>Lừa đảo ({draftCfg.dangerMin}–100)</small>
                          <b style={{ color: 'var(--danger)' }}>{thresholdCounts.danger} số</b>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="g c2" style={{ marginTop: 12 }}>
                  {/* Reject Reasons */}
                  <div className="cd">
                    <h3>
                      <MessageSquareX />
                      Mẫu lý do từ chối
                    </h3>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                      <input
                        type="text"
                        maxLength={120}
                        value={newReason}
                        onChange={(e) => setNewReason(e.target.value)}
                        placeholder="Thêm lý do mẫu…"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          padding: '10px 12px',
                          borderRadius: 13,
                          border: '1px solid var(--ln)',
                          background: 'var(--s2)',
                          outline: 0,
                        }}
                      />
                      <button
                        type="button"
                        className="bt p"
                        onClick={() => {
                          const clean = newReason.trim();
                          if (!clean) return;
                          setDraftCfg((prev) => ({
                            ...prev,
                            rejectReasons: [...prev.rejectReasons, clean],
                          }));
                          setNewReason('');
                        }}
                      >
                        <Plus />
                        Thêm
                      </button>
                    </div>

                    {draftCfg.rejectReasons.map((r, idx) => (
                      <div key={`${r}-${idx}`} className="it" style={{ cursor: 'default' }}>
                        <span className="cic" style={{ '--c': '#7c4dbd' } as React.CSSProperties}>
                          <Quote />
                        </span>
                        <div className="tx">
                          <b>{r}</b>
                          <small>Bấm chọn nhanh khi từ chối</small>
                        </div>
                        <button
                          type="button"
                          className="bt o"
                          style={{ padding: '7px 10px' }}
                          onClick={() =>
                            setDraftCfg((prev) => ({
                              ...prev,
                              rejectReasons: prev.rejectReasons.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Xóa lý do"
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Custom Scam Tips */}
                  <div className="cd">
                    <h3>
                      <Lightbulb />
                      Chiêu lừa cần biết (trên Trang chủ)
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                      <input
                        type="text"
                        maxLength={80}
                        value={newTipH}
                        onChange={(e) => setNewTipH(e.target.value)}
                        placeholder="Tiêu đề ngắn (VD: Giả danh shipper)…"
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 13,
                          border: '1px solid var(--ln)',
                          background: 'var(--s2)',
                          outline: 0,
                        }}
                      />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          maxLength={200}
                          value={newTipP}
                          onChange={(e) => setNewTipP(e.target.value)}
                          placeholder="Cách phòng tránh ngắn gọn…"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '10px 12px',
                            borderRadius: 13,
                            border: '1px solid var(--ln)',
                            background: 'var(--s2)',
                            outline: 0,
                          }}
                        />
                        <button
                          type="button"
                          className="bt p"
                          onClick={() => {
                            if (!newTipH.trim() || !newTipP.trim()) return;
                            setDraftCfg((prev) => ({
                              ...prev,
                              customTips: [
                                {
                                  id: `tip_${Date.now()}`,
                                  h: newTipH.trim(),
                                  p: newTipP.trim(),
                                },
                                ...prev.customTips,
                              ],
                            }));
                            setNewTipH('');
                            setNewTipP('');
                          }}
                        >
                          <Plus />
                          Thêm
                        </button>
                      </div>
                    </div>

                    {draftCfg.customTips.length === 0 ? (
                      <div style={{ color: 'var(--mu)', padding: '12px 0' }}>
                        Chưa thêm chiêu lừa tùy chỉnh nào.
                      </div>
                    ) : (
                      draftCfg.customTips.map((ct) => (
                        <div key={ct.id} className="it" style={{ cursor: 'default' }}>
                          <span className="cic" style={{ '--c': '#e0702a' } as React.CSSProperties}>
                            <Lightbulb />
                          </span>
                          <div className="tx">
                            <b>{ct.h}</b>
                            <small>{ct.p}</small>
                          </div>
                          <button
                            type="button"
                            className="bt o"
                            style={{ padding: '7px 10px' }}
                            onClick={() =>
                              setDraftCfg((prev) => ({
                                ...prev,
                                customTips: prev.customTips.filter((t) => t.id !== ct.id),
                              }))
                            }
                            aria-label="Xóa chiêu lừa"
                          >
                            <Trash2 />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Dedicated Verified Badge (Tích xanh) Configuration Section */}
                <div className="cd" style={{ marginTop: 12 }}>
                  <h3>
                    <BadgeCheck />
                    Cấu hình cấp dấu tích xanh
                    <span className="pl safe r">
                      {draftCfg.verifiedPhones.length} số · {draftVerifiedAccounts.length} tài khoản
                    </span>
                  </h3>
                  <p style={{ margin: '0 0 12px', color: 'var(--mu)', fontSize: 'calc(13px * var(--fs, 1))', lineHeight: 1.5 }}>
                    Quản lý riêng biệt danh sách số điện thoại chính thức (hiển thị tích xanh khi tra cứu) và tài khoản Google xác thực (hiện tích xanh trên hồ sơ &amp; bình luận). Nhớ bấm <b>Lưu cấu hình</b> bên dưới để áp dụng.
                  </p>

                  <div className="g c2">
                    {/* Verified Phones Card */}
                    <div
                      style={{
                        border: '1px solid var(--ln)',
                        borderRadius: 18,
                        padding: 14,
                        background: 'var(--s2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="cic" style={{ '--c': '#2563eb' } as React.CSSProperties}>
                          <Phone />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <b style={{ display: 'block', fontSize: 'calc(14.5px * var(--fs, 1))' }}>
                            Tích xanh Số điện thoại
                          </b>
                          <small style={{ color: 'var(--mu)' }}>
                            Tổng đài doanh nghiệp, ngân hàng, cơ quan chính thức
                          </small>
                        </div>
                        <span className="pl safe">{draftCfg.verifiedPhones.length}/50</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                          type="tel"
                          inputMode="tel"
                          maxLength={22}
                          value={newVPhone}
                          onChange={(e) => setNewVPhone(e.target.value)}
                          placeholder="Số điện thoại (VD: 0912345678, 19001234…)"
                          aria-label="Số điện thoại cấp tích xanh"
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 13,
                            border: '1px solid var(--ln)',
                            background: 'var(--sf)',
                            outline: 0,
                          }}
                        />
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            type="text"
                            maxLength={100}
                            value={newVPhoneLabel}
                            onChange={(e) => setNewVPhoneLabel(e.target.value)}
                            placeholder="Đơn vị / tổ chức xác thực…"
                            aria-label="Đơn vị sở hữu số điện thoại"
                            style={{
                              flex: 1,
                              minWidth: 0,
                              padding: '10px 12px',
                              borderRadius: 13,
                              border: '1px solid var(--ln)',
                              background: 'var(--sf)',
                              outline: 0,
                            }}
                          />
                          <button
                            type="button"
                            className="bt p"
                            onClick={() => {
                              const res = upsertVerifiedPhone(
                                draftCfg.verifiedPhones,
                                newVPhone,
                                newVPhoneLabel
                              );
                              if (!res.ok) {
                                onToast(res.error);
                                return;
                              }
                              setDraftCfg((prev) => ({ ...prev, verifiedPhones: res.next }));
                              setNewVPhone('');
                              setNewVPhoneLabel('');
                              onToast(
                                res.updated
                                  ? `Đã cập nhật nhãn tích xanh cho ${formatPhone(res.entry.phone)}. Bấm Lưu cấu hình để áp dụng.`
                                  : `Đã thêm ${formatPhone(res.entry.phone)} vào danh sách tích xanh. Bấm Lưu cấu hình để áp dụng.`
                              );
                            }}
                          >
                            <Plus />
                            Cấp
                          </button>
                        </div>
                      </div>

                      {draftCfg.verifiedPhones.length === 0 ? (
                        <div style={{ color: 'var(--mu)', padding: '10px 4px', fontSize: 'calc(13px * var(--fs, 1))' }}>
                          Chưa có số điện thoại nào được cấp tích xanh tùy chỉnh.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          {draftCfg.verifiedPhones.map((vp) => (
                            <div key={vp.phone} className="it" style={{ cursor: 'default' }}>
                              <span className="cic" style={{ '--c': '#2563eb' } as React.CSSProperties}>
                                <BadgeCheck />
                              </span>
                              <div className="tx">
                                <b style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  {formatPhone(vp.phone)}
                                  <VerifiedBadge title={vp.label} />
                                </b>
                                <small>{vp.label}</small>
                              </div>
                              <button
                                type="button"
                                className="bt"
                                style={{ padding: '6px 10px' }}
                                onClick={() => onCheckPhone(vp.phone)}
                              >
                                Xem
                              </button>
                              <button
                                type="button"
                                className="bt o"
                                style={{ padding: '7px 10px' }}
                                aria-label={`Thu hồi tích xanh ${formatPhone(vp.phone)}`}
                                onClick={() =>
                                  setDraftCfg((prev) => ({
                                    ...prev,
                                    verifiedPhones: prev.verifiedPhones.filter((x) => x.phone !== vp.phone),
                                  }))
                                }
                              >
                                <Trash2 />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Verified Accounts Card */}
                    <div
                      style={{
                        border: '1px solid var(--ln)',
                        borderRadius: 18,
                        padding: 14,
                        background: 'var(--s2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="cic" style={{ '--c': '#0b6e5f' } as React.CSSProperties}>
                          <UserCheck />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <b style={{ display: 'block', fontSize: 'calc(14.5px * var(--fs, 1))' }}>
                            Tích xanh Tài khoản
                          </b>
                          <small style={{ color: 'var(--mu)' }}>
                            Thành viên uy tín, gắn tích xanh trên hồ sơ &amp; bình luận
                          </small>
                        </div>
                        <span className="pl safe">{draftVerifiedAccounts.length}/50</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                          type="email"
                          maxLength={120}
                          value={newVEmail}
                          onChange={(e) => setNewVEmail(e.target.value)}
                          placeholder="Email Google (VD: ten@gmail.com)"
                          aria-label="Email tài khoản cấp tích xanh"
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 13,
                            border: '1px solid var(--ln)',
                            background: 'var(--sf)',
                            outline: 0,
                          }}
                        />
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            type="text"
                            maxLength={100}
                            value={newVNote}
                            onChange={(e) => setNewVNote(e.target.value)}
                            placeholder="Vai trò / ghi chú (không bắt buộc)…"
                            aria-label="Vai trò tài khoản tích xanh"
                            style={{
                              flex: 1,
                              minWidth: 0,
                              padding: '10px 12px',
                              borderRadius: 13,
                              border: '1px solid var(--ln)',
                              background: 'var(--sf)',
                              outline: 0,
                            }}
                          />
                          <button
                            type="button"
                            className="bt p"
                            onClick={() => {
                              const res = upsertVerifiedAccount(
                                draftVerifiedAccounts,
                                newVEmail,
                                newVNote
                              );
                              if (!res.ok) {
                                onToast(res.error);
                                return;
                              }
                              setDraftVerifiedAccounts(res.next);
                              setNewVEmail('');
                              setNewVNote('');
                              onToast(
                                res.updated
                                  ? `Đã cập nhật ghi chú cho ${res.entry.email}. Bấm Lưu cấu hình để áp dụng.`
                                  : `Đã thêm ${res.entry.email} vào danh sách tích xanh. Bấm Lưu cấu hình để áp dụng.`
                              );
                            }}
                          >
                            <Plus />
                            Cấp
                          </button>
                        </div>
                      </div>

                      {draftVerifiedAccounts.length === 0 ? (
                        <div style={{ color: 'var(--mu)', padding: '10px 4px', fontSize: 'calc(13px * var(--fs, 1))' }}>
                          Chưa có tài khoản Google nào được cấp tích xanh.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          {draftVerifiedAccounts.map((acc) => (
                            <div key={acc.email} className="it" style={{ cursor: 'default' }}>
                              <span className="cic" style={{ '--c': '#2563eb' } as React.CSSProperties}>
                                <UserCheck />
                              </span>
                              <div className="tx">
                                <b style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                  {acc.email}
                                  <ContributorVerifiedBadge title={acc.note} />
                                </b>
                                <small>{acc.note}</small>
                              </div>
                              <button
                                type="button"
                                className="bt o"
                                style={{ padding: '7px 10px' }}
                                aria-label={`Thu hồi tích xanh ${acc.email}`}
                                onClick={() =>
                                  setDraftVerifiedAccounts((prev) =>
                                    prev.filter((x) => x.email !== acc.email)
                                  )
                                }
                              >
                                <Trash2 />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Save / Export / Reset Bar */}
                <div
                  className="cd"
                  style={{
                    marginTop: 12,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="bt" onClick={handleExportJson}>
                      <Download />
                      Xuất JSON đồng bộ
                    </button>
                    <button type="button" className="bt o" onClick={() => setConfirmResetCfg(true)}>
                      <RotateCcw />
                      Đặt lại
                    </button>
                  </div>

                  <button
                    type="button"
                    className="bt p"
                    disabled={savingCfg}
                    onClick={() => void handleSaveConfig()}
                  >
                    <Save />
                    {savingCfg ? 'Đang lưu…' : 'Lưu cấu hình'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 7: AUDIT LOG */}
            {tab === 'log' && (
              <div className="cd">
                <h3>
                  <History />
                  Nhật ký thao tác
                </h3>
                {logs.length === 0 ? (
                  <div style={{ color: 'var(--mu)', padding: '24px 0', textAlign: 'center' }}>
                    Chưa có thao tác quản trị nào.
                  </div>
                ) : (
                  logs.map((entry) => (
                    <div key={entry.id} className="it" style={{ cursor: 'default' }}>
                      <span className="cic" style={{ '--c': '#0b6e5f' } as React.CSSProperties}>
                        <PenLine />
                      </span>
                      <div className="tx">
                        <b>{entry.action}</b>
                        <small>
                          {entry.actorEmail} · {timeAgoVi(entry.createdAtMs)}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation (.bn) */}
      <nav className="bn" aria-label="Điều hướng quản trị di động">
        <button
          type="button"
          className={tab === 'dash' ? 'on' : ''}
          onClick={() => setTab('dash')}
        >
          <LayoutDashboard />
          <span>Tổng quan</span>
        </button>

        <button
          type="button"
          className={tab === 'rep' ? 'on' : ''}
          onClick={() => setTab('rep')}
        >
          <Inbox />
          <span>Báo cáo</span>
          {pendingReportsCount > 0 && <span className="n">{pendingReportsCount}</span>}
        </button>

        <button
          type="button"
          className={`fab ${tab === 'unl' ? 'on' : ''}`}
          aria-label="Hồ sơ gỡ số"
          onClick={() => setTab('unl')}
        >
          <span>
            <Undo2 />
          </span>
        </button>

        <button
          type="button"
          className={tab === 'ph' ? 'on' : ''}
          onClick={() => setTab('ph')}
        >
          <Phone />
          <span>Số</span>
        </button>

        <button
          type="button"
          className={['cm', 'cfg', 'log'].includes(tab) ? 'on' : ''}
          onClick={() => setMoreSheetOpen(true)}
        >
          <LayoutGrid />
          <span>Thêm</span>
        </button>
      </nav>

      {/* MODALS (.mb > .md) */}

      {/* Bell Notifications Modal */}
      {bellOpen && (
        <div className="mb" onClick={() => setBellOpen(false)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Thông báo</h2>
            <button
              type="button"
              className="it"
              onClick={() => {
                setBellOpen(false);
                setTab('rep');
              }}
            >
              <span className="cic" style={{ '--c': '#e0702a' } as React.CSSProperties}>
                <Inbox />
              </span>
              <div className="tx">
                <b>{pendingReportsCount} báo cáo chờ duyệt</b>
                <small>Bấm để xử lý ngay</small>
              </div>
              <ChevronRight className="ch" />
            </button>

            <button
              type="button"
              className="it"
              onClick={() => {
                setBellOpen(false);
                setTab('unl');
              }}
            >
              <span className="cic" style={{ '--c': '#7c4dbd' } as React.CSSProperties}>
                <Undo2 />
              </span>
              <div className="tx">
                <b>{openUnlistsCount} yêu cầu gỡ số đang xử lý</b>
                <small>Bấm để kiểm tra tiến độ</small>
              </div>
              <ChevronRight className="ch" />
            </button>

            <button
              type="button"
              className="it"
              onClick={() => {
                setBellOpen(false);
                setTab('cm');
              }}
            >
              <span className="cic" style={{ '--c': '#c2261d' } as React.CSSProperties}>
                <Flag />
              </span>
              <div className="tx">
                <b>{flaggedCommentsCount} bình luận bị gắn cờ</b>
                <small>Bấm để kiểm duyệt</small>
              </div>
              <ChevronRight className="ch" />
            </button>

            <button type="button" className="bt w" onClick={() => setBellOpen(false)}>
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Mobile More Menu Modal */}
      {moreSheetOpen && (
        <div className="mb" onClick={() => setMoreSheetOpen(false)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Thêm</h2>
            {NAV.filter((n) => ['cm', 'cfg', 'log'].includes(n.id)).map((n) => (
              <button
                key={n.id}
                type="button"
                className="it"
                onClick={() => {
                  setTab(n.id);
                  setMoreSheetOpen(false);
                }}
              >
                <span className="cic" style={{ '--c': '#0b6e5f' } as React.CSSProperties}>
                  {n.icon}
                </span>
                <div className="tx">
                  <b>{n.label}</b>
                </div>
                {typeof n.badge === 'number' && n.badge > 0 && (
                  <span className="pl danger">{n.badge}</span>
                )}
                <ChevronRight className="ch" />
              </button>
            ))}

            <button
              type="button"
              className="it"
              onClick={() => {
                setMoreSheetOpen(false);
                onExitAdmin();
              }}
            >
              <span className="cic" style={{ '--c': '#5b6d69' } as React.CSSProperties}>
                <ArrowLeft />
              </span>
              <div className="tx">
                <b>Về ứng dụng người dùng</b>
                <small>Thoát giao diện quản trị</small>
              </div>
              <ChevronRight className="ch" />
            </button>
          </div>
        </div>
      )}

      {/* Report Detail Modal */}
      {detailReport && (
        <div className="mb" onClick={() => setDetailReport(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Báo cáo số {formatPhone(detailReport.phone)}</h2>
            <div className="kv">
              <div>
                <small>Số điện thoại</small>
                <b>{formatPhone(detailReport.phone)}</b>
              </div>
              <div>
                <small>Khu vực</small>
                <b>{detailReport.area}</b>
              </div>
              <div>
                <small>Loại lừa đảo</small>
                <b>{SCAM_CATEGORIES[detailReport.category]?.label || 'Khác'}</b>
              </div>
              <div>
                <small>Người gửi</small>
                <b>{detailReport.authorLabel}</b>
              </div>
              <div>
                <small>Thiệt hại</small>
                <b style={{ color: detailReport.amount > 0 ? 'var(--danger)' : 'inherit' }}>
                  {detailReport.amount > 0 ? formatMoneyVnd(detailReport.amount) : 'Chưa mất tiền'}
                </b>
              </div>
              <div>
                <small>Bằng chứng</small>
                <b>{detailReport.evidenceCount ? `${detailReport.evidenceCount} ảnh` : 'Không có'}</b>
              </div>
              <div className="f">
                <small>Nội dung mô tả</small>
                <b style={{ fontWeight: 500 }}>{detailReport.content}</b>
              </div>
              {detailReport.adminNote && (
                <div className="f">
                  <small>Ghi chú quản trị</small>
                  <b style={{ fontWeight: 500 }}>{detailReport.adminNote}</b>
                </div>
              )}
            </div>

            <button
              type="button"
              className="bt w"
              onClick={() => {
                const ph = detailReport.phone;
                setDetailReport(null);
                onCheckPhone(ph);
              }}
            >
              <Phone />
              Xem trang tra cứu số này
            </button>

            <div className="row2">
              {(detailReport.moderationStatus || 'approved') !== 'rejected' && (
                <button
                  type="button"
                  className="bt o"
                  disabled={busyId === detailReport.id}
                  onClick={() => {
                    setRejectTarget(detailReport);
                    setRejectReasonText(appConfig.rejectReasons[0] || '');
                    setDetailReport(null);
                  }}
                >
                  Từ chối
                </button>
              )}
              {(detailReport.moderationStatus || 'approved') !== 'approved' && (
                <button
                  type="button"
                  className="bt p"
                  disabled={busyId === detailReport.id}
                  onClick={() => void handleReportDecision(detailReport, 'approved')}
                >
                  <Check />
                  Duyệt báo cáo
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Report Modal */}
      {rejectTarget && (
        <div className="mb" onClick={() => setRejectTarget(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Từ chối báo cáo {formatPhone(rejectTarget.phone)}</h2>
            <div className="ch2" style={{ flexWrap: 'wrap', paddingBottom: 4 }}>
              {appConfig.rejectReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`chp ${rejectReasonText === r ? 'on' : ''}`}
                  onClick={() => setRejectReasonText(r)}
                >
                  {r}
                </button>
              ))}
            </div>
            <label>
              <span>Lý do từ chối</span>
              <textarea
                rows={3}
                value={rejectReasonText}
                onChange={(e) => setRejectReasonText(e.target.value)}
                placeholder="Nhập lý do từ chối…"
              />
            </label>
            <div className="row2">
              <button type="button" className="bt" onClick={() => setRejectTarget(null)}>
                Hủy
              </button>
              <button
                type="button"
                className="bt d"
                disabled={busyId === rejectTarget.id}
                onClick={() => void handleReportDecision(rejectTarget, 'rejected', rejectReasonText)}
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlist Ticket Detail Modal */}
      {activeUnlist && (
        <div className="mb" onClick={() => setActiveUnlist(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>
              Hồ sơ {activeUnlist.ticketCode} · {formatPhone(activeUnlist.phone)}
            </h2>

            {/* 3-Step Pipeline */}
            <div className="stp">
              <div className="on">
                <i>1</i>
                Tiếp nhận
              </div>
              <div className={activeUnlist.status !== 'pending' ? 'on' : ''}>
                <i>2</i>
                Xác minh
              </div>
              <div
                className={
                  activeUnlist.status === 'approved' || activeUnlist.status === 'rejected'
                    ? 'on'
                    : ''
                }
              >
                <i>3</i>
                {activeUnlist.status === 'rejected' ? 'Từ chối' : 'Kết quả'}
              </div>
            </div>

            <div className="kv">
              <div>
                <small>Số cần gỡ</small>
                <b>{formatPhone(activeUnlist.phone)}</b>
              </div>
              <div>
                <small>Vai trò</small>
                <b>
                  {UNLIST_ROLES.find((r) => r.key === activeUnlist.role)?.label || activeUnlist.role}
                </b>
              </div>
              <div>
                <small>Người liên hệ</small>
                <b>{activeUnlist.contactName}</b>
              </div>
              <div>
                <small>Email</small>
                <b>{activeUnlist.contactEmail}</b>
              </div>
              <div className="f">
                <small>Lý do gỡ ({activeUnlist.reportsSnapshot} báo cáo lúc gửi)</small>
                <b style={{ fontWeight: 500 }}>
                  {activeUnlist.reason}
                  {activeUnlist.note ? ` · ${activeUnlist.note}` : ''}
                </b>
              </div>
              {activeUnlist.evidenceNames.length > 0 && (
                <div className="f">
                  <small>Tệp minh chứng</small>
                  <b style={{ fontWeight: 500 }}>{activeUnlist.evidenceNames.join(', ')}</b>
                </div>
              )}
            </div>

            <button
              type="button"
              className="bt w"
              onClick={() => {
                const ph = activeUnlist.phone;
                setActiveUnlist(null);
                onCheckPhone(ph);
              }}
            >
              <Phone />
              Xem trang tra cứu số này
            </button>

            <div className="ch2" style={{ flexWrap: 'wrap', paddingBottom: 0 }}>
              {appConfig.rejectReasons.slice(0, 3).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`chp ${unlistNoteInput === r ? 'on' : ''}`}
                  onClick={() => setUnlistNoteInput(r)}
                >
                  + {r}
                </button>
              ))}
            </div>

            <label>
              <span>Phản hồi cho chủ thuê bao</span>
              <input
                type="text"
                value={unlistNoteInput}
                onChange={(e) => setUnlistNoteInput(e.target.value)}
                placeholder="Ghi chú phản hồi cho chủ thuê bao…"
              />
            </label>

            <div className="row2">
              <button
                type="button"
                className="bt"
                disabled={busyId === activeUnlist.id}
                onClick={() => void handleUnlistDecision(activeUnlist, 'verifying', unlistNoteInput)}
              >
                <Clock />
                Xác minh
              </button>
              <button
                type="button"
                className="bt o"
                disabled={busyId === activeUnlist.id}
                onClick={() => void handleUnlistDecision(activeUnlist, 'rejected', unlistNoteInput)}
              >
                <X />
                Từ chối
              </button>
              <button
                type="button"
                className="bt p"
                disabled={busyId === activeUnlist.id}
                onClick={() => void handleUnlistDecision(activeUnlist, 'approved', unlistNoteInput)}
              >
                <Check />
                Gỡ số
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phone Detail Modal */}
      {detailPhone && (() => {
        const lv = getRiskLevel(detailPhone.score, appConfig.dangerMin, appConfig.warnMin);
        const isPinned = appConfig.pinnedPhones.includes(detailPhone.phone);
        const cat = SCAM_CATEGORIES[getTopCategory(detailPhone)] || SCAM_CATEGORIES.other;
        return (
          <div className="mb" onClick={() => setDetailPhone(null)}>
            <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <h2>{formatPhone(detailPhone.phone)}</h2>

              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div
                  className="ring"
                  style={
                    {
                      '--p': detailPhone.score,
                      '--c': getLevelCssVar(lv),
                    } as React.CSSProperties
                  }
                >
                  <span>{detailPhone.score}</span>
                </div>
                <div>
                  <span className={`pl ${lv}`}>{RISK_LABELS[lv]}</span>
                  <div style={{ marginTop: 8, color: 'var(--mu)' }}>
                    {detailPhone.reports} lượt báo cáo · {detailPhone.views} tra cứu
                  </div>
                </div>
              </div>

              <div className="kv">
                <div>
                  <small>Loại chính</small>
                  <b>{cat.label}</b>
                </div>
                <div>
                  <small>Trạng thái</small>
                  <b>
                    {detailPhone.status === 'verified_safe'
                      ? 'An toàn đã xác minh'
                      : detailPhone.status === 'unlisted'
                      ? 'Đã gỡ cảnh báo'
                      : isPinned
                      ? 'Đang ghim cảnh báo nóng'
                      : 'Bình thường'}
                  </b>
                </div>
              </div>

              <button
                type="button"
                className="bt w"
                onClick={() => {
                  setEditingPhone(detailPhone);
                  setEditScore(detailPhone.score);
                  setEditStatus(detailPhone.status);
                  setDetailPhone(null);
                }}
              >
                <Pencil />
                Sửa điểm & trạng thái
              </button>

              <button
                type="button"
                className="bt w"
                onClick={() => {
                  const ph = detailPhone.phone;
                  setDetailPhone(null);
                  onCheckPhone(ph);
                }}
              >
                <Phone />
                Mở trang tra cứu công khai
              </button>

              <div className="row2">
                <button
                  type="button"
                  className="bt"
                  onClick={() => {
                    void handleTogglePinPhone(detailPhone.phone);
                    setDetailPhone(null);
                  }}
                >
                  {isPinned ? 'Bỏ ghim' : 'Ghim nóng'}
                </button>
                <button
                  type="button"
                  className="bt"
                  disabled={busyId === detailPhone.id}
                  onClick={() => void handleToggleSafePhone(detailPhone)}
                >
                  {detailPhone.status === 'verified_safe' ? 'Bỏ danh sách an toàn' : 'Đánh dấu an toàn'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Edit Phone Score & Status Modal */}
      {editingPhone && (
        <div className="mb" onClick={() => setEditingPhone(null)}>
          <div className="md" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Điều chỉnh số {formatPhone(editingPhone.phone)}</h2>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: 6 }}>
                <span>Điểm rủi ro</span>
                <span>{editScore}/100</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={editScore}
                onChange={(e) => setEditScore(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--brand)', appearance: 'auto' }}
              />
            </div>

            <div>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Trạng thái xác thực</div>
              <div className="ch2" style={{ paddingBottom: 0 }}>
                {[
                  { id: 'active' as const, label: 'Hoạt động' },
                  { id: 'verified_safe' as const, label: 'An toàn' },
                  { id: 'unlisted' as const, label: 'Đã gỡ' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chp ${editStatus === opt.id ? 'on' : ''}`}
                    onClick={() => setEditStatus(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="row2">
              <button type="button" className="bt" onClick={() => setEditingPhone(null)}>
                Hủy
              </button>
              <button
                type="button"
                className="bt p"
                disabled={busyId === editingPhone.id}
                onClick={() => void handleSavePhoneEdit()}
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Comment Modal */}
      {deleteCommentTarget && (
        <div className="mb" onClick={() => setDeleteCommentTarget(null)}>
          <div className="md" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Xóa bình luận này?</h2>
            <p style={{ margin: 0, color: 'var(--mu)', lineHeight: 1.5 }}>
              Hành động này sẽ xóa vĩnh viễn bình luận của {deleteCommentTarget.comment.authorName}.
            </p>
            <div className="row2">
              <button type="button" className="bt" onClick={() => setDeleteCommentTarget(null)}>
                Giữ lại
              </button>
              <button
                type="button"
                className="bt d"
                disabled={busyId === deleteCommentTarget.comment.id}
                onClick={() => void handleCommentAction(deleteCommentTarget, 'delete')}
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Config Modal */}
      {confirmResetCfg && (
        <div className="mb" onClick={() => setConfirmResetCfg(false)}>
          <div className="md" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Đặt lại cấu hình về mặc định?</h2>
            <p style={{ margin: 0, color: 'var(--mu)', lineHeight: 1.5 }}>
              Các ngưỡng cảnh báo, biểu ngữ khẩn, lý do từ chối và mẹo tùy chỉnh sẽ trở về giá trị
              ban đầu.
            </p>
            <div className="row2">
              <button type="button" className="bt" onClick={() => setConfirmResetCfg(false)}>
                Hủy
              </button>
              <button
                type="button"
                className="bt d"
                disabled={savingCfg}
                onClick={() => void handleResetConfig()}
              >
                Đặt lại ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
