import type { PhoneFlag, PhoneInfo, RiskLevel, ScamCategoryKey } from '../types';

export interface CategoryMeta {
  label: string;
  color: string;
}

export const SCAM_CATEGORIES: Record<ScamCategoryKey, CategoryMeta> = {
  police: { label: 'Giả công an', color: '#C2261D' },
  bank: { label: 'Giả ngân hàng', color: '#D9650F' },
  ship: { label: 'Giả giao hàng', color: '#A87A0A' },
  job: { label: 'Việc nhẹ lương cao', color: '#7C4DCC' },
  invest: { label: 'Đầu tư, tiền ảo', color: '#1F7FA8' },
  loan: { label: 'Đòi nợ, vay tiền', color: '#8A5A44' },
  ads: { label: 'Quảng cáo, spam', color: '#5B6D69' },
  other: { label: 'Khác', color: '#64748B' },
};

export const GOV_NUMBERS: Record<string, string> = {
  '113': 'Cảnh sát phản ứng nhanh (Công an) – 113',
  '114': 'Cứu hỏa & cứu nạn cứu hộ – 114',
  '115': 'Cấp cứu y tế khẩn cấp – 115',
  '111': 'Tổng đài quốc gia bảo vệ trẻ em – 111',
  '5656': 'Tổng đài tiếp nhận phản ánh tin nhắn, cuộc gọi rác – 5656',
};

const VN_MOBILE: Record<string, string[]> = {
  Viettel: ['032', '033', '034', '035', '036', '037', '038', '039', '086', '096', '097', '098'],
  VinaPhone: ['081', '082', '083', '084', '085', '088', '091', '094'],
  MobiFone: ['070', '076', '077', '078', '079', '089', '090', '093'],
  Vietnamobile: ['052', '056', '058', '092'],
  Gmobile: ['059', '099'],
  iTel: ['087'],
  Wintel: ['055'],
  VNSKY: ['0777'],
  FPT: ['0775'],
};

const VN_AREA: Record<string, string> = {
  '024': 'Hà Nội',
  '028': 'TP.HCM',
  '0236': 'Đà Nẵng',
  '0225': 'Hải Phòng',
  '0292': 'Cần Thơ',
  '0274': 'Bình Dương',
  '0251': 'Đồng Nai',
  '0234': 'Thừa Thiên Huế',
  '0258': 'Khánh Hòa',
};

const KH_MOBILE: Record<string, string[]> = {
  Cellcard: ['011', '012', '014', '017', '061', '076', '077', '078', '079', '085', '089', '092', '095', '099'],
  'Smart Axiata': ['010', '015', '016', '069', '070', '081', '086', '087', '093', '096', '098'],
  Metfone: ['031', '060', '066', '067', '068', '071', '088', '090', '097'],
  Seatel: ['018', '038'],
};

const KH_AREA: Record<string, string> = {
  '023': 'Phnom Penh',
  '024': 'Kandal',
  '025': 'Kampong Speu',
  '026': 'Kampong Chhnang',
  '032': 'Takeo',
  '033': 'Kampot',
  '034': 'Preah Sihanouk',
  '035': 'Koh Kong',
  '036': 'Kep',
  '042': 'Kampong Cham',
  '043': 'Prey Veng',
  '044': 'Svay Rieng',
  '045': 'Tbong Khmum',
  '052': 'Pursat',
  '053': 'Battambang',
  '054': 'Banteay Meanchey',
  '055': 'Pailin',
  '062': 'Kampong Thom',
  '063': 'Siem Reap',
  '064': 'Preah Vihear',
  '065': 'Oddar Meanchey',
  '072': 'Kratie',
  '073': 'Mondulkiri',
  '074': 'Stung Treng',
  '075': 'Ratanakiri',
};

const MM_MOBILE: Record<string, string[]> = {
  Mytel: ['0965', '0966', '0967', '0968', '0969'],
  ATOM: ['0975', '0976', '0977', '0978', '0979'],
  Ooredoo: ['0994', '0995', '0996', '0997', '0998'],
  MPT: ['092', '094', '095', '098', '093', '0973'],
};

