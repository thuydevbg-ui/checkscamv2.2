export type ScamCategoryKey =
  | 'police'
  | 'bank'
  | 'ship'
  | 'job'
  | 'invest'
  | 'loan'
  | 'ads'
  | 'other';

export type RiskLevel = 'danger' | 'warn' | 'safe';

export interface PhoneFlag {
  lv: 'danger' | 'warn';
  t: string;
}

export interface PhoneInfo {
  country: string;
  cc: string;
  carrier: string;
  type: 'mobile' | 'landline' | 'service' | 'spoof' | 'gov';
  area: string | null;
  flags: PhoneFlag[];
  risk: number;
}

export interface PhoneRecord {
  id: string;
  phone: string;
  score: number;
  reports: number;
  views: number;
  safeVotes: number;
  scamVotes: number;
  cat: Partial<Record<ScamCategoryKey, number>>;
  firstAt: string;
  lastAt: string;
  status: 'active' | 'verified_safe' | 'unlisted';
  govLabel?: string;
  flags: PhoneFlag[];
}

export interface CommentReply {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAtMs: number;
}

export interface PhoneComment {
  id: string;
  authorId: string;
  authorName: string;
  location: string;
  category: ScamCategoryKey | 'none';
  lostMoney: boolean;
  content: string;
  likesCount: number;
  flagCount: number;
  verified: boolean;
  createdAtMs: number;
  replies: CommentReply[];
}

export type ReportChannel = 'call' | 'sms' | 'zalo' | 'link' | 'other';
export type ReportWhenLabel = 'now' | 'today' | 'yest' | 'week' | 'old';

export interface ScamReportItem {
  id: string;
  phone: string;
  phoneDocId: string;
  category: ScamCategoryKey;
  content: string;
  amount: number;
  area: string;
  level: RiskLevel;
  anonymous: boolean;
  authorId: string;
  authorLabel: string;
  visibility?: 'public' | 'hidden';
  moderationStatus?: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  channel?: ReportChannel;
  whenLabel?: ReportWhenLabel;
  evidenceCount?: number;
  createdAtMs: number;
}

export interface UnlistRequestItem {
  id: string;
  ownerId: string;
  ticketCode: string;
  phone: string;
  phoneDocId: string;
  role: 'owner' | 'biz' | 'moved' | 'other';
  reason: string;
  note: string;
  evidenceNames: string[];
  contactName: string;
  contactEmail: string;
  reportsSnapshot: number;
  status: 'pending' | 'verifying' | 'approved' | 'rejected';
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserSettings {
  alert: boolean;
  autoblock: boolean;
  anon: boolean;
  myReportsCount: number;
}

export interface HistoryEntry {
  phone: string;
  score: number;
  atMs: number;
}

export interface BlockedEntry {
  phone: string;
  carrier: string;
  atMs: number;
}

export interface GlobalStats {
  totalReports: number;
  totalPhones: number;
  checksToday: number;
}

export interface CustomTip {
  id: string;
  h: string;
  p: string;
}

export interface VerifiedPhoneConfig {
  phone: string;
  label: string;
}

export interface VerifiedAccountConfig {
  email: string;
  note: string;
}

export interface VerifiedAccountsDoc {
  emails: string[];
  accounts: VerifiedAccountConfig[];
}

export interface AppConfig {
  bannerOn: boolean;
  bannerMsg: string;
  bannerFromMs: number;
  bannerToMs: number;
  dangerMin: number;
  warnMin: number;
  pinnedPhones: string[];
  customTips: CustomTip[];
  rejectReasons: string[];
  verifiedPhones: VerifiedPhoneConfig[];
  verifiedAccountHashes: string[];
}

export interface AdminLogEntry {
  id: string;
  action: string;
  actorEmail: string;
  createdAtMs: number;
}

export type ViewName =
  | 'home'
  | 'result'
  | 'feed'
  | 'tools'
  | 'report'
  | 'reportDone'
  | 'history'
  | 'me'
  | 'unlist'
  | 'unlistDone'
  | 'law'
  | 'lawDetail'
  | 'tips'
  | 'terms'
  | 'privacy'
  | 'admin';
