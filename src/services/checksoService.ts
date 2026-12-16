import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  getCarrierLabel,
  getPhoneInfo,
  getRiskLevel,
  GOV_NUMBERS,
  normalizePhone,
  phoneToDocId,
} from '../data/phoneIntelligence';
import type {
  AdminLogEntry,
  AppConfig,
  BlockedEntry,
  CommentReply,
  CustomTip,
  GlobalStats,
  HistoryEntry,
  PhoneComment,
  PhoneRecord,
  ReportChannel,
  ReportWhenLabel,
  RiskLevel,
  ScamCategoryKey,
  ScamReportItem,
  UnlistRequestItem,
  UserSettings,
  VerifiedAccountConfig,
  VerifiedPhoneConfig,
} from '../types';
import {
  buildVerifiedAccountHashes,
  isValidEmailAddress,
  normalizeVerifiedEmail,
} from '../utils/verifiedBadgeUtils';

export interface AdminCommentRow {
  phone: string;
  phoneDocId: string;
  comment: PhoneComment;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  bannerOn: false,
  bannerMsg: '',
  bannerFromMs: 0,
  bannerToMs: 0,
  dangerMin: 70,
  warnMin: 30,
  pinnedPhones: [],
  customTips: [],
  rejectReasons: [
    'Không đủ bằng chứng xác minh chủ sở hữu số thuê bao',
    'Số điện thoại đang tiếp tục có nhiều báo cáo lừa đảo mới phát sinh',
    'Thông tin liên hệ hoặc giấy tờ đính kèm chưa hợp lệ',
    'Nội dung báo cáo thiếu thông tin hoặc chưa đủ căn cứ',
  ],
  verifiedPhones: [],
  verifiedAccountHashes: [],
};

function tsToMs(v: unknown): number {
  if (!v) return Date.now();
  if (typeof (v as Timestamp).toMillis === 'function') return (v as Timestamp).toMillis();
  if (typeof v === 'number') return v;
  return Date.now();
}

function maskDisplayName(name: string | null | undefined): string {
  const clean = (name || 'Thành viên').trim();
  if (clean.length <= 3) return clean[0] + '**';
  return clean.slice(0, 2) + '***' + clean.slice(-1);
}