const MM_AREA: Record<string, string> = {
  '01': 'Yangon',
  '02': 'Mandalay',
  '042': 'Pathein',
  '043': 'Thandwe',
  '052': 'Bago',
  '057': 'Mawlamyine',
  '059': 'Dawei',
  '067': 'Nay Pyi Taw',
  '071': 'Monywa',
  '074': 'Myitkyina',
  '081': 'Taunggyi',
  '082': 'Lashio',
  '084': 'Kengtung',
};

export const COUNTRIES: Record<string, string> = {
  '84': 'Việt Nam',
  '855': 'Campuchia',
  '95': 'Myanmar',
  '856': 'Lào',
  '66': 'Thái Lan',
  '63': 'Philippines',
  '62': 'Indonesia',
  '60': 'Malaysia',
  '86': 'Trung Quốc',
  '224': 'Guinea',
  '231': 'Liberia',
  '252': 'Somalia',
  '232': 'Sierra Leone',
  '247': 'Đảo Ascension',
  '373': 'Moldova',
  '370': 'Lithuania',
  '371': 'Latvia',
  '375': 'Belarus',
  '381': 'Serbia',
  '216': 'Tunisia',
  '255': 'Tanzania',
  '56': 'Chile',
  '7': 'Nga',
  '91': 'Ấn Độ',
  '234': 'Nigeria',
  '92': 'Pakistan',
  '55': 'Brazil',
  '1': 'Mỹ/Canada',
  '44': 'Anh',
  '81': 'Nhật Bản',
  '82': 'Hàn Quốc',
  '65': 'Singapore',
  '61': 'Úc',
  '49': 'Đức',
  '33': 'Pháp',
};

const RISK_GROUPS = [
  {
    cc: ['856', '66', '63', '62', '60', '86'],
    label: 'Đông Nam Á & lân cận',
    w: 40,
    note: 'Thường dùng kịch bản giả danh cơ quan chức năng, tuyển dụng việc nhẹ lương cao hoặc app tài chính.',
  },
  {
    cc: ['224', '231', '252', '232', '247', '373', '370', '371', '375', '381', '216', '255', '563'],
    label: 'Nhá máy (Wangiri) cước cao',
    w: 70,
    note: 'Nhá máy 1–2 giây để dụ gọi lại, bị trừ cước quốc tế rất cao. Tuyệt đối không gọi lại.',
  },
  {
    cc: ['7', '91', '234', '92', '55'],
    label: 'Trung tâm spam / lừa đảo quốc tế',
    w: 50,
    note: 'Hay giả hỗ trợ kỹ thuật, đầu tư tiền ảo, mạo danh ngân hàng hoặc bưu cục.',
  },
];

const CC_LIST = Object.keys({ ...COUNTRIES, '563': 'Mã +563' }).sort((a, b) => b.length - a.length);

function longestPrefix(map: Record<string, string[]>, n: string): string | null {
  let best: string | null = null;
  let len = 0;
  for (const [k, arr] of Object.entries(map)) {
    for (const p of arr) {
      if (n.startsWith(p) && p.length > len) {
        best = k;
        len = p.length;
      }
    }
  }
  return best;
}

function areaOf(map: Record<string, string>, n: string): string | null {
  let best: string | null = null;
  for (const k of Object.keys(map)) {
    if (n.startsWith(k) && (!best || k.length > best.length)) {
      best = k;
    }
  }
  return best ? map[best] : null;
}

export function normalizePhone(raw: string): string {
  let d = String(raw || '').trim().replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (!d.startsWith('+') && /^84\d{9,10}$/.test(d)) d = '+' + d;
  if (d.startsWith('+')) {
    d = '+' + d.slice(1).replace(/\D/g, '');
    if (d.startsWith('+84') && d[3] !== '0') return '0' + d.slice(3);
    return d;
  }
  return d.replace(/\D/g, '');
}

