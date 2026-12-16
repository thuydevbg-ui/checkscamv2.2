import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BellOff, CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import {
  auth,
  isAdminEmail,
  loginWithGoogle,
  logoutUser,
  onAuthStateChanged,
  testConnection,
  type User,
} from './firebase';
import {
  formatPhone,
  getCarrierLabel,
  GOV_NUMBERS,
  normalizePhone,
  timeAgoVi,
} from './data/phoneIntelligence';
import {
  addBlockedPhoneCloud,
  checkSeededStatus,
  clearUserHistoryCloud,
  DEFAULT_APP_CONFIG,
  deleteOwnComment,
  fetchMySubmittedReports,
  fetchMyUnlistRequests,
  fetchPhoneComments,
  fetchUserPrivateState,
  flagComment,
  getUserVoteOnPhone,
  incrementPhoneView,
  lookupPhone,
  postCommentReply,
  postPhoneComment,
  removeBlockedPhoneCloud,
  saveAppConfigAdmin,
  saveUserHistoryEntry,
  saveUserSettings,
  seedCommunityData,
  submitScamReport,
  submitUnlistRequest,
  subscribeAppConfig,
  subscribeGlobalStats,
  subscribeLatestReports,
  toggleCommentLike,
  votePhoneReputation,
} from './services/checksoService';
import type {
  AppConfig,
  BlockedEntry,
  GlobalStats,
  HistoryEntry,
  PhoneComment,
  PhoneRecord,
  ReportChannel,
  ReportWhenLabel,
  ScamCategoryKey,
  ScamReportItem,
  UnlistRequestItem,
  UserSettings,
  ViewName,
} from './types';
import { AccountView } from './components/AccountView';
import { AdminModerationView } from './components/AdminModerationView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedView } from './components/FeedView';
import { HistoryAndBlockedView } from './components/HistoryAndBlockedView';
import { HomeView } from './components/HomeView';
import {
  LawDetailView,
  LawHubView,
  LegalPeekModal,
  TermsAndPrivacyView,
  TipsView,
} from './components/LegalViews';
import { MobileTabBar, PcFooter, PcSubBar, TopBar } from './components/Navigation';
import { OfflineIndicator } from './components/PWAControls';
import { ReportDoneView, ReportView, type SubmittedReportSummary } from './components/ReportView';
import { ResultView } from './components/ResultView';
import ScannerOverlay from './components/ScannerOverlay';
import ShareCardModal from './components/ShareCardModal';
import { ToolModal } from './components/ToolModals';
import { ToolsCenterView, type ActiveToolType } from './components/ToolsCenterView';
import { UnlistDoneView, UnlistFormView } from './components/UnlistViews';
import { downloadBlockedVCard } from './utils/appPolishUtils';
import { findVerifiedPhone, sha256Hex } from './utils/verifiedBadgeUtils';

const LS_KEYS = {
  history: 'checkso_history_v1',
  blocked: 'checkso_blocked_v1',
  settings: 'checkso_settings_v1',
  dark: 'checkso_dark_v1',
  quiz: 'checkso_quiz_done_v1',
  fam: 'checkso_fam_done_v1',
  fs: 'checkso_fs_v1',
  seenNotif: 'checkso_seen_notif_v1',
  tipsSaved: 'checkso_tips_saved_v1',
};

function readJsonLs<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function extractFriendlyError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message);
    if (parsed?.error) {
      if (String(parsed.error).includes('permission')) {
        return 'Cần đăng nhập Google hợp lệ để thực hiện thao tác này.';
      }
      return String(parsed.error);
    }
  } catch {
    // plain error
  }
  const msg = err.message || fallback;
  if (msg.includes('auth/popup-blocked')) {
    return 'Trình duyệt đang chặn cửa sổ đăng nhập. Vui lòng bật cho phép popup rồi thử lại.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return 'Tên miền hiện tại chưa được cấp phép xác thực Firebase.';
  }
  if (msg.includes('auth/cancelled-popup-request')) {
    return 'popup-closed';
  }
  return msg;
}

interface NotificationItem {
  key: string;
  kind: 'unlist' | 'report';
  title: string;
  subtitle: string;
  statusTone: 'approved' | 'rejected' | 'verifying';
  timeMs: number;
  phone: string;
  ticket?: UnlistRequestItem;
}