export async function fetchGlobalStats(): Promise<GlobalStats> {
  const path = 'stats/global';
  try {
    const snap = await getDoc(doc(db, 'stats', 'global'));
    if (snap.exists()) {
      const d = snap.data();
      return {
        totalReports: Number(d.totalReports || 0),
        totalPhones: Number(d.totalPhones || 0),
        checksToday: Number(d.checksToday || 0),
      };
    }
    return { totalReports: 0, totalPhones: 0, checksToday: 0 };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeGlobalStats(onData: (stats: GlobalStats) => void): Unsubscribe {
  const path = 'stats/global';
  return onSnapshot(
    doc(db, 'stats', 'global'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        onData({
          totalReports: Number(d.totalReports || 0),
          totalPhones: Number(d.totalPhones || 0),
          checksToday: Number(d.checksToday || 0),
        });
      } else {
        onData({ totalReports: 0, totalPhones: 0, checksToday: 0 });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function checkSeededStatus(): Promise<boolean> {
  const path = 'meta/seed';
  try {
    const snap = await getDoc(doc(db, 'meta', 'seed'));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedCommunityData(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('Cần đăng nhập để khởi tạo dữ liệu mẫu.');
  const seedRef = doc(db, 'meta', 'seed');
  try {
    const existingSeed = await getDoc(seedRef);
    if (existingSeed.exists()) return false;

    const batch = writeBatch(db);
    const nowIso = new Date().toISOString().slice(0, 10);

    const seedPhones: Array<{
      phone: string;
      score: number;
      reports: number;
      views: number;
      cat: Partial<Record<ScamCategoryKey, number>>;
      firstAt: string;
      lastAt: string;
      comment: {
        authorName: string;
        location: string;
        category: ScamCategoryKey;
        lostMoney: boolean;
        content: string;
        likesCount: number;
      };
      reportArea: string;
    }> = [
      {
        phone: '0912345678',
        score: 92,
        reports: 148,
        views: 5210,
        cat: { police: 96, bank: 31, other: 21 },
        firstAt: '2026-08-02',
        lastAt: nowIso,
        reportArea: 'Hà Nội',
        comment: {
          authorName: 'Ng***h',
          location: 'Hà Nội',
          category: 'police',
          lostMoney: false,
          content: 'Tự xưng cán bộ công an quận, nói liên quan đường dây rửa tiền và yêu cầu cài app VNeID giả mạo.',
          likesCount: 18,
        },
      },
      {
        phone: '0587221904',
        score: 84,
        reports: 67,
        views: 2380,
        cat: { job: 51, other: 16 },
        firstAt: '2026-10-14',
        lastAt: nowIso,
        reportArea: 'Cần Thơ',
        comment: {
          authorName: 'Mi***h',
          location: 'Cần Thơ',
          category: 'job',
          lostMoney: true,
          content: 'Mời làm nhiệm vụ like video, trả thưởng nhỏ 2 lần đầu rồi dụ nạp số tiền lớn để nhận hoa hồng.',
          likesCount: 11,
        },
      },
      {
        phone: '0246681234',
        score: 79,
        reports: 41,
        views: 1520,
        cat: { bank: 34, other: 7 },
        firstAt: '2026-11-02',
        lastAt: nowIso,
        reportArea: 'Hải Phòng',
        comment: {
          authorName: 'Th***y',
          location: 'Hải Phòng',
          category: 'bank',
          lostMoney: false,
          content: 'Tự xưng nhân viên ngân hàng báo tài khoản bị khóa và yêu cầu đọc mã OTP để mở khóa gấp.',
          likesCount: 9,
        },
      },
      {
        phone: '0387654321',
        score: 58,
        reports: 12,
        views: 640,
        cat: { ship: 9, other: 3 },
        firstAt: '2026-11-20',
        lastAt: nowIso,
        reportArea: 'TP.HCM',
        comment: {
          authorName: 'Lê***a',
          location: 'TP.HCM',
          category: 'ship',
          lostMoney: false,
          content: 'Báo có đơn hàng COD 350.000đ yêu cầu chuyển khoản trước mới giao dù tôi không đặt mua gì.',
          likesCount: 6,
        },
      },
      {
        phone: '0779113355',
        score: 52,
        reports: 9,
        views: 410,
        cat: { invest: 7, other: 2 },
        firstAt: '2026-11-25',
        lastAt: nowIso,
        reportArea: 'Đà Nẵng',
        comment: {
          authorName: 'Qu***n',
          location: 'Đà Nẵng',
          category: 'invest',
          lostMoney: false,
          content: 'Mời vào nhóm đầu tư tiền ảo cam kết lợi nhuận cố định 15% mỗi ngày, có dấu hiệu lùa gà.',
          likesCount: 4,
        },
      },
      {
        phone: '0936004422',
        score: 41,
        reports: 6,
        views: 290,
        cat: { ads: 5, other: 1 },
        firstAt: '2026-11-28',
        lastAt: nowIso,
        reportArea: 'Bình Dương',
        comment: {
          authorName: 'Bì***h',
          location: 'Bình Dương',
          category: 'ads',
          lostMoney: false,
          content: 'Gọi mời vay tín chấp và chào bảo hiểm liên tục nhiều lần trong ngày gây phiền toái.',
          likesCount: 3,
        },
      },
    ];

    for (const item of seedPhones) {
      const pId = phoneToDocId(item.phone);
      const phoneRef = doc(db, 'phones', pId);
      batch.set(phoneRef, {
        phone: item.phone,
        score: item.score,
        reports: item.reports,
        views: item.views,
        safeVotes: 0,
        scamVotes: item.reports,
        cat: item.cat,
        firstAt: item.firstAt,
        lastAt: item.lastAt,
        status: 'active',
        updatedAt: serverTimestamp(),
      });

      const repRef = doc(db, 'reports', `seed_${pId}`);
      batch.set(repRef, {
        phone: item.phone,
        phoneDocId: pId,
        category: item.comment.category,
        content: item.comment.content.slice(0, 600),
        amount: item.comment.lostMoney ? 2500000 : 0,
        area: item.reportArea,
        level: getRiskLevel(item.score),
        anonymous: false,
        authorId: user.uid,
        authorLabel: item.comment.authorName,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'stats', 'global'), {
      totalReports: 283,
      totalPhones: 6,
      checksToday: 10450,
      updatedAt: serverTimestamp(),
    });

    batch.set(seedRef, {
      seeded: true,
      seededAt: serverTimestamp(),
    });

    await batch.commit();

    // Create initial comments after parent phone docs exist (Master Gate Pillar 1)
    const cmtBatch = writeBatch(db);
    for (const item of seedPhones) {
      const pId = phoneToDocId(item.phone);
      const cmtRef = doc(db, 'phones', pId, 'comments', `seed_cmt_${pId}`);
      cmtBatch.set(cmtRef, {
        authorId: user.uid,
        authorName: item.comment.authorName,
        location: item.comment.location,
        category: item.comment.category,
        lostMoney: item.comment.lostMoney,
        content: item.comment.content,
        likesCount: 0,
        flagCount: 0,
        verified: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await cmtBatch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/seed');
  }
}

export async function lookupPhone(rawPhone: string): Promise<PhoneRecord> {
  const phone = normalizePhone(rawPhone);
  const info = getPhoneInfo(phone);

  if (GOV_NUMBERS[phone]) {
    return {
      id: phoneToDocId(phone),
      phone,
      score: 0,
      reports: 0,
      views: 0,
      safeVotes: 0,
      scamVotes: 0,
      cat: {},
      firstAt: '',
      lastAt: '',
      status: 'verified_safe',
      govLabel: GOV_NUMBERS[phone],
      flags: [],
    };
  }

  const pId = phoneToDocId(phone);
  const path = `phones/${pId}`;
  try {
    const snap = await getDoc(doc(db, 'phones', pId));
    if (snap.exists()) {
      const d = snap.data();
      const baseScore = Number(d.score || 0);
      return {
        id: pId,
        phone: String(d.phone || phone),
        score: d.status === 'unlisted' ? info.risk : Math.max(baseScore, info.risk),
        reports: Number(d.reports || 0),
        views: Number(d.views || 0),
        safeVotes: Number(d.safeVotes || 0),
        scamVotes: Number(d.scamVotes || 0),
        cat: (d.cat as Partial<Record<ScamCategoryKey, number>>) || {},
        firstAt: String(d.firstAt || ''),
        lastAt: String(d.lastAt || ''),
        status: (d.status as PhoneRecord['status']) || 'active',
        flags: info.flags,
      };
    }

    return {
      id: pId,
      phone,
      score: info.risk,
      reports: 0,
      views: 0,
      safeVotes: 0,
      scamVotes: 0,
      cat: {},
      firstAt: '',
      lastAt: '',
      status: 'active',
      flags: info.flags,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function incrementPhoneView(phone: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || GOV_NUMBERS[phone]) return;
  const pId = phoneToDocId(phone);
  const ref = doc(db, 'phones', pId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        views: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-critical telemetry increment; do not disrupt lookup UI
  }
}

export async function fetchPhoneComments(phone: string): Promise<PhoneComment[]> {
  const pId = phoneToDocId(phone);
  const path = `phones/${pId}/comments`;
  try {
    const q = query(
      collection(db, 'phones', pId, 'comments'),
      where('flagCount', '<', 10),
      limit(30)
    );
    const snap = await getDocs(q);
    const comments: PhoneComment[] = [];

    for (const cDoc of snap.docs) {
      const d = cDoc.data();
      let replies: CommentReply[] = [];
      try {
        const repSnap = await getDocs(
          query(collection(db, 'phones', pId, 'comments', cDoc.id, 'replies'), limit(10))
        );
        replies = repSnap.docs
          .map((rDoc) => {
            const rd = rDoc.data();
            return {
              id: rDoc.id,
              authorId: String(rd.authorId || ''),
              authorName: String(rd.authorName || 'Thành viên'),
              content: String(rd.content || ''),
              createdAtMs: tsToMs(rd.createdAt),
            };
          })
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
      } catch {
        replies = [];
      }

      comments.push({
        id: cDoc.id,
        authorId: String(d.authorId || ''),
        authorName: String(d.authorName || 'Thành viên'),
        location: String(d.location || ''),
        category: (d.category as PhoneComment['category']) || 'none',
        lostMoney: Boolean(d.lostMoney),
        content: String(d.content || ''),
        likesCount: Number(d.likesCount || 0),
        flagCount: Number(d.flagCount || 0),
        verified: Boolean(d.verified),
        createdAtMs: tsToMs(d.createdAt),
        replies,
      });
    }

    return comments.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function ensurePhoneDocExists(phone: string): Promise<string> {
  const pId = phoneToDocId(phone);
  const phoneRef = doc(db, 'phones', pId);
  const snap = await getDoc(phoneRef);
  if (!snap.exists()) {
    const info = getPhoneInfo(phone);
    await setDoc(phoneRef, {
      phone,
      score: info.risk,
      reports: 0,
      views: 1,
      safeVotes: 0,
      scamVotes: 0,
      cat: {},
      firstAt: '',
      lastAt: '',
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  }
  return pId;
}

export async function postPhoneComment(params: {
  phone: string;
  content: string;
  category: ScamCategoryKey | 'none';
  lostMoney: boolean;
  location?: string;
  verified?: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi bình luận.');
  const content = params.content.trim().slice(0, 300);
  if (content.length < 10) throw new Error('Bình luận cần tối thiểu 10 ký tự.');

  const phone = normalizePhone(params.phone);
  const pId = await ensurePhoneDocExists(phone);
  const cmtId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `phones/${pId}/comments/${cmtId}`;

  try {
    await setDoc(doc(db, 'phones', pId, 'comments', cmtId), {
      authorId: user.uid,
      authorName: maskDisplayName(user.displayName).slice(0, 60),
      location: (params.location || 'Việt Nam').slice(0, 60),
      category: params.category,
      lostMoney: Boolean(params.lostMoney),
      content,
      likesCount: 0,
      flagCount: 0,
      verified: Boolean(params.verified),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function postCommentReply(
  phone: string,
  commentId: string,
  contentRaw: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để trả lời.');
  const content = contentRaw.trim().slice(0, 200);
  if (!content) throw new Error('Nội dung trả lời không được để trống.');

  const pId = phoneToDocId(normalizePhone(phone));
  const replyId = `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `phones/${pId}/comments/${commentId}/replies/${replyId}`;

  try {
    await setDoc(doc(db, 'phones', pId, 'comments', commentId, 'replies', replyId), {
      authorId: user.uid,
      authorName: maskDisplayName(user.displayName).slice(0, 60),
      content,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCommentLike(
  phone: string,
  commentId: string,
  currentlyLiked: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập để đánh giá bình luận.');
  const pId = phoneToDocId(normalizePhone(phone));
  const path = `phones/${pId}/comments/${commentId}`;
  try {
    await updateDoc(doc(db, 'phones', pId, 'comments', commentId), {
      likesCount: increment(currentlyLiked ? -1 : 1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function flagComment(phone: string, commentId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập để báo cáo bình luận.');
  const pId = phoneToDocId(normalizePhone(phone));
  const path = `phones/${pId}/comments/${commentId}`;
  try {
    await updateDoc(doc(db, 'phones', pId, 'comments', commentId), {
      flagCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOwnComment(phone: string, commentId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Chưa đăng nhập.');
  const pId = phoneToDocId(normalizePhone(phone));
  const path = `phones/${pId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'phones', pId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function votePhoneReputation(
  phone: string,
  voteType: 'safe' | 'scam'
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để bình chọn.');
  const norm = normalizePhone(phone);
  const pId = await ensurePhoneDocExists(norm);
  const phoneRef = doc(db, 'phones', pId);
  const voteRef = doc(db, 'phones', pId, 'votes', user.uid);

  try {
    const [phoneSnap, voteSnap] = await Promise.all([getDoc(phoneRef), getDoc(voteRef)]);
    const pData = phoneSnap.data() || {};
    let safeVotes = Number(pData.safeVotes || 0);
    let scamVotes = Number(pData.scamVotes || 0);
    const reports = Number(pData.reports || 0);
    const prevVote = voteSnap.exists() ? (voteSnap.data().voteType as 'safe' | 'scam') : null;

    if (prevVote === voteType) return;

    if (prevVote === 'safe') safeVotes = Math.max(0, safeVotes - 1);
    if (prevVote === 'scam') scamVotes = Math.max(0, scamVotes - 1);
    if (voteType === 'safe') safeVotes += 1;
    if (voteType === 'scam') scamVotes += 1;

    const info = getPhoneInfo(norm);
    const baseFromReports = Math.min(96, reports * 12 + info.risk);
    const voteDelta = scamVotes * 4 - safeVotes * 6;
    const nextScore = Math.max(0, Math.min(99, baseFromReports + voteDelta));

    const batch = writeBatch(db);
    if (voteSnap.exists()) {
      batch.update(voteRef, {
        voteType,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(voteRef, {
        userId: user.uid,
        voteType,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(phoneRef, {
      safeVotes,
      scamVotes,
      score: nextScore,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `phones/${pId}/votes/${user.uid}`);
  }
}

export async function getUserVoteOnPhone(phone: string): Promise<'safe' | 'scam' | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const pId = phoneToDocId(normalizePhone(phone));
  try {
    const snap = await getDoc(doc(db, 'phones', pId, 'votes', user.uid));
    if (snap.exists()) {
      return snap.data().voteType as 'safe' | 'scam';
    }
    return null;
  } catch {
    return null;
  }
}

export async function submitScamReport(params: {
  phone: string;
  category: ScamCategoryKey;
  content: string;
  amount: number;
  area: string;
  anonymous: boolean;
  channel?: ReportChannel;
  whenLabel?: ReportWhenLabel;
  evidenceCount?: number;
  dangerMin?: number;
  warnMin?: number;
}): Promise<{ id: string; createdAtMs: number; level: RiskLevel }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi báo cáo.');

  const phone = normalizePhone(params.phone);
  const pId = phoneToDocId(phone);
  const info = getPhoneInfo(phone);
  const nowIso = new Date().toISOString().slice(0, 10);
  const content = params.content.trim().slice(0, 600);
  if (content.length < 10) throw new Error('Nội dung mô tả tối thiểu 10 ký tự.');

  const phoneRef = doc(db, 'phones', pId);
  const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const reportRef = doc(db, 'reports', reportId);
  const statsRef = doc(db, 'stats', 'global');

  try {
    const [phoneSnap, statsSnap] = await Promise.all([getDoc(phoneRef), getDoc(statsRef)]);
    const batch = writeBatch(db);
    let nextScore = Math.max(info.risk, params.category === 'ads' ? 38 : 65);
    let isNewPhone = false;

    if (phoneSnap.exists()) {
      const existing = phoneSnap.data();
      const prevScore = Number(existing.score || 0);
      const prevReports = Number(existing.reports || 0);
      const prevCat = { ...((existing.cat as Record<string, number>) || {}) };
      prevCat[params.category] = Number(prevCat[params.category] || 0) + 1;
      nextScore = Math.min(99, Math.max(prevScore, Math.min(96, (prevReports + 1) * 14 + info.risk + (params.amount > 0 ? 15 : 5))));

      batch.update(phoneRef, {
        reports: prevReports + 1,
        score: nextScore,
        cat: prevCat,
        lastAt: nowIso,
        updatedAt: serverTimestamp(),
      });
    } else {
      isNewPhone = true;
      batch.set(phoneRef, {
        phone,
        score: nextScore,
        reports: 1,
        views: 1,
        safeVotes: 0,
        scamVotes: 1,
        cat: { [params.category]: 1 },
        firstAt: nowIso,
        lastAt: nowIso,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }

    const level = getRiskLevel(nextScore, params.dangerMin ?? 70, params.warnMin ?? 30);
    const reportPayload: Record<string, unknown> = {
      phone,
      phoneDocId: pId,
      category: params.category,
      content,
      amount: Math.max(0, Math.round(params.amount || 0)),
      area: (params.area || info.area || 'Việt Nam').slice(0, 60),
      level,
      anonymous: Boolean(params.anonymous),
      authorId: user.uid,
      authorLabel: params.anonymous ? 'Ẩn danh' : maskDisplayName(user.displayName).slice(0, 60),
      visibility: 'public',
      moderationStatus: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
    };
    if (params.channel) reportPayload.channel = params.channel;
    if (params.whenLabel) reportPayload.whenLabel = params.whenLabel;
    if (typeof params.evidenceCount === 'number') {
      reportPayload.evidenceCount = Math.max(0, Math.min(3, Math.round(params.evidenceCount)));
    }

    batch.set(reportRef, reportPayload);

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalReports: increment(1),
        totalPhones: increment(isNewPhone ? 1 : 0),
        checksToday: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(statsRef, {
        totalReports: 1,
        totalPhones: 1,
        checksToday: 1,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    const settingsRef = doc(db, 'users', user.uid, 'private', 'settings');
    const settingsSnap = await getDoc(settingsRef);
    if (settingsSnap.exists()) {
      await updateDoc(settingsRef, {
        myReportsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(settingsRef, {
        alert: true,
        autoblock: false,
        anon: Boolean(params.anonymous),
        myReportsCount: 1,
        updatedAt: serverTimestamp(),
      });
    }

    return { id: reportId, createdAtMs: Date.now(), level };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
  }
}

function mapReportDoc(id: string, data: Record<string, unknown>): ScamReportItem {
  return {
    id,
    phone: String(data.phone || ''),
    phoneDocId: String(data.phoneDocId || ''),
    category: (data.category as ScamCategoryKey) || 'other',
    content: String(data.content || ''),
    amount: Number(data.amount || 0),
    area: String(data.area || 'Việt Nam'),
    level: (data.level as ScamReportItem['level']) || 'warn',
    anonymous: Boolean(data.anonymous),
    authorId: String(data.authorId || ''),
    authorLabel: String(data.authorLabel || 'Ẩn danh'),
    visibility: (data.visibility as ScamReportItem['visibility']) || 'public',
    moderationStatus: (data.moderationStatus as ScamReportItem['moderationStatus']) || 'approved',
    adminNote: String(data.adminNote || ''),
    channel: data.channel as ReportChannel | undefined,
    whenLabel: data.whenLabel as ReportWhenLabel | undefined,
    evidenceCount: typeof data.evidenceCount === 'number' ? data.evidenceCount : undefined,
    createdAtMs: tsToMs(data.createdAt),
  };
}

export function subscribeLatestReports(
  onData: (items: ScamReportItem[]) => void
): Unsubscribe {
  const path = 'reports';
  const q = query(
    collection(db, 'reports'),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ScamReportItem[] = snap.docs.map((d) =>
        mapReportDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function submitUnlistRequest(params: {
  phone: string;
  role: UnlistRequestItem['role'];
  reason: string;
  note: string;
  evidenceNames: string[];
  contactName: string;
  contactEmail: string;
  reportsSnapshot: number;
}): Promise<UnlistRequestItem> {
  const user = auth.currentUser;
  if (!user) throw new Error('Vui lòng đăng nhập bằng Google để gửi hồ sơ gỡ số.');

  const phone = normalizePhone(params.phone);
  const pId = phoneToDocId(phone);
  const d = new Date();
  const ticketCode = `GS-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(d.getDate()).padStart(2, '0')}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const reqId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `unlistRequests/${reqId}`;
  const cleanEvidence = params.evidenceNames.slice(0, 3).map((n) => n.slice(0, 150));

  try {
    await setDoc(doc(db, 'unlistRequests', reqId), {
      ownerId: user.uid,
      ticketCode,
      phone,
      phoneDocId: pId,
      role: params.role,
      reason: params.reason.slice(0, 120),
      note: params.note.trim().slice(0, 500),
      evidenceNames: cleanEvidence,
      contactName: params.contactName.trim().slice(0, 80),
      contactEmail: params.contactEmail.trim().slice(0, 120),
      reportsSnapshot: Math.max(0, params.reportsSnapshot),
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: reqId,
      ownerId: user.uid,
      ticketCode,
      phone,
      phoneDocId: pId,
      role: params.role,
      reason: params.reason,
      note: params.note.trim(),
      evidenceNames: cleanEvidence,
      contactName: params.contactName.trim(),
      contactEmail: params.contactEmail.trim(),
      reportsSnapshot: params.reportsSnapshot,
      status: 'pending',
      adminNote: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyUnlistRequests(): Promise<UnlistRequestItem[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'unlistRequests';
  try {
    const q = query(
      collection(db, 'unlistRequests'),
      where('ownerId', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          ticketCode: String(data.ticketCode || ''),
          phone: String(data.phone || ''),
          phoneDocId: String(data.phoneDocId || ''),
          role: (data.role as UnlistRequestItem['role']) || 'owner',
          reason: String(data.reason || ''),
          note: String(data.note || ''),
          evidenceNames: (data.evidenceNames as string[]) || [],
          contactName: String(data.contactName || ''),
          contactEmail: String(data.contactEmail || ''),
          reportsSnapshot: Number(data.reportsSnapshot || 0),
          status: (data.status as UnlistRequestItem['status']) || 'pending',
          adminNote: String(data.adminNote || ''),
          createdAtMs: tsToMs(data.createdAt),
          updatedAtMs: tsToMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllUnlistRequestsAdmin(): Promise<UnlistRequestItem[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'unlistRequests';
  try {
    const q = query(collection(db, 'unlistRequests'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        ticketCode: String(data.ticketCode || ''),
        phone: String(data.phone || ''),
        phoneDocId: String(data.phoneDocId || ''),
        role: (data.role as UnlistRequestItem['role']) || 'owner',
        reason: String(data.reason || ''),
        note: String(data.note || ''),
        evidenceNames: (data.evidenceNames as string[]) || [],
        contactName: String(data.contactName || ''),
        contactEmail: String(data.contactEmail || ''),
        reportsSnapshot: Number(data.reportsSnapshot || 0),
        status: (data.status as UnlistRequestItem['status']) || 'pending',
        adminNote: String(data.adminNote || ''),
        createdAtMs: tsToMs(data.createdAt),
        updatedAtMs: tsToMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminReviewUnlistRequest(
  req: UnlistRequestItem,
  decision: 'approved' | 'rejected' | 'verifying',
  adminNote: string
): Promise<void> {
  const path = `unlistRequests/${req.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'unlistRequests', req.id), {
      status: decision,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });

    if (decision === 'approved') {
      const phoneRef = doc(db, 'phones', req.phoneDocId);
      const phoneSnap = await getDoc(phoneRef);
      if (phoneSnap.exists()) {
        batch.update(phoneRef, {
          status: 'unlisted',
          score: 0,
          reports: 0,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// User private settings, history, and blocked list sync
export async function fetchUserPrivateState(uid: string): Promise<{
  settings: UserSettings;
  history: HistoryEntry[];
  blocked: BlockedEntry[];
}> {
  try {
    const [setSnap, histSnap, blkSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid, 'private', 'settings')),
      getDocs(query(collection(db, 'users', uid, 'history'), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'blocked'), limit(100))),
    ]);

    const settings: UserSettings = setSnap.exists()
      ? {
          alert: Boolean(setSnap.data().alert),
          autoblock: Boolean(setSnap.data().autoblock),
          anon: Boolean(setSnap.data().anon),
          myReportsCount: Number(setSnap.data().myReportsCount || 0),
        }
      : { alert: true, autoblock: false, anon: true, myReportsCount: 0 };

    const history: HistoryEntry[] = histSnap.docs
      .map((d) => ({
        phone: String(d.data().phone || ''),
        score: Number(d.data().score || 0),
        atMs: tsToMs(d.data().checkedAt),
      }))
      .sort((a, b) => b.atMs - a.atMs);

    const blocked: BlockedEntry[] = blkSnap.docs
      .map((d) => ({
        phone: String(d.data().phone || ''),
        carrier: String(d.data().carrier || ''),
        atMs: tsToMs(d.data().createdAt),
      }))
      .sort((a, b) => b.atMs - a.atMs);

    return { settings, history, blocked };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function saveUserSettings(uid: string, settings: UserSettings): Promise<void> {
  const path = `users/${uid}/private/settings`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'settings'), {
      alert: Boolean(settings.alert),
      autoblock: Boolean(settings.autoblock),
      anon: Boolean(settings.anon),
      myReportsCount: Number(settings.myReportsCount || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserHistoryEntry(
  uid: string,
  phone: string,
  score: number
): Promise<void> {
  const pId = phoneToDocId(phone);
  const path = `users/${uid}/history/${pId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', pId), {
      phone,
      score: Math.max(0, Math.min(100, Math.round(score))),
      checkedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearUserHistoryCloud(uid: string): Promise<void> {
  const path = `users/${uid}/history`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'history'), limit(50)));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addBlockedPhoneCloud(uid: string, phone: string): Promise<void> {
  const pId = phoneToDocId(phone);
  const path = `users/${uid}/blocked/${pId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'blocked', pId), {
      phone,
      carrier: getCarrierLabel(phone).slice(0, 60),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeBlockedPhoneCloud(uid: string, phone: string): Promise<void> {
  const pId = phoneToDocId(phone);
  const path = `users/${uid}/blocked/${pId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'blocked', pId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// App config, user submitted reports, & expanded Admin Console APIs
export function subscribeAppConfig(onData: (cfg: AppConfig) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'config', 'app'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_APP_CONFIG);
        return;
      }
      const d = snap.data();
      const rawTips = Array.isArray(d.customTips) ? d.customTips : [];
      const customTips: CustomTip[] = rawTips
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t) => ({
          id: String(t.id || ''),
          h: String(t.h || ''),
          p: String(t.p || ''),
        }))
        .filter((t) => t.id && t.h);

      const rawVerifiedPhones = Array.isArray(d.verifiedPhones) ? d.verifiedPhones : [];
      const verifiedPhones: VerifiedPhoneConfig[] = rawVerifiedPhones
        .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
        .map((v) => ({
          phone: normalizePhone(String(v.phone || '')),
          label: String(v.label || '').trim().slice(0, 100),
        }))
        .filter((v) => v.phone.length >= 3 && v.label.length >= 2)
        .slice(0, 50);

      const verifiedAccountHashes: string[] = Array.isArray(d.verifiedAccountHashes)
        ? d.verifiedAccountHashes
            .map((h) => String(h || '').trim().toLowerCase())
            .filter((h) => /^[0-9a-f]{64}$/.test(h))
            .slice(0, 50)
        : [];

      onData({
        bannerOn: Boolean(d.bannerOn),
        bannerMsg: String(d.bannerMsg || ''),
        bannerFromMs: Number(d.bannerFromMs || 0),
        bannerToMs: Number(d.bannerToMs || 0),
        dangerMin: Math.max(2, Math.min(100, Number(d.dangerMin ?? 70))),
        warnMin: Math.max(0, Math.min(99, Number(d.warnMin ?? 30))),
        pinnedPhones: Array.isArray(d.pinnedPhones) ? d.pinnedPhones.map(String) : [],
        customTips,
        rejectReasons:
          Array.isArray(d.rejectReasons) && d.rejectReasons.length
            ? d.rejectReasons.map(String)
            : DEFAULT_APP_CONFIG.rejectReasons,
        verifiedPhones,
        verifiedAccountHashes,
      });
    },
    () => {
      onData(DEFAULT_APP_CONFIG);
    }
  );
}

export async function saveAppConfigAdmin(cfg: AppConfig): Promise<void> {
  const path = 'config/app';
  const dangerMin = Math.max(2, Math.min(100, Math.round(cfg.dangerMin)));
  const warnMin = Math.max(0, Math.min(dangerMin - 1, Math.round(cfg.warnMin)));
  const verifiedPhones = (cfg.verifiedPhones || [])
    .map((v) => ({
      phone: normalizePhone(v.phone).slice(0, 22),
      label: v.label.trim().slice(0, 100),
    }))
    .filter((v) => v.phone.length >= 3 && v.label.length >= 2)
    .slice(0, 50);
  const verifiedAccountHashes = (cfg.verifiedAccountHashes || [])
    .map((h) => h.trim().toLowerCase())
    .filter((h) => /^[0-9a-f]{64}$/.test(h))
    .slice(0, 50);

  try {
    await setDoc(doc(db, 'config', 'app'), {
      bannerOn: Boolean(cfg.bannerOn),
      bannerMsg: cfg.bannerMsg.trim().slice(0, 300),
      bannerFromMs: Math.max(0, Number(cfg.bannerFromMs || 0)),
      bannerToMs: Math.max(0, Number(cfg.bannerToMs || 0)),
      dangerMin,
      warnMin,
      pinnedPhones: cfg.pinnedPhones.slice(0, 10).map((p) => p.slice(0, 22)),
      customTips: cfg.customTips.slice(0, 20).map((t) => ({
        id: t.id.slice(0, 60),
        h: t.h.slice(0, 100),
        p: t.p.slice(0, 300),
      })),
      rejectReasons: cfg.rejectReasons.slice(0, 20).map((r) => r.slice(0, 200)),
      verifiedPhones,
      verifiedAccountHashes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchVerifiedAccountsAdmin(): Promise<VerifiedAccountConfig[]> {
  const path = 'adminConfig/verifiedAccounts';
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'verifiedAccounts'));
    if (!snap.exists()) return [];
    const d = snap.data();
    const raw = Array.isArray(d.accounts) ? d.accounts : [];
    return raw
      .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
      .map((a) => ({
        email: normalizeVerifiedEmail(String(a.email || '')),
        note: String(a.note || 'Thành viên đóng góp xác thực').trim().slice(0, 100),
      }))
      .filter((a) => isValidEmailAddress(a.email))
      .slice(0, 50);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveVerifiedAccountsAdmin(
  accounts: VerifiedAccountConfig[]
): Promise<string[]> {
  const path = 'adminConfig/verifiedAccounts';
  const cleanAccounts: VerifiedAccountConfig[] = [];
  const seenEmails = new Set<string>();
  for (const item of accounts) {
    const email = normalizeVerifiedEmail(item.email);
    if (!isValidEmailAddress(email) || seenEmails.has(email)) continue;
    seenEmails.add(email);
    cleanAccounts.push({
      email: email.slice(0, 120),
      note: (item.note.trim() || 'Thành viên đóng góp xác thực').slice(0, 100),
    });
    if (cleanAccounts.length >= 50) break;
  }

  const emails = cleanAccounts.map((a) => a.email);
  const hashes = await buildVerifiedAccountHashes(cleanAccounts);

  try {
    await setDoc(doc(db, 'adminConfig', 'verifiedAccounts'), {
      emails,
      accounts: cleanAccounts,
      updatedAt: serverTimestamp(),
    });
    return hashes;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMySubmittedReports(uid: string): Promise<ScamReportItem[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, 'reports'), where('authorId', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReportsAdmin(): Promise<ScamReportItem[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminModerateReport(
  reportId: string,
  decision: 'approved' | 'rejected',
  adminNote = ''
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      moderationStatus: decision,
      visibility: decision === 'rejected' ? 'hidden' : 'public',
      adminNote: adminNote.trim().slice(0, 200),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllPhonesAdmin(): Promise<PhoneRecord[]> {
  const path = 'phones';
  try {
    const q = query(collection(db, 'phones'), orderBy('reports', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const phone = String(data.phone || d.id);
      const info = getPhoneInfo(phone);
      return {
        id: d.id,
        phone,
        score: Number(data.score || 0),
        reports: Number(data.reports || 0),
        views: Number(data.views || 0),
        safeVotes: Number(data.safeVotes || 0),
        scamVotes: Number(data.scamVotes || 0),
        cat: (data.cat as Partial<Record<ScamCategoryKey, number>>) || {},
        firstAt: String(data.firstAt || ''),
        lastAt: String(data.lastAt || ''),
        status: (data.status as PhoneRecord['status']) || 'active',
        flags: info.flags,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdatePhoneRecord(
  phoneDocId: string,
  updates: { score?: number; status?: PhoneRecord['status'] }
): Promise<void> {
  const path = `phones/${phoneDocId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof updates.score === 'number') {
      payload.score = Math.max(0, Math.min(100, Math.round(updates.score)));
    }
    if (updates.status) {
      payload.status = updates.status;
    }
    await updateDoc(doc(db, 'phones', phoneDocId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchRecentCommentsAdmin(
  phones: PhoneRecord[]
): Promise<AdminCommentRow[]> {
  const rows: AdminCommentRow[] = [];
  const targets = phones.slice(0, 25);
  try {
    await Promise.all(
      targets.map(async (p) => {
        const snap = await getDocs(query(collection(db, 'phones', p.id, 'comments'), limit(20)));
        snap.docs.forEach((cDoc) => {
          const d = cDoc.data();
          rows.push({
            phone: p.phone,
            phoneDocId: p.id,
            comment: {
              id: cDoc.id,
              authorId: String(d.authorId || ''),
              authorName: String(d.authorName || 'Thành viên'),
              location: String(d.location || ''),
              category: (d.category as PhoneComment['category']) || 'none',
              lostMoney: Boolean(d.lostMoney),
              content: String(d.content || ''),
              likesCount: Number(d.likesCount || 0),
              flagCount: Number(d.flagCount || 0),
              verified: Boolean(d.verified),
              createdAtMs: tsToMs(d.createdAt),
              replies: [],
            },
          });
        });
      })
    );
    return rows.sort((a, b) => b.comment.createdAtMs - a.comment.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'phones/*/comments');
  }
}

export async function adminModerateComment(
  phoneDocId: string,
  commentId: string,
  action: 'hide' | 'restore' | 'verify' | 'unverify' | 'delete'
): Promise<void> {
  const path = `phones/${phoneDocId}/comments/${commentId}`;
  const ref = doc(db, 'phones', phoneDocId, 'comments', commentId);
  try {
    if (action === 'delete') {
      await deleteDoc(ref);
      return;
    }
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (action === 'hide') patch.flagCount = 10;
    if (action === 'restore') patch.flagCount = 0;
    if (action === 'verify') patch.verified = true;
    if (action === 'unverify') patch.verified = false;
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logAdminAction(action: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'adminLogs', logId), {
      action: action.trim().slice(0, 240),
      actorEmail: (user.email || 'admin').slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should not block main moderation action if transient error occurs
  }
}

export async function fetchAdminLogsAdmin(): Promise<AdminLogEntry[]> {
  const path = 'adminLogs';
  try {
    const q = query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        action: String(data.action || ''),
        actorEmail: String(data.actorEmail || ''),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