export function phoneToDocId(normalizedPhone: string): string {
  return normalizedPhone.startsWith('+')
    ? 'p' + normalizedPhone.slice(1)
    : normalizedPhone;
}

export function isValidPhone(p: string): boolean {
  return (
    Boolean(GOV_NUMBERS[p]) ||
    /^0\d{9,10}$/.test(p) ||
    /^\+\d{7,15}$/.test(p) ||
    /^(1900|1800)\d{4,6}$/.test(p)
  );
}

export function getPhoneInfo(p: string): PhoneInfo {
  if (GOV_NUMBERS[p]) {
    return {
      country: 'Việt Nam',
      cc: '84',
      carrier: 'Cơ quan Nhà nước',
      type: 'gov',
      area: null,
      flags: [],
      risk: 0,
    };
  }
  const r: PhoneInfo = {
    country: 'Việt Nam',
    cc: '84',
    carrier: 'Không rõ',
    type: 'mobile',
    area: null,
    flags: [],
    risk: 0,
  };
  if (/^(1900|1800)/.test(p)) {
    r.carrier = 'Tổng đài ' + p.slice(0, 4);
    r.type = 'service';
    r.flags.push({
      lv: 'warn',
      t: `Đầu số dịch vụ ${p.slice(0, 4)} thường được dùng cho chăm sóc khách hàng nhưng cũng hay bị lợi dụng để tính cước cao.`,
    });
    r.risk = 20;
    return r;
  }
  if (p.startsWith('0')) {
    if (p.startsWith('02')) {
      r.type = 'landline';
      r.carrier = 'Cố định';
      r.area = areaOf(VN_AREA, p);
    } else {
      r.carrier = longestPrefix(VN_MOBILE, p) || 'Không rõ';
    }
    return r;
  }

  const digits = p.slice(1);
  const cc = CC_LIST.find((c) => digits.startsWith(c)) || '?';
  r.cc = cc;
  r.country = COUNTRIES[cc] || (cc === '563' ? 'Mã +563' : 'Quốc tế');
  const nat = '0' + digits.slice(cc === '?' ? 0 : cc.length);

  if (cc === '84') {
    r.flags.push({
      lv: 'danger',
      t: 'Dạng +84 0… là dấu hiệu cuộc gọi VoIP lậu giả mạo số trong nước. Tổng đài hợp pháp không bao giờ giữ số 0 sau +84.',
    });
    r.carrier = 'Giả mạo VoIP';
    r.type = 'spoof';
    r.risk = 90;
    return r;
  }
  if (cc === '855') {
    const mob = longestPrefix(KH_MOBILE, nat);
    const area = areaOf(KH_AREA, nat);
    r.carrier = mob || (area ? 'Cố định' : 'Không rõ');
    r.area = r.carrier === 'Cố định' ? area : null;
    r.type = r.carrier === 'Cố định' ? 'landline' : 'mobile';
  } else if (cc === '95') {
    if (nat.startsWith('09')) {
      r.carrier = longestPrefix(MM_MOBILE, nat) || 'Không rõ';
    } else {
      r.carrier = 'Cố định';
      r.type = 'landline';
      r.area = areaOf(MM_AREA, nat);
    }
  } else {
    r.carrier = 'Quốc tế';
  }

  for (const g of RISK_GROUPS) {
    if (g.cc.includes(cc)) {
      r.flags.push({
        lv: g.w >= 60 ? 'danger' : 'warn',
        t: `Mã +${cc} thuộc nhóm "${g.label}". ${g.note}`,
      });
      r.risk = g.w;
    }
  }
  if (!r.flags.length) {
    r.flags.push({
      lv: 'warn',
      t: `Cuộc gọi quốc tế từ ${r.country}. Hãy thận trọng nếu bạn không có người thân hoặc giao dịch tại đây.`,
    });
  }
  return r;
}