function CheckSoApp() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewName>('home');
  const [viewStack, setViewStack] = useState<ViewName[]>([]);

  const [darkMode, setDarkMode] = useState<boolean>(() => readJsonLs(LS_KEYS.dark, false));
  const [fontScale, setFontScale] = useState<number>(() => {
    const raw = readJsonLs<number>(LS_KEYS.fs, 1);
    return typeof raw === 'number' && raw >= 0.9 && raw <= 1.5 ? raw : 1;
  });
  const [quizDone, setQuizDone] = useState<boolean>(() => readJsonLs(LS_KEYS.quiz, false));
  const [famDone, setFamDone] = useState<boolean>(() => readJsonLs(LS_KEYS.fam, false));

  const [history, setHistory] = useState<HistoryEntry[]>(() => readJsonLs(LS_KEYS.history, []));
  const [blocked, setBlocked] = useState<BlockedEntry[]>(() => readJsonLs(LS_KEYS.blocked, []));
  const [settings, setSettings] = useState<UserSettings>(() =>
    readJsonLs(LS_KEYS.settings, {
      alert: true,
      autoblock: false,
      anon: true,
      myReportsCount: 0,
    })
  );

  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [bannerDismissedMsg, setBannerDismissedMsg] = useState<string>('');
  const [userEmailHash, setUserEmailHash] = useState<string>('');

  const [stats, setStats] = useState<GlobalStats>({
    totalReports: 0,
    totalPhones: 0,
    checksToday: 0,
  });
  const [reports, setReports] = useState<ScamReportItem[]>([]);
  const [isSeeded, setIsSeeded] = useState<boolean | null>(null);
  const [myUnlistRequests, setMyUnlistRequests] = useState<UnlistRequestItem[]>([]);
  const [myReports, setMyReports] = useState<ScamReportItem[]>([]);

  const [activeRecord, setActiveRecord] = useState<PhoneRecord | null>(null);
  const [activeComments, setActiveComments] = useState<PhoneComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [userVote, setUserVote] = useState<'safe' | 'scam' | null>(null);

  const [scannerState, setScannerState] = useState<{
    phone: string;
    promise: Promise<PhoneRecord>;
  } | null>(null);
  const [shareTarget, setShareTarget] = useState<PhoneRecord | null>(null);
  const [legalPeekId, setLegalPeekId] = useState<string | null>(null);
  const [activeLawId, setActiveLawId] = useState<string>('174');
  const [lastReportSummary, setLastReportSummary] = useState<SubmittedReportSummary | null>(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [seenNotifKeys, setSeenNotifKeys] = useState<string[]>(() =>
    readJsonLs(LS_KEYS.seenNotif, [])
  );

  const [activeTool, setActiveTool] = useState<ActiveToolType | null>(null);
  const [reportPrefillPhone, setReportPrefillPhone] = useState('');
  const [unlistPrefillPhone, setUnlistPrefillPhone] = useState('');
  const [activeTicket, setActiveTicket] = useState<UnlistRequestItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sync dark mode class & data-theme attribute
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem(LS_KEYS.dark, JSON.stringify(darkMode));
  }, [darkMode]);

  // Sync font scaling (--fs & data-fsl)
  useEffect(() => {
    document.documentElement.style.setProperty('--fs', String(fontScale));
    document.documentElement.dataset.fsl = fontScale > 1.04 ? '1' : '0';
    localStorage.setItem(LS_KEYS.fs, JSON.stringify(fontScale));
  }, [fontScale]);

  // Persist local copies
  useEffect(() => {
    localStorage.setItem(LS_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.blocked, JSON.stringify(blocked));
  }, [blocked]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.seenNotif, JSON.stringify(seenNotifKeys));
  }, [seenNotifKeys]);

  useEffect(() => {
    let cancelled = false;
    if (!user?.email) {
      setUserEmailHash('');
      return;
    }
    sha256Hex(user.email)
      .then((h) => {
        if (!cancelled) setUserEmailHash(h);
      })
      .catch(() => {
        if (!cancelled) setUserEmailHash('');
      });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  // Boot Firebase listeners and auth observer
  useEffect(() => {
    testConnection().catch(() => {});

    checkSeededStatus()
      .then((seeded) => setIsSeeded(seeded))
      .catch(() => setIsSeeded(false));

    let unsubStats: (() => void) | undefined;
    let unsubReports: (() => void) | undefined;
    let unsubConfig: (() => void) | undefined;

    try {
      unsubStats = subscribeGlobalStats((s) => setStats(s));
      unsubReports = subscribeLatestReports((list) => setReports(list));
      unsubConfig = subscribeAppConfig((cfg) => setAppConfig(cfg));
    } catch {
      // Handled gracefully
    }

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const [priv, tickets, userReports] = await Promise.all([
            fetchUserPrivateState(u.uid),
            fetchMyUnlistRequests(),
            fetchMySubmittedReports(u.uid),
          ]);
          setSettings((prev) => ({
            ...priv.settings,
            myReportsCount: Math.max(prev.myReportsCount, priv.settings.myReportsCount),
          }));
          if (priv.history.length > 0) {
            setHistory((prev) => {
              const merged = new Map<string, HistoryEntry>();
              [...priv.history, ...prev].forEach((item) => {
                const ex = merged.get(item.phone);
                if (!ex || item.atMs > ex.atMs) merged.set(item.phone, item);
              });
              return Array.from(merged.values())
                .sort((a, b) => b.atMs - a.atMs)
                .slice(0, 50);
            });
          }
          if (priv.blocked.length > 0) {
            setBlocked((prev) => {
              const merged = new Map<string, BlockedEntry>();
              [...priv.blocked, ...prev].forEach((item) => {
                if (!merged.has(item.phone)) merged.set(item.phone, item);
              });
              return Array.from(merged.values()).sort((a, b) => b.atMs - a.atMs);
            });
          }
          setMyUnlistRequests(tickets);
          setMyReports(userReports);
        } catch {
          // Keep local state if cloud fetch fails
        }
      } else {
        setMyUnlistRequests([]);
        setMyReports([]);
      }
    });

    return () => {
      unsubAuth();
      unsubStats?.();
      unsubReports?.();
      unsubConfig?.();
    };
  }, []);

  const navigate = useCallback((next: ViewName) => {
    setView((curr) => {
      if (curr !== next) {
        setViewStack((prev) => [...prev.slice(-10), curr]);
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setViewStack((prev) => {
      if (prev.length === 0) {
        setView('home');
        return [];
      }
      const next = prev[prev.length - 1];
      setView(next);
      return prev.slice(0, -1);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLaw = useCallback(
    (lawId: string) => {
      setActiveLawId(lawId);
      navigate('lawDetail');
    },
    [navigate]
  );

  const handleLogin = useCallback(async () => {
    try {
      await loginWithGoogle();
      showToast('Đăng nhập Google thành công.');
    } catch (err) {
      const msg = extractFriendlyError(err, 'Không thể đăng nhập.');
      if (!msg.includes('popup-closed')) {
        showToast(msg);
      }
    }
  }, [showToast]);

  const handleLogout = useCallback(async () => {
    await logoutUser();
    showToast('Đã đăng xuất tài khoản.');
    if (view === 'admin') setView('home');
  }, [showToast, view]);

  const handleSeedSampleData = useCallback(async () => {
    if (!auth.currentUser) {
      await handleLogin();
      if (!auth.currentUser) return;
    }
    try {
      const seededNow = await seedCommunityData();
      setIsSeeded(true);
      showToast(
        seededNow
          ? 'Đã nạp thành công 6 số điện thoại cảnh báo mẫu.'
          : 'Dữ liệu mẫu đã được nạp trước đó.'
      );
    } catch (err) {
      showToast(extractFriendlyError(err, 'Không thể nạp dữ liệu mẫu.'));
    }
  }, [handleLogin, showToast]);

  const refreshPhoneDetails = useCallback(async (phone: string): Promise<PhoneRecord> => {
    setLoadingComments(true);
    try {
      const [rec, cmts, vote] = await Promise.all([
        lookupPhone(phone),
        fetchPhoneComments(phone),
        getUserVoteOnPhone(phone),
      ]);
      setActiveRecord(rec);
      setActiveComments(cmts);
      setUserVote(vote);
      return rec;
    } finally {
      setLoadingComments(false);
    }
  }, []);

  const finalizeLookupRecord = useCallback(
    (rec: PhoneRecord) => {
      setHistory((prev) => {
        const filtered = prev.filter((h) => h.phone !== rec.phone);
        return [{ phone: rec.phone, score: rec.score, atMs: Date.now() }, ...filtered].slice(0, 50);
      });
      if (auth.currentUser) {
        saveUserHistoryEntry(auth.currentUser.uid, rec.phone, rec.score).catch(() => {});
        incrementPhoneView(rec.phone).catch(() => {});
      }

      const isVerifiedSafePhone = Boolean(
        GOV_NUMBERS[rec.phone] ||
          rec.status === 'verified_safe' ||
          findVerifiedPhone(rec.phone, appConfig.verifiedPhones)
      );

      if (
        settings.autoblock &&
        rec.score >= 90 &&
        !isVerifiedSafePhone &&
        !blocked.some((b) => b.phone === rec.phone)
      ) {
        const entry: BlockedEntry = {
          phone: rec.phone,
          carrier: getCarrierLabel(rec.phone),
          atMs: Date.now(),
        };
        setBlocked((prev) => [entry, ...prev]);
        if (auth.currentUser) {
          addBlockedPhoneCloud(auth.currentUser.uid, rec.phone).catch(() => {});
        }
        showToast(`Đã tự động chặn ${formatPhone(rec.phone)} (điểm rủi ro ${rec.score}/100).`);
      }
    },
    [appConfig.verifiedPhones, blocked, settings.autoblock, showToast]
  );

  const handleCheckPhone = useCallback(
    (rawPhone: string) => {
      const norm = normalizePhone(rawPhone);
      if (!norm) return;
      const promise = refreshPhoneDetails(norm);
      setScannerState({ phone: norm, promise });
    },
    [refreshPhoneDetails]
  );

  const handleScannerComplete = useCallback(
    (rec: PhoneRecord) => {
      setScannerState(null);
      setActiveRecord(rec);
      finalizeLookupRecord(rec);
      navigate('result');
    },
    [finalizeLookupRecord, navigate]
  );

  const handleScannerError = useCallback(
    (msg: string) => {
      setScannerState(null);
      showToast(extractFriendlyError(new Error(msg), 'Không thể tra cứu số điện thoại.'));
    },
    [showToast]
  );

  const handleToggleBlock = useCallback(
    (phone: string) => {
      const exists = blocked.some((b) => b.phone === phone);
      if (exists) {
        setBlocked((prev) => prev.filter((b) => b.phone !== phone));
        if (auth.currentUser) {
          removeBlockedPhoneCloud(auth.currentUser.uid, phone).catch(() => {});
        }
        showToast(`Đã bỏ chặn ${formatPhone(phone)}.`);
      } else {
        const entry: BlockedEntry = {
          phone,
          carrier: getCarrierLabel(phone),
          atMs: Date.now(),
        };
        setBlocked((prev) => [entry, ...prev]);
        if (auth.currentUser) {
          addBlockedPhoneCloud(auth.currentUser.uid, phone).catch(() => {});
        }
        showToast(`Đã thêm ${formatPhone(phone)} vào danh sách chặn.`);
      }
    },
    [blocked, showToast]
  );

  const handleCopyPhone = useCallback(
    async (phone: string) => {
      try {
        await navigator.clipboard.writeText(phone);
        showToast(`Đã sao chép ${formatPhone(phone)}.`);
      } catch {
        showToast('Không thể truy cập clipboard tự động.');
      }
    },
    [showToast]
  );

  const requireAuthOrLogin = useCallback(async (): Promise<boolean> => {
    if (auth.currentUser) return true;
    await handleLogin();
    return Boolean(auth.currentUser);
  }, [handleLogin]);

  const handleVote = useCallback(
    async (phone: string, voteType: 'safe' | 'scam') => {
      if (!(await requireAuthOrLogin())) return;
      try {
        await votePhoneReputation(phone, voteType);
        await refreshPhoneDetails(phone);
        showToast(
          voteType === 'safe'
            ? 'Đã ghi nhận đánh giá An toàn.'
            : 'Đã ghi nhận đánh giá Nguy hiểm.'
        );
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể gửi đánh giá.'));
      }
    },
    [refreshPhoneDetails, requireAuthOrLogin, showToast]
  );

  const isAdmin = Boolean(user?.email && isAdminEmail(user.email) && user.emailVerified);
  const isAccountVerified = Boolean(
    user?.emailVerified &&
      userEmailHash &&
      appConfig.verifiedAccountHashes.includes(userEmailHash)
  );

  const handlePostComment = useCallback(
    async (params: {
      content: string;
      category: ScamCategoryKey | 'none';
      lostMoney: boolean;
    }) => {
      if (!activeRecord) return;
      if (!(await requireAuthOrLogin())) return;
      try {
        await postPhoneComment({
          phone: activeRecord.phone,
          ...params,
          verified: isAccountVerified || isAdmin,
        });
        await refreshPhoneDetails(activeRecord.phone);
        showToast('Đã đăng phản hồi cộng đồng.');
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể đăng bình luận.'));
      }
    },
    [activeRecord, isAccountVerified, isAdmin, refreshPhoneDetails, requireAuthOrLogin, showToast]
  );

  const handlePostReply = useCallback(
    async (commentId: string, content: string) => {
      if (!activeRecord) return;
      if (!(await requireAuthOrLogin())) return;
      try {
        await postCommentReply(activeRecord.phone, commentId, content);
        await refreshPhoneDetails(activeRecord.phone);
        showToast('Đã gửi phản hồi.');
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể gửi trả lời.'));
      }
    },
    [activeRecord, refreshPhoneDetails, requireAuthOrLogin, showToast]
  );

  const handleToggleLike = useCallback(
    async (commentId: string, liked: boolean) => {
      if (!activeRecord) return;
      if (!(await requireAuthOrLogin())) return;
      try {
        await toggleCommentLike(activeRecord.phone, commentId, liked);
        await refreshPhoneDetails(activeRecord.phone);
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể cập nhật lượt thích.'));
      }
    },
    [activeRecord, refreshPhoneDetails, requireAuthOrLogin, showToast]
  );

  const handleFlagComment = useCallback(
    async (commentId: string) => {
      if (!activeRecord) return;
      if (!(await requireAuthOrLogin())) return;
      try {
        await flagComment(activeRecord.phone, commentId);
        showToast('Đã báo cáo bình luận vi phạm.');
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể báo cáo bình luận.'));
      }
    },
    [activeRecord, requireAuthOrLogin, showToast]
  );

  const handleDeleteComment = useCallback(
    async (commentId: string) => {
      if (!activeRecord) return;
      try {
        await deleteOwnComment(activeRecord.phone, commentId);
        await refreshPhoneDetails(activeRecord.phone);
        showToast('Đã xóa bình luận của bạn.');
      } catch (err) {
        showToast(extractFriendlyError(err, 'Không thể xóa bình luận.'));
      }
    },
    [activeRecord, refreshPhoneDetails, showToast]
  );

  const handleSubmitReport = useCallback(
    async (params: {
      phone: string;
      category: ScamCategoryKey;
      content: string;
      amount: number;
      area: string;
      anonymous: boolean;
      channel: ReportChannel;
      whenLabel: ReportWhenLabel;
      evidenceCount: number;
    }) => {
      if (!(await requireAuthOrLogin())) {
        throw new Error('Vui lòng đăng nhập bằng Google để gửi báo cáo.');
      }
      const res = await submitScamReport({
        ...params,
        dangerMin: appConfig.dangerMin,
        warnMin: appConfig.warnMin,
      });
      setSettings((prev) => ({ ...prev, myReportsCount: prev.myReportsCount + 1 }));
      setReportPrefillPhone('');
      setLastReportSummary({
        id: res.id,
        phone: params.phone,
        category: params.category,
        channel: params.channel,
        whenLabel: params.whenLabel,
        amount: params.amount,
        area: params.area,
        evidenceCount: params.evidenceCount,
        content: params.content,
      });
      if (auth.currentUser) {
        fetchMySubmittedReports(auth.currentUser.uid)
          .then(setMyReports)
          .catch(() => {});
      }
      showToast(`Đã gửi báo cáo số ${formatPhone(params.phone)} lên cộng đồng.`);
      navigate('reportDone');
    },
    [appConfig.dangerMin, appConfig.warnMin, navigate, requireAuthOrLogin, showToast]
  );

  const handleSubmitUnlist = useCallback(
    async (params: {
      phone: string;
      role: UnlistRequestItem['role'];
      reason: string;
      note: string;
      evidenceNames: string[];
      contactName: string;
      contactEmail: string;
      reportsSnapshot: number;
    }): Promise<UnlistRequestItem> => {
      const ticket = await submitUnlistRequest(params);
      setMyUnlistRequests((prev) => [ticket, ...prev]);
      setActiveTicket(ticket);
      setView('unlistDone');
      showToast(`Đã tiếp nhận hồ sơ ${ticket.ticketCode}.`);
      return ticket;
    },
    [showToast]
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    if (auth.currentUser) {
      clearUserHistoryCloud(auth.currentUser.uid).catch(() => {});
    }
    showToast('Đã xóa toàn bộ lịch sử tra cứu.');
  }, [showToast]);

  const handleRemoveHistoryItem = useCallback(
    (phone: string) => {
      setHistory((prev) => prev.filter((item) => item.phone !== phone));
      showToast('Đã xóa số khỏi lịch sử tra cứu.');
    },
    [showToast]
  );

  const handleExportBlockedVCard = useCallback(() => {
    const ok = downloadBlockedVCard(blocked);
    if (ok) {
      showToast(`Đã xuất ${blocked.length} số đã chặn sang tệp danh bạ (.vcf).`);
    } else {
      showToast('Chưa có số nào trong danh sách chặn để xuất.');
    }
  }, [blocked, showToast]);

  const handleWipeLocalData = useCallback(() => {
    setHistory([]);
    setBlocked([]);
    setQuizDone(false);
    setFamDone(false);
    setFontScale(1);
    setSeenNotifKeys([]);
    setSettings({
      alert: true,
      autoblock: false,
      anon: true,
      myReportsCount: 0,
    });
    Object.values(LS_KEYS).forEach((k) => localStorage.removeItem(k));
    showToast('Đã xóa toàn bộ dữ liệu cục bộ trên thiết bị này.');
  }, [showToast]);

  const handleUpdateSetting = useCallback(
    (key: 'alert' | 'autoblock' | 'anon', value: boolean) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        if (auth.currentUser) {
          saveUserSettings(auth.currentUser.uid, next).catch(() => {});
        }
        return next;
      });
    },
    []
  );

  const handleSaveAppConfig = useCallback(async (cfg: AppConfig) => {
    await saveAppConfigAdmin(cfg);
    setAppConfig(cfg);
  }, []);

  const handleQuizComplete = useCallback(() => {
    setQuizDone(true);
    localStorage.setItem(LS_KEYS.quiz, 'true');
  }, []);

  const handleFamilyCopied = useCallback(() => {
    setFamDone(true);
    localStorage.setItem(LS_KEYS.fam, 'true');
  }, []);

  // Build notification items from myUnlistRequests & myReports moderation updates
  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    myUnlistRequests.forEach((req) => {
      if (req.status !== 'pending') {
        items.push({
          key: `unl_${req.id}_${req.status}`,
          kind: 'unlist',
          title:
            req.status === 'approved'
              ? `Hồ sơ gỡ số ${formatPhone(req.phone)} đã được duyệt`
              : req.status === 'rejected'
              ? `Hồ sơ gỡ số ${formatPhone(req.phone)} bị từ chối`
              : `Hồ sơ ${req.ticketCode} đang được xác minh`,
          subtitle: req.adminNote || `Mã hồ sơ ${req.ticketCode} · ${req.reason}`,
          statusTone: req.status === 'approved' ? 'approved' : req.status === 'rejected' ? 'rejected' : 'verifying',
          timeMs: req.updatedAtMs || req.createdAtMs,
          phone: req.phone,
          ticket: req,
        });
      }
    });
    myReports.forEach((rep) => {
      if (rep.moderationStatus === 'approved' || rep.moderationStatus === 'rejected') {
        items.push({
          key: `rep_${rep.id}_${rep.moderationStatus}`,
          kind: 'report',
          title:
            rep.moderationStatus === 'approved'
              ? `Báo cáo số ${formatPhone(rep.phone)} đã được kiểm duyệt`
              : `Báo cáo số ${formatPhone(rep.phone)} không được duyệt`,
          subtitle: rep.adminNote || rep.content,
          statusTone: rep.moderationStatus,
          timeMs: rep.createdAtMs,
          phone: rep.phone,
        });
      }
    });
    return items.sort((a, b) => b.timeMs - a.timeMs);
  }, [myReports, myUnlistRequests]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !seenNotifKeys.includes(n.key)).length,
    [notifications, seenNotifKeys]
  );

  const handleOpenNotifications = useCallback(() => {
    setNotificationsOpen(true);
    if (notifications.length > 0) {
      setSeenNotifKeys((prev) =>
        Array.from(new Set([...prev, ...notifications.map((n) => n.key)]))
      );
    }
  }, [notifications]);

  const existingUnlistForActive = activeRecord
    ? myUnlistRequests.find((r) => r.phone === activeRecord.phone)
    : undefined;

  const activeVerifiedPhone = activeRecord
    ? findVerifiedPhone(activeRecord.phone, appConfig.verifiedPhones)
    : undefined;

  if (view === 'admin' && isAdmin) {
    return (
      <>
        <AdminModerationView
          appConfig={appConfig}
          stats={stats}
          onSaveAppConfig={handleSaveAppConfig}
          onCheckPhone={handleCheckPhone}
          onToast={showToast}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onExitAdmin={() => navigate('home')}
        />
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    );
  }

  const mainWidthClass =
    view === 'home' || view === 'result'
      ? 'view-wide'
      : view === 'feed' || view === 'report' || view === 'history' || view === 'me'
      ? 'view-medium'
      : 'view-reading';

  return (
    <div className="app">
      <OfflineIndicator />

      <TopBar
        currentView={view}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onNavigate={navigate}
        onBack={goBack}
        isAdmin={isAdmin}
        unreadNotificationsCount={unreadNotificationsCount}
        onOpenNotifications={handleOpenNotifications}
        scrolled={scrolled}
      />

      <main className={`wrap app-main ${mainWidthClass}`}>
        <PcSubBar currentView={view} onBack={goBack} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view === 'result' && activeRecord ? `result-${activeRecord.phone}` : view}
            className="view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
          >
          {view === 'home' && (
            <HomeView
              stats={stats}
              reports={reports}
              history={history}
              blockedCount={blocked.length}
              quizDone={quizDone}
              famDone={famDone}
              isSeeded={isSeeded}
              isAuthenticated={Boolean(user)}
              appConfig={appConfig}
              bannerDismissed={bannerDismissedMsg === appConfig.bannerMsg}
              onDismissBanner={() => setBannerDismissedMsg(appConfig.bannerMsg)}
              onCheckPhone={handleCheckPhone}
              onNavigate={navigate}
              onOpenTool={(tool) => setActiveTool(tool)}
              onSeedSampleData={handleSeedSampleData}
            />
          )}

          {view === 'result' && activeRecord && (
            <ResultView
              record={activeRecord}
              comments={activeComments}
              loadingComments={loadingComments}
              isBlocked={blocked.some((b) => b.phone === activeRecord.phone)}
              userVote={userVote}
              currentUid={user?.uid || null}
              existingUnlist={existingUnlistForActive}
              verifiedPhoneEntry={activeVerifiedPhone}
              dangerMin={appConfig.dangerMin}
              warnMin={appConfig.warnMin}
              onBack={goBack}
              onToggleBlock={handleToggleBlock}
              onCopy={handleCopyPhone}
              onReportPhone={(phone) => {
                setReportPrefillPhone(phone);
                navigate('report');
              }}
              onShareCard={(rec) => setShareTarget(rec)}
              onVote={handleVote}
              onGoUnlist={(phone) => {
                setUnlistPrefillPhone(phone);
                navigate('unlist');
              }}
              onOpenUnlistTicket={(ticket) => {
                setActiveTicket(ticket);
                navigate('unlistDone');
              }}
              onPeekLegal={(id) => setLegalPeekId(id)}
              onNavigate={navigate}
              onPostComment={handlePostComment}
              onPostReply={handlePostReply}
              onToggleLike={handleToggleLike}
              onFlagComment={handleFlagComment}
              onDeleteComment={handleDeleteComment}
            />
          )}

          {view === 'feed' && (
            <FeedView
              reports={reports}
              isSeeded={isSeeded}
              isAuthenticated={Boolean(user)}
              verifiedPhones={appConfig.verifiedPhones}
              onCheckPhone={handleCheckPhone}
              onNavigate={navigate}
              onSeedSampleData={handleSeedSampleData}
            />
          )}

          {view === 'tools' && (
            <ToolsCenterView
              onCheckPhone={handleCheckPhone}
              onQuizComplete={handleQuizComplete}
              onFamilyCopied={handleFamilyCopied}
              onToast={showToast}
            />
          )}

          {view === 'report' && (
            <ReportView
              initialPhone={reportPrefillPhone}
              defaultAnonymous={settings.anon}
              isAuthenticated={Boolean(user)}
              onBack={goBack}
              onLogin={handleLogin}
              onPeekLegal={(id) => setLegalPeekId(id)}
              onSubmitReport={handleSubmitReport}
            />
          )}

          {view === 'reportDone' && lastReportSummary && (
            <ReportDoneView
              summary={lastReportSummary}
              onCheckPhone={handleCheckPhone}
              onReportAnother={() => {
                setReportPrefillPhone('');
                navigate('report');
              }}
              onNavigate={navigate}
              onPeekLegal={(id) => setLegalPeekId(id)}
              onToast={showToast}
            />
          )}

          {view === 'history' && (
            <HistoryAndBlockedView
              history={history}
              blocked={blocked}
              dangerMin={appConfig.dangerMin}
              warnMin={appConfig.warnMin}
              verifiedPhones={appConfig.verifiedPhones}
              onCheckPhone={handleCheckPhone}
              onClearHistory={handleClearHistory}
              onRemoveHistoryItem={handleRemoveHistoryItem}
              onUnblockPhone={handleToggleBlock}
              onExportBlockedVCard={handleExportBlockedVCard}
            />
          )}

          {view === 'me' && (
            <AccountView
              user={user}
              isAdmin={isAdmin}
              isAccountVerified={isAccountVerified}
              darkMode={darkMode}
              fontScale={fontScale}
              settings={settings}
              historyCount={history.length}
              blockedCount={blocked.length}
              myUnlistRequests={myUnlistRequests}
              myReports={myReports}
              onToggleDark={() => setDarkMode((d) => !d)}
              onChangeFontScale={setFontScale}
              onUpdateSetting={handleUpdateSetting}
              onLogin={handleLogin}
              onLogout={handleLogout}
              onNavigate={navigate}
              onCheckPhone={handleCheckPhone}
              onOpenUnlistForm={() => {
                setUnlistPrefillPhone('');
                navigate('unlist');
              }}
              onOpenUnlistTicket={(ticket) => {
                setActiveTicket(ticket);
                navigate('unlistDone');
              }}
              onExportBlockedVCard={handleExportBlockedVCard}
              onToast={showToast}
            />
          )}

          {view === 'unlist' && (
            <UnlistFormView
              initialPhone={unlistPrefillPhone}
              userEmail={user?.email}
              userName={user?.displayName}
              isAuthenticated={Boolean(user)}
              onLogin={handleLogin}
              onBack={goBack}
              onPeekLegal={(id) => setLegalPeekId(id)}
              onSubmitUnlist={handleSubmitUnlist}
            />
          )}

          {view === 'unlistDone' && activeTicket && (
            <UnlistDoneView
              ticket={activeTicket}
              onRecheckPhone={handleCheckPhone}
              onBackHome={() => navigate('home')}
              onToast={showToast}
            />
          )}

          {view === 'tips' && (
            <TipsView
              onBack={goBack}
              onNavigate={navigate}
              onToast={showToast}
            />
          )}

          {view === 'law' && (
            <LawHubView onBack={goBack} onOpenLaw={handleOpenLaw} onNavigate={navigate} />
          )}

          {view === 'lawDetail' && (
            <LawDetailView
              lawId={activeLawId}
              onBack={goBack}
              onOpenLaw={handleOpenLaw}
              onNavigate={navigate}
              onToast={showToast}
            />
          )}

          {(view === 'terms' || view === 'privacy') && (
            <TermsAndPrivacyView
              mode={view}
              onBack={goBack}
              onSwitchMode={(nextMode) => navigate(nextMode)}
              onWipeLocalData={handleWipeLocalData}
              onOpenLawHub={() => navigate('law')}
              onNavigate={navigate}
            />
          )}
          </motion.div>
        </AnimatePresence>
      </main>

      <PcFooter onNavigate={navigate} />
      <MobileTabBar currentView={view} onNavigate={navigate} />

      <ToolModal
        tool={activeTool}
        onClose={() => setActiveTool(null)}
        onCheckPhone={handleCheckPhone}
        onQuizComplete={handleQuizComplete}
        onFamilyCopied={handleFamilyCopied}
        onToast={showToast}
      />

      {scannerState && (
        <ScannerOverlay
          phone={scannerState.phone}
          lookupPromise={scannerState.promise}
          dangerMin={appConfig.dangerMin}
          warnMin={appConfig.warnMin}
          onComplete={handleScannerComplete}
          onError={handleScannerError}
          onCancel={() => setScannerState(null)}
        />
      )}

      <ShareCardModal
        record={shareTarget}
        dangerMin={appConfig.dangerMin}
        warnMin={appConfig.warnMin}
        onClose={() => setShareTarget(null)}
        onToast={showToast}
      />

      <LegalPeekModal
        peekId={legalPeekId}
        onClose={() => setLegalPeekId(null)}
        onOpenLaw={handleOpenLaw}
        onNavigate={navigate}
      />

      {/* Notifications Bottom Sheet Modal */}
      {notificationsOpen && (
        <div
          className="sheet-bg"
          onClick={() => setNotificationsOpen(false)}
        >
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Thông báo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grab" />
            <b style={{ fontSize: 'calc(16px*var(--fs,1))' }}>Thông báo</b>

            <div className="list nt-list">
              {!user ? (
                <div className="empty">
                  <ShieldCheck />
                  <span>Đăng nhập Google để nhận thông báo kết quả duyệt báo cáo và hồ sơ gỡ số của bạn.</span>
                  <button
                    type="button"
                    className="btn btn-p"
                    onClick={() => {
                      setNotificationsOpen(false);
                      void handleLogin();
                    }}
                  >
                    Đăng nhập Google
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="empty">
                  <BellOff />
                  <span>Chưa có thông báo. Kết quả xử lý hồ sơ gỡ số và báo cáo của bạn sẽ hiện ở đây.</span>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.key}
                    type="button"
                    className="row"
                    onClick={() => {
                      setNotificationsOpen(false);
                      if (n.ticket) {
                        setActiveTicket(n.ticket);
                        navigate('unlistDone');
                      } else {
                        handleCheckPhone(n.phone);
                      }
                    }}
                  >
                    <div
                      className={`av ${
                        n.statusTone === 'approved'
                          ? 'safe'
                          : n.statusTone === 'rejected'
                          ? 'danger'
                          : 'warn'
                      }`}
                    >
                      {n.statusTone === 'approved' ? (
                        <CheckCircle2 />
                      ) : n.statusTone === 'rejected' ? (
                        <XCircle />
                      ) : (
                        <Clock />
                      )}
                    </div>
                    <div className="t">
                      <div className="n">{n.title}</div>
                      <div className="s">
                        {n.subtitle} · {timeAgoVi(n.timeMs)}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => {
                setNotificationsOpen(false);
                navigate('feed');
              }}
            >
              Xem cảnh báo cộng đồng
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            className="toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CheckSoApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