export function formatPhone(p: string): string {
  if (!p) return '';
  if (p.startsWith('+')) {
    const cc = CC_LIST.find((c) => p.slice(1).startsWith(c));
    if (!cc) return p;
    return '+' + cc + ' ' + p.slice(1 + cc.length).replace(/(\d{2,3})(?=(\d{3})+$)/g, '$1 ');
  }
  if (/^(1900|1800)/.test(p)) return p.replace(/^(\d{4})(\d+)/, '$1 $2');
  return p.length === 10
    ? p.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3')
    : p.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3');
}

export function getCarrierLabel(p: string): string {
  const i = getPhoneInfo(p);
  return i.area ? `${i.carrier} · ${i.area}` : i.carrier;
}

export function getRiskLevel(score: number, dangerMin = 70, warnMin = 30): RiskLevel {
  return score >= dangerMin ? 'danger' : score >= warnMin ? 'warn' : 'safe';
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  danger: 'Lừa đảo',
  warn: 'Nghi ngờ',
  safe: 'An toàn',
};

export const RISK_TITLES: Record<RiskLevel, string> = {
  danger: 'Cảnh báo rủi ro cao',
  warn: 'Cần thận trọng xác minh',
  safe: 'Chưa ghi nhận báo cáo xấu',
};

export const SCAM_TIPS = [
  {
    tag: 'Giả mạo định danh',
    h: 'Giả công an yêu cầu "cập nhật VNeID"',
    p: 'Cơ quan công an không gọi điện yêu cầu cài ứng dụng qua link lạ hoặc chuyển tiền để chứng minh vô tội.',
  },
  {
    tag: 'Tài chính & Ngân hàng',
    h: 'Tin nhắn báo tài khoản sắp bị khóa',
    p: 'Tuyệt đối không bấm vào đường link trong SMS. Luôn kiểm tra trực tiếp trên ứng dụng chính thức của ngân hàng.',
  },
  {
    tag: 'Tuyển dụng trực tuyến',
    h: 'Việc nhẹ lương cao, làm nhiệm vụ hoàn tiền',
    p: 'Kẻ xấu trả thưởng nhỏ 1–2 lần đầu để tạo lòng tin, sau đó dụ nạp số tiền lớn hơn rồi khóa tài khoản.',
  },
  {
    tag: 'Giao nhận & COD',
    h: 'Giả bưu tá yêu cầu chuyển khoản trước',
    p: 'Kiểm tra mã đơn hàng trên sàn thương mại điện tử trước khi thanh toán. Không chuyển khoản cho số lạ.',
  },
];

const MSG_RULES: [RegExp, number, string][] = [
  [/https?:\/\/|www\.|\b[a-z0-9-]+\.(xyz|top|vip|cc|click|icu|site|online)\b/i, 30, 'Chứa đường link lạ, có nguy cơ dẫn tới trang giả mạo đánh cắp thông tin'],
  [/bit\.ly|tinyurl|cutt\.ly|t\.co\/|s\.id|rb\.gy/i, 20, 'Dùng link rút gọn che giấu tên miền thật'],
  [/otp|mã xác (thực|nhận|minh)|mã pin|mật khẩu/i, 30, 'Yêu cầu cung cấp mã OTP, mật khẩu hoặc mã PIN'],
  [/công an|viện kiểm sát|tòa án|cảnh sát|vneid|định danh|điều tra|rửa tiền/i, 30, 'Có dấu hiệu giả danh cơ quan công an hoặc tư pháp'],
  [/khóa|khoá|tạm ngưng|đóng băng|hết hạn|đình chỉ/i, 20, 'Đe dọa khóa tài khoản hoặc ngưng dịch vụ để gây hoảng loạn'],
  [/chuyển (khoản|tiền)|nạp tiền|đặt cọc|phí (xử lý|nhận)|ứng trước/i, 25, 'Yêu cầu chuyển tiền, nạp tiền hoặc đặt cọc trước'],
  [/trúng thưởng|nhận quà|hoàn tiền|miễn phí|hoa hồng|nhiệm vụ|lương cao|thu nhập/i, 25, 'Dụ dỗ bằng quà tặng, hoàn tiền hoặc việc nhẹ lương cao'],
  [/gấp|ngay lập tức|trong vòng \d+|hôm nay|cuối cùng/i, 15, 'Tạo áp lực thời gian buộc bạn hành động vội vàng'],
];

export function analyzeMessageText(text: string): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  for (const [regex, weight, reason] of MSG_RULES) {
    if (regex.test(text)) {
      score += weight;
      reasons.push(reason);
    }
  }
  return { score: Math.min(98, score), reasons };
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question: 'Người tự xưng cán bộ công an gọi điện, yêu cầu cài VNeID qua đường link lạ để xác minh hồ sơ.',
    options: [
      'Cài đặt nhanh theo hướng dẫn để tránh rắc rối',
      'Cúp máy ngay, gọi 113 hoặc đến trực tiếp công an phường xác minh',
      'Chụp ảnh CCCD gửi qua Zalo để họ tự kiểm tra',
    ],
    correctIndex: 1,
    explanation: 'Cơ quan công an không làm việc, không lấy lời khai qua điện thoại và không yêu cầu cài ứng dụng từ link lạ.',
  },
  {
    question: 'Nhận được tin nhắn từ đầu số lạ: "Tài khoản ngân hàng sắp bị khóa, bấm link để mở khóa ngay".',
    options: [
      'Mở ứng dụng ngân hàng chính thức hoặc gọi tổng đài in trên thẻ để kiểm tra',
      'Bấm ngay vào link trong tin nhắn vì sợ mất tiền',
      'Nhắn tin trả lời hỏi lại xem có phải thật không',
    ],
    correctIndex: 0,
    explanation: 'Ngân hàng không gửi link yêu cầu đăng nhập hoặc nhập OTP qua tin nhắn SMS.',
  },
  {
    question: 'Lời mời làm nhiệm vụ like video nhận thưởng, ban đầu được hoàn tiền thật nhưng sau đó yêu cầu nạp tiền lớn hơn.',
    options: [
      'Nạp thử một khoản nhỏ trước để lấy hoa hồng rồi rút',
      'Dừng lại ngay lập tức vì đây là kịch bản lừa đảo nhiệm vụ',
      'Giới thiệu thêm người thân tham gia cùng',
    ],
    correctIndex: 1,
    explanation: 'Kẻ xấu luôn trả thưởng nhỏ lúc đầu để tạo niềm tin, rồi chiếm đoạt khi bạn nạp khoản tiền lớn.',
  },
  {
    question: 'Cuộc gọi hiển thị dạng +84 024 1234 5678 tự xưng nhân viên viễn thông báo khóa SIM trong 2 giờ.',
    options: [
      'Làm theo bấm phím 9 gặp tổng đài viên',
      'Nhận biết ngay đây là cuộc gọi VoIP giả mạo (có số 0 sau +84) và cúp máy',
      'Đọc số CCCD để gia hạn sử dụng SIM',
    ],
    correctIndex: 1,
    explanation: 'Số điện thoại Việt Nam chuẩn quốc tế khi có +84 sẽ bỏ số 0 ở đầu. Dạng +84 0... là dấu hiệu giả mạo VoIP lậu.',
  },
];

export const UNLIST_ROLES = [
  { key: 'owner' as const, label: 'Chủ thuê bao' },
  { key: 'biz' as const, label: 'Doanh nghiệp' },
  { key: 'moved' as const, label: 'Số mới cấp lại' },
  { key: 'other' as const, label: 'Khác' },
];

export const UNLIST_REASONS = [
  'Số bị báo cáo nhầm lẫn',
  'Số bị kẻ xấu giả mạo hiển thị (spoofing)',
  'Số đã thu hồi và cấp cho chủ thuê bao mới',
  'Số doanh nghiệp / chăm sóc khách hàng hợp pháp',
  'Lý do khác',
];

export function formatMoneyVnd(val: number): string {
  if (!val || val <= 0) return '0 ₫';
  return val.toLocaleString('vi-VN') + ' ₫';
}

export function timeAgoVi(ms: number): string {
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(ms).toLocaleDateString('vi-VN');
}
