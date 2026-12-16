import type { ScamCategoryKey } from '../types';

export interface LawTier {
  k: string;
  lv: string;
  w: string;
  p: string;
}

export interface LawItem {
  id: string;
  kind: 'hs' | 'vb';
  no?: string;
  ic?: string;
  st?: string;
  name: string;
  src: string;
  tc: string;
  max: string;
  gist: string;
  acts: string[];
  tiers: LawTier[];
  points?: string[];
  extra: string;
  age: string;
  tip: string;
  rel: string[];
}

export interface QuickLawItem {
  icon: string;
  text: string;
  badge: string;
  lawId: string;
}

export interface HelpStepItem {
  title: string;
  desc: string;
}

export type TipCategoryKey = 'call' | 'sms' | 'bank' | 'net' | 'shop' | 'fam';

export interface TipCategoryMeta {
  key: TipCategoryKey;
  label: string;
  icon: string;
  color: string;
}

export interface SafetyTipItem {
  cat: TipCategoryKey;
  icon: string;
  title: string;
  desc: string;
}

export interface LegalDocSection {
  title: string;
  blocks: Array<string | string[]>;
}

const T1 = '#d98a0b';
const T2 = '#e8590c';
const T3 = '#e0453a';
const T4 = '#b4231a';

export const LAWS: LawItem[] = [
  {
    id: '174',
    kind: 'hs',
    no: '174',
    name: 'Tội lừa đảo chiếm đoạt tài sản',
    src: 'Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017, 2025), Điều 174',
    tc: T4,
    max: 'Đến tù chung thân',
    gist: 'Dùng thủ đoạn gian dối để người khác tin và tự nguyện giao tiền, tài sản cho mình.',
    acts: [
      'Giả danh công an, viện kiểm sát, ngân hàng, nhân viên giao hàng để yêu cầu chuyển tiền.',
      'Dựng dự án đầu tư, việc nhẹ lương cao, trúng thưởng giả để thu tiền đặt cọc, phí.',
      'Bán hàng giả, hàng không có thật rồi chiếm đoạt tiền thanh toán.',
    ],
    tiers: [
      {
        k: 'Khoản 1',
        lv: T1,
        w: 'Chiếm đoạt từ 2 triệu đến dưới 50 triệu đồng. Dưới 2 triệu đồng vẫn bị xử lý nếu thuộc trường hợp luật định (đã bị xử phạt hành chính về hành vi chiếm đoạt mà còn vi phạm, đã bị kết án chưa xóa án tích, gây ảnh hưởng xấu đến an ninh trật tự, hoặc tài sản là nguồn sống chính của nạn nhân).',
        p: 'Cải tạo không giam giữ đến 3 năm hoặc tù từ 6 tháng đến 3 năm',
      },
      {
        k: 'Khoản 2',
        lv: T2,
        w: 'Có tổ chức, có tính chất chuyên nghiệp, tái phạm nguy hiểm, hoặc chiếm đoạt từ 50 triệu đến dưới 200 triệu đồng, cùng một số tình tiết khác.',
        p: 'Tù từ 2 năm đến 7 năm',
      },
      {
        k: 'Khoản 3',
        lv: T3,
        w: 'Chiếm đoạt từ 200 triệu đến dưới 500 triệu đồng, hoặc lợi dụng thiên tai, dịch bệnh.',
        p: 'Tù từ 7 năm đến 15 năm',
      },
      {
        k: 'Khoản 4',
        lv: T4,
        w: 'Chiếm đoạt từ 500 triệu đồng trở lên.',
        p: 'Tù từ 12 năm đến 20 năm hoặc tù chung thân',
      },
    ],
    extra:
      'Hình phạt bổ sung: có thể bị phạt tiền từ 10 triệu đến 100 triệu đồng, cấm đảm nhiệm chức vụ, cấm hành nghề hoặc làm công việc nhất định từ 1 đến 5 năm, hoặc tịch thu một phần hoặc toàn bộ tài sản.',
    age: 'Từ đủ 16 tuổi chịu trách nhiệm hình sự ở mọi khung. Từ đủ 14 đến dưới 16 tuổi chỉ chịu trách nhiệm ở khoản 3 và khoản 4.',
    tip: 'Luật sửa đổi Bộ luật Hình sự số 86/2025/QH15 (hiệu lực 01/7/2025) không sửa Điều 174. Lừa đảo thực hiện qua mạng có thể bị xử theo Điều 174 hoặc Điều 290 tùy tính chất hành vi.',
    rel: ['290', '324'],
  },
  {
    id: '290',
    kind: 'hs',
    no: '290',
    st: 'Lừa đảo chiếm đoạt tài sản qua mạng',
    name: 'Tội sử dụng mạng máy tính, mạng viễn thông, phương tiện điện tử để chiếm đoạt tài sản',
    src: 'Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017, 2025), Điều 290',
    tc: T4,
    max: 'Đến 20 năm tù',
    gist: 'Dùng mạng, điện thoại, ứng dụng, phần mềm để chiếm đoạt tài sản khi hành vi không thuộc tội trộm cắp hay lừa đảo (Điều 173, 174).',
    acts: [
      'Gửi tin nhắn, đường link, mã QR giả để lấy mã OTP rồi rút tiền trong tài khoản.',
      'Chiếm tài khoản mạng xã hội, nhắn tin mạo danh chủ tài khoản để vay tiền.',
      'Cài ứng dụng giả, mã độc để điều khiển điện thoại và chuyển tiền.',
      'Viết phần mềm lừa đảo, bán hoặc cho thuê công cụ để người khác dùng chiếm đoạt tài sản có thể bị xử lý đồng phạm.',
    ],
    tiers: [
      {
        k: 'Khoản 1',
        lv: T1,
        w: 'Chiếm đoạt từ 2 triệu đến dưới 50 triệu đồng hoặc thuộc một số trường hợp luật định.',
        p: 'Cải tạo không giam giữ đến 3 năm hoặc tù từ 6 tháng đến 3 năm',
      },
      {
        k: 'Khoản 2',
        lv: T2,
        w: 'Có tổ chức, tái phạm nguy hiểm, hoặc chiếm đoạt từ 50 triệu đến dưới 200 triệu đồng, cùng một số tình tiết khác.',
        p: 'Tù từ 2 năm đến 7 năm',
      },
      {
        k: 'Khoản 3',
        lv: T3,
        w: 'Chiếm đoạt từ 200 triệu đến dưới 500 triệu đồng.',
        p: 'Tù từ 7 năm đến 15 năm',
      },
      {
        k: 'Khoản 4',
        lv: T4,
        w: 'Chiếm đoạt từ 500 triệu đồng trở lên.',
        p: 'Tù từ 12 năm đến 20 năm',
      },
    ],
    extra:
      'Hình phạt bổ sung: người phạm tội còn có thể bị phạt tiền, cấm đảm nhiệm chức vụ, cấm hành nghề hoặc làm công việc nhất định, tịch thu tài sản.',
    age: 'Từ đủ 16 tuổi chịu trách nhiệm ở khoản 1 và 2. Từ đủ 14 tuổi chịu trách nhiệm ở khoản 3 và 4.',
    tip: 'Điều 290 chỉ áp dụng khi hành vi không thuộc trường hợp của Điều 173 và Điều 174. Việc chọn điều luật do cơ quan tiến hành tố tụng quyết định theo từng vụ việc.',
    rel: ['174', '291'],
  },
  {
    id: '291',
    kind: 'hs',
    no: '291',
    st: 'Mua bán, thu thập thông tin tài khoản ngân hàng',
    name: 'Tội thu thập, tàng trữ, trao đổi, mua bán, công khai hóa trái phép thông tin về tài khoản ngân hàng',
    src: 'Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017, 2025), Điều 291',
    tc: T3,
    max: 'Phạt tù theo số lượng, thiệt hại',
    gist: 'Thu gom, mua bán, trao đổi hoặc tung ra thông tin tài khoản ngân hàng của người khác khi chưa được phép.',
    acts: [
      'Tuyển người mở hộ, cho thuê hoặc bán tài khoản ngân hàng cho đường dây lừa đảo, đánh bạc.',
      'Mua bán danh sách tài khoản, thông tin thẻ, dữ liệu đăng nhập ngân hàng.',
      'Đăng công khai thông tin tài khoản của người khác trên mạng xã hội, nhóm chat.',
    ],
    tiers: [],
    points: [
      'Có nhiều khung hình phạt, từ phạt tiền hoặc cải tạo không giam giữ đến tù có thời hạn.',
      'Mức xử lý tăng theo số lượng tài khoản, số thông tin bị thu thập, số lợi bất chính và thiệt hại gây ra.',
      'Có tổ chức, hoặc tái phạm nguy hiểm là tình tiết tăng nặng.',
    ],
    extra:
      'Hình phạt bổ sung: người phạm tội còn có thể bị phạt tiền, cấm đảm nhiệm chức vụ, cấm hành nghề hoặc làm công việc nhất định.',
    age: 'Từ đủ 16 tuổi chịu trách nhiệm hình sự.',
    tip: 'Cho thuê, cho mượn hoặc bán tài khoản của chính mình cũng bị xử phạt hành chính, và có thể bị xem xét trách nhiệm hình sự nếu tài khoản dùng để nhận tiền lừa đảo hoặc rửa tiền.',
    rel: ['nd340', '324'],
  },
  {
    id: '324',
    kind: 'hs',
    no: '324',
    name: 'Tội rửa tiền',
    src: 'Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017, 2025), Điều 324',
    tc: T3,
    max: 'Phạt tù nhiều năm',
    gist: 'Tham gia giao dịch tài chính, ngân hàng nhằm che giấu nguồn gốc bất hợp pháp của tiền, tài sản do phạm tội mà có.',
    acts: [
      'Nhận tiền lừa đảo vào tài khoản của mình rồi chuyển tiếp, rút ra hoặc đổi sang tiền điện tử theo chỉ đạo.',
      'Quét khuôn mặt, đăng ký hộ tài khoản để đường dây chuyển tiền phạm pháp.',
      'Biết hoặc có cơ sở để biết tiền do người khác phạm tội mà có nhưng vẫn cố ý tham gia giao dịch.',
    ],
    tiers: [
      {
        k: 'Khoản 1',
        lv: T2,
        w: 'Tham gia trực tiếp hoặc gián tiếp vào giao dịch để che giấu nguồn gốc tiền, tài sản do phạm tội mà có.',
        p: 'Tù từ 1 năm đến 5 năm',
      },
      {
        k: 'Khoản 2',
        lv: T3,
        w: 'Có tổ chức, phạm tội nhiều lần, hoặc giá trị tài sản lớn.',
        p: 'Tù từ 5 năm đến 10 năm',
      },
    ],
    extra:
      'Các khung sau nặng hơn khi giá trị rất lớn hoặc đặc biệt lớn. Có thể bị phạt tiền, cấm hành nghề, tịch thu tài sản.',
    age: 'Từ đủ 16 tuổi chịu trách nhiệm hình sự.',
    tip: 'Lời nhờ nhận hộ tiền, làm việc online hưởng hoa hồng bằng tài khoản cá nhân là dấu hiệu thường gặp của đường dây rửa tiền. Hãy từ chối và báo công an.',
    rel: ['291', 'nd340'],
  },
  {
    id: '155',
    kind: 'hs',
    no: '155-156',
    st: 'Làm nhục, vu khống người khác',
    name: 'Tội làm nhục người khác (Điều 155) và Tội vu khống (Điều 156)',
    src: 'Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017, 2025), Điều 155 và Điều 156',
    tc: T1,
    max: 'Phạt tiền đến tù',
    gist: 'Khi báo cáo số lừa đảo, chỉ nêu đúng sự việc bạn gặp. Bịa đặt hoặc bôi nhọ người khác có thể bị xử lý.',
    acts: [
      'Bịa đặt hoặc loan truyền điều biết là sai sự thật nhằm xúc phạm danh dự, nhân phẩm hoặc gây thiệt hại quyền, lợi ích của người khác.',
      'Đăng bình luận lăng mạ, kèm ảnh, thông tin đời tư của người bị nghi ngờ.',
      'Báo cáo sai hàng loạt để trả thù hoặc cạnh tranh.',
    ],
    tiers: [],
    points: [
      'Mức xử lý từ phạt tiền, cải tạo không giam giữ đến tù có thời hạn, tùy tính chất và hậu quả.',
      'Hành vi thực hiện trên mạng, có nhiều người tiếp cận, hoặc lặp lại có thể bị xử lý nặng hơn.',
      'Nếu bạn là người bị báo cáo nhầm, bạn có thể gửi yêu cầu gỡ số kèm minh chứng ngay trong ứng dụng.',
    ],
    extra:
      'Cách an toàn: mô tả khách quan điều bạn đã trực tiếp gặp (thời gian, nội dung cuộc gọi, tin nhắn), không kết luận cá nhân, không đăng CCCD, số tài khoản, địa chỉ nhà.',
    age: 'Từ đủ 16 tuổi chịu trách nhiệm hình sự.',
    tip: 'Quy định này bảo vệ cả bạn lẫn người khác: báo cáo trung thực giúp cộng đồng, báo cáo sai có thể gây hại cho người vô tội.',
    rel: ['174'],
  },
  {
    id: 'nd340',
    kind: 'vb',
    ic: 'landmark',
    name: 'Nghị định 340/2025/NĐ-CP về xử phạt vi phạm hành chính trong lĩnh vực tiền tệ và ngân hàng',
    src: 'Chính phủ, có hiệu lực từ 09/02/2026',
    tc: '#3b82f6',
    max: 'Phạt tiền, mức cao',
    gist: 'Quy định các hành vi bị xử phạt khi sử dụng tài khoản ngân hàng, trong đó có việc mua bán, thuê, mượn tài khoản thanh toán.',
    acts: [],
    tiers: [],
    points: [
      'Mua, bán, thuê, cho thuê, mượn, cho mượn tài khoản thanh toán, hoặc mua bán thông tin tài khoản thanh toán đều là hành vi vi phạm (Điều 30).',
      'Mức phạt tiền được nâng cao so với quy định cũ và khác nhau giữa cá nhân với tổ chức, theo từng tình tiết. Hãy đối chiếu văn bản gốc để biết mức cụ thể.',
      'Nếu tài khoản bị dùng để nhận tiền lừa đảo, đánh bạc hoặc rửa tiền, chủ tài khoản còn có thể bị truy cứu trách nhiệm hình sự.',
    ],
    extra:
      'Lời khuyên: tài khoản chỉ nên do chính chủ đứng tên và sử dụng. Không cho ai mượn, không nhận hoa hồng để nhận hộ tiền.',
    age: '',
    tip: 'Cơ quan công an khuyến cáo không bán, cho thuê, cho mượn tài khoản ngân hàng, căn cước công dân hoặc thông tin cá nhân dưới mọi hình thức.',
    rel: ['291', '324'],
  },
  {
    id: 'dlcn',
    kind: 'vb',
    ic: 'database',
    name: 'Luật Bảo vệ dữ liệu cá nhân 2025 (số 91/2025/QH15) và Nghị định 356/2025/NĐ-CP',
    src: 'Quốc hội, có hiệu lực từ 01/01/2026',
    tc: '#8b5cf6',
    max: 'Quyền của bạn',
    gist: 'Quy định cách tổ chức, cá nhân thu thập, sử dụng dữ liệu cá nhân và trao cho bạn quyền kiểm soát dữ liệu của mình.',
    acts: [],
    tiers: [],
    points: [
      'Bạn có quyền được biết, đồng ý hoặc không đồng ý, truy cập, chỉnh sửa, yêu cầu xóa dữ liệu và rút lại sự đồng ý đã cho.',
      'Pháp luật cấm mua bán dữ liệu cá nhân. Việc thu thập, xử lý phải đúng phạm vi, mục đích cụ thể, rõ ràng.',
      'Nghị định 356/2025/NĐ-CP hướng dẫn chi tiết việc thực hiện luật và thay thế Nghị định 13/2023/NĐ-CP, cũng có hiệu lực từ 01/01/2026.',
      'Khi nhận yêu cầu thực hiện quyền của chủ thể dữ liệu, bên xử lý phải thực hiện trong thời hạn luật định.',
    ],
    extra:
      'CheckSố chỉ nhận tên hiển thị và ảnh đại diện khi bạn đăng nhập. Xem chi tiết tại Chính sách bảo mật.',
    age: '',
    tip: 'Thông tin trong trang này tóm tắt ở mức khái quát. Hãy đọc văn bản gốc trên Cổng thông tin pháp luật quốc gia hoặc Công báo khi cần trích dẫn.',
    rel: ['291'],
  },
];

export function getLawById(id: string): LawItem | undefined {
  return LAWS.find((l) => l.id === id);
}

export function getLawShortName(l: LawItem): string {
  return l.st || (l.kind === 'hs' ? l.name : l.name.split(' về ')[0].split(' (')[0]);
}

export const QUICK_LAW_MAP: QuickLawItem[] = [
  {
    icon: 'phone-call',
    text: 'Giả danh công an, ngân hàng, gọi nhắn để bắt chuyển tiền',
    badge: 'Đ.174',
    lawId: '174',
  },
  {
    icon: 'link',
    text: 'Gửi link giả, mã QR giả, ứng dụng giả để lấy OTP và tiền',
    badge: 'Đ.290',
    lawId: '290',
  },
  {
    icon: 'landmark',
    text: 'Mua bán, cho thuê, cho mượn tài khoản ngân hàng',
    badge: 'NĐ 340',
    lawId: 'nd340',
  },
  {
    icon: 'database',
    text: 'Mua bán, thu thập dữ liệu cá nhân trái phép',
    badge: 'Luật 2025',
    lawId: 'dlcn',
  },
  {
    icon: 'megaphone',
    text: 'Báo cáo sai sự thật, bôi nhọ người khác',
    badge: 'Đ.155-156',
    lawId: '155',
  },
];

export const SCAM_HELP_STEPS: HelpStepItem[] = [
  {
    title: 'Dừng ngay, không chuyển thêm',
    desc: 'Đừng làm theo yêu cầu tiếp theo của đối tượng, kể cả khi bị dọa hoặc hối thúc.',
  },
  {
    title: 'Gọi ngân hàng của bạn',
    desc: 'Gọi tổng đài ghi ở mặt sau thẻ hoặc trong app ngân hàng, báo giao dịch nghi lừa đảo để được hỗ trợ khóa tài khoản, chặn giao dịch.',
  },
  {
    title: 'Giữ lại bằng chứng',
    desc: 'Chụp màn hình tin nhắn, số điện thoại, tài khoản nhận tiền, biên lai chuyển khoản. Không xóa cuộc trò chuyện.',
  },
  {
    title: 'Trình báo cơ quan công an',
    desc: 'Đến công an xã, phường hoặc nơi cư trú gần nhất, hoặc gọi 113 khi khẩn cấp. Mang theo bằng chứng và giấy tờ tùy thân.',
  },
  {
    title: 'Đổi mật khẩu, bật xác thực 2 lớp',
    desc: 'Nếu đã nhập thông tin vào đường link lạ hoặc cài ứng dụng lạ, hãy đổi mật khẩu, gỡ ứng dụng đó và đăng xuất các thiết bị lạ.',
  },
  {
    title: 'Báo cáo trên CheckSố',
    desc: 'Gửi báo cáo số lừa đảo để cảnh báo người khác. Không ghi CCCD, mã OTP hay số tài khoản của bạn.',
  },
];

export const TIP_CATEGORIES: Record<TipCategoryKey, TipCategoryMeta> = {
  call: { key: 'call', label: 'Cuộc gọi', icon: 'phone', color: '#14a58f' },
  sms: { key: 'sms', label: 'Tin nhắn', icon: 'message-square', color: '#d98a0b' },
  bank: { key: 'bank', label: 'Ngân hàng', icon: 'landmark', color: '#e0453a' },
  net: { key: 'net', label: 'Mạng xã hội', icon: 'globe', color: '#8b5cf6' },
  shop: { key: 'shop', label: 'Mua sắm, việc làm', icon: 'shopping-bag', color: '#3b82f6' },
  fam: { key: 'fam', label: 'Gia đình', icon: 'users', color: '#ec4899' },
};

export const SAFETY_TIPS_22: SafetyTipItem[] = [
  {
    cat: 'call',
    icon: 'phone-off',
    title: 'Cúp máy, gọi lại số chính thức',
    desc: 'Tự tra số tổng đài trên website hoặc mặt sau thẻ. Đừng gọi lại số vừa gọi cho bạn.',
  },
  {
    cat: 'call',
    icon: 'shield-alert',
    title: 'Công an không xử án qua điện thoại',
    desc: 'Cơ quan nhà nước không yêu cầu chuyển tiền, cài ứng dụng hay giữ bí mật vụ án qua điện thoại.',
  },
  {
    cat: 'call',
    icon: 'clock',
    title: 'Bị hối thúc là dấu hiệu đáng ngờ',
    desc: 'Đối tượng thường dọa khóa tài khoản, bắt giữ trong vài giờ. Hãy dừng lại và hỏi người thân.',
  },
  {
    cat: 'call',
    icon: 'globe',
    title: 'Số lạ báo trúng thưởng, hoàn tiền',
    desc: 'Phần thưởng thật không bắt bạn đóng phí trước. Bỏ qua và chặn số.',
  },
  {
    cat: 'sms',
    icon: 'link',
    title: 'Không bấm link lạ trong tin nhắn',
    desc: 'Tự mở app hoặc website chính thức để kiểm tra, đừng bấm đường link gửi kèm.',
  },
  {
    cat: 'sms',
    icon: 'scissors',
    title: 'Link rút gọn che địa chỉ thật',
    desc: 'Gặp bit.ly hay link rút gọn từ người lạ thì đừng mở, nhất là khi yêu cầu đăng nhập.',
  },
  {
    cat: 'sms',
    icon: 'triangle-alert',
    title: 'Tin báo khóa tài khoản',
    desc: 'Mở app ngân hàng để xem thông báo thật, không đăng nhập qua đường link trong tin nhắn.',
  },
  {
    cat: 'bank',
    icon: 'key-round',
    title: 'OTP là của riêng bạn',
    desc: 'Không ai chính đáng cần mã OTP của bạn, kể cả nhân viên ngân hàng.',
  },
  {
    cat: 'bank',
    icon: 'shield-ban',
    title: 'Không có “tài khoản an toàn”',
    desc: 'Yêu cầu chuyển tiền sang “tài khoản an toàn” hay tài khoản giám sát luôn là lừa đảo.',
  },
  {
    cat: 'bank',
    icon: 'bell-ring',
    title: 'Bật thông báo biến động số dư',
    desc: 'Đặt hạn mức giao dịch phù hợp để hạn chế thiệt hại nếu có sự cố.',
  },
  {
    cat: 'bank',
    icon: 'app-window',
    title: 'Chỉ cài ứng dụng từ kho chính thức',
    desc: 'Không cài file .apk hay ứng dụng gửi qua tin nhắn, kể cả khi nói là “ứng dụng công an, dịch vụ công”.',
  },
  {
    cat: 'bank',
    icon: 'id-card',
    title: 'Không cho thuê, cho mượn tài khoản',
    desc: 'Hoa hồng nhận hộ tiền có thể khiến bạn bị phạt, thậm chí bị truy cứu hình sự.',
  },
  {
    cat: 'net',
    icon: 'video',
    title: 'Bạn bè nhắn vay tiền? Gọi xác minh',
    desc: 'Tài khoản có thể bị chiếm. Gọi trực tiếp bằng số cũ, hỏi một điều chỉ hai người biết.',
  },
  {
    cat: 'net',
    icon: 'bot',
    title: 'Cẩn thận video, giọng nói giả',
    desc: 'Hình ảnh và giọng nói có thể bị làm giả bằng AI. Đừng chuyển tiền chỉ vì thấy mặt, nghe giọng.',
  },
  {
    cat: 'net',
    icon: 'heart-handshake',
    title: 'Kết bạn mạng gửi quà, nhờ đóng phí',
    desc: 'Quà, bưu kiện vướng hải quan cần đóng phí gấp là chiêu quen thuộc.',
  },
  {
    cat: 'net',
    icon: 'trending-up',
    title: 'Đầu tư cam kết lãi cao, không rủi ro',
    desc: 'Lãi vài phần trăm mỗi ngày, có người dẫn dắt vào nhóm kín: hãy dừng lại.',
  },
  {
    cat: 'shop',
    icon: 'briefcase',
    title: 'Việc nhẹ lương cao, làm nhiệm vụ',
    desc: 'Ban đầu trả tiền thật để dụ nạp nhiều hơn rồi chiếm đoạt. Việc thật không thu tiền đặt cọc.',
  },
  {
    cat: 'shop',
    icon: 'package',
    title: 'Đơn hàng bạn không đặt',
    desc: 'Giao hàng bắt chuyển khoản trước, hoặc “hoàn tiền” qua link: hãy từ chối nhận và kiểm tra với sàn.',
  },
  {
    cat: 'shop',
    icon: 'shopping-bag',
    title: 'Mua hàng nên có bảo chứng',
    desc: 'Ưu tiên thanh toán qua sàn có giữ tiền, tránh chuyển toàn bộ trước cho shop lạ.',
  },
  {
    cat: 'fam',
    icon: 'users',
    title: 'Dặn ông bà, ba mẹ 3 điều',
    desc: 'Không đọc OTP, không chuyển tiền cho người lạ, không cài ứng dụng lạ. Hãy gọi hỏi con cháu trước.',
  },
  {
    cat: 'fam',
    icon: 'baby',
    title: 'Trẻ em và mạng xã hội',
    desc: 'Dạy con không chia sẻ ảnh giấy tờ, địa chỉ, mật khẩu và báo với người lớn khi có người lạ nhắn tin.',
  },
  {
    cat: 'fam',
    icon: 'heart-handshake',
    title: 'Cả nhà có một “từ khóa” chung',
    desc: 'Thống nhất cách xác minh khi có người nhắn vay tiền, tránh bị mạo danh người thân.',
  },
];

export function getDailyTipIndex(): number {
  const d = new Date();
  const n = Math.floor(
    (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5
  );
  return n % SAFETY_TIPS_22.length;
}

export const TERMS_SUMMARY: string[] = [
  'Kết quả tra cứu chỉ mang tính tham khảo, không phải kết luận của cơ quan nhà nước.',
  'Báo cáo phải trung thực. Bịa đặt hoặc bôi nhọ người khác có thể bị xử lý theo pháp luật.',
  'Không đăng CCCD, số tài khoản, mã OTP hay ảnh của người khác khi chưa được đồng ý.',
  'Chúng tôi có quyền ẩn hoặc gỡ nội dung vi phạm. Yêu cầu gỡ số được phản hồi dự kiến trong khoảng 3 ngày làm việc.',
];

export const PRIVACY_SUMMARY: string[] = [
  'Ứng dụng không thu thập tin nhắn, danh bạ, mã OTP, mật khẩu hay giấy tờ tùy thân.',
  'Khi đăng nhập chỉ nhận tên hiển thị, ảnh đại diện và email xác thực từ Google.',
  'Chúng tôi không bán dữ liệu cá nhân của bạn.',
  'Bạn có quyền biết, truy cập, chỉnh sửa, xóa dữ liệu và rút lại sự đồng ý. Dữ liệu trên máy có thể xóa ngay ở cuối trang.',
];

export const TERMS_SECTIONS: LegalDocSection[] = [
  {
    title: 'Chấp nhận điều khoản',
    blocks: [
      'Khi mở hoặc sử dụng CheckSố (gọi tắt là “Ứng dụng”), bạn xác nhận đã đọc, hiểu và đồng ý với Điều khoản sử dụng này cùng Chính sách bảo mật. Nếu không đồng ý, vui lòng ngừng sử dụng Ứng dụng.',
      'Người dưới 18 tuổi nên sử dụng Ứng dụng dưới sự hướng dẫn của cha mẹ hoặc người giám hộ.',
    ],
  },
  {
    title: 'Dịch vụ cung cấp',
    blocks: [
      'Ứng dụng giúp bạn:',
      [
        'Tra cứu số điện thoại dựa trên báo cáo của cộng đồng và các quy tắc phân tích tự động.',
        'Gửi báo cáo, bình luận về số điện thoại, tin nhắn hoặc đường link đáng ngờ.',
        'Kiểm tra nhanh nội dung tin nhắn, đường link nghi ngờ ngay trên thiết bị.',
        'Gửi yêu cầu gỡ số khỏi danh sách cảnh báo.',
        'Xem mẹo an toàn và thông tin pháp luật về lừa đảo.',
      ],
      'Bạn có thể dùng phần lớn tính năng mà không cần đăng nhập.',
    ],
  },
  {
    title: 'Kết quả chỉ mang tính tham khảo',
    blocks: [
      'Điểm rủi ro, nhãn cảnh báo và số lượt báo cáo là ước lượng tự động từ báo cáo của cộng đồng. Đó không phải kết luận của cơ quan nhà nước hay tòa án rằng một cá nhân, tổ chức đã vi phạm pháp luật.',
      'Một số không có cảnh báo không có nghĩa là an toàn. Hãy luôn tự xác minh qua kênh chính thức trước khi chuyển tiền hoặc cung cấp thông tin.',
      'Thông tin pháp luật trong Ứng dụng là bản tóm tắt để tham khảo, không phải tư vấn pháp lý. Khi cần, hãy tham khảo luật sư hoặc cơ quan có thẩm quyền.',
    ],
  },
  {
    title: 'Tài khoản và đăng nhập',
    blocks: [
      'Bạn có thể đăng nhập bằng tài khoản Google. Ứng dụng chỉ nhận tên hiển thị, ảnh đại diện và mã định danh do nhà cung cấp trả về. Ứng dụng không nhận mật khẩu, tin nhắn hay danh bạ của bạn.',
      'Bạn chịu trách nhiệm bảo mật thiết bị và tài khoản của mình, và có thể đăng xuất bất cứ lúc nào.',
    ],
  },
  {
    title: 'Quy tắc khi báo cáo và bình luận',
    blocks: [
      'Bạn cam kết:',
      [
        'Nội dung trung thực, chỉ nêu sự việc bạn trực tiếp gặp, mô tả khách quan, không suy diễn.',
        'Không đăng CCCD, số tài khoản, mã OTP, mật khẩu, địa chỉ nhà hoặc ảnh của người khác khi chưa được đồng ý.',
        'Không xúc phạm, vu khống, đe dọa, phân biệt đối xử hay kích động.',
        'Không báo cáo sai, báo cáo hàng loạt hoặc chấm điểm để trả thù, cạnh tranh.',
      ],
      'Báo cáo sai sự thật có thể bị xử lý theo pháp luật, ví dụ về vu khống và làm nhục người khác (xem mục Pháp luật).',
    ],
  },
  {
    title: 'Kiểm duyệt nội dung',
    blocks: [
      'Chúng tôi có quyền xem xét, ẩn, chỉnh sửa hoặc gỡ nội dung vi phạm mà không cần báo trước, và hạn chế người vi phạm nhiều lần.',
      'Báo cáo thường được xem xét trong khoảng 24 giờ, nhưng đây là mục tiêu chứ không phải cam kết.',
    ],
  },
  {
    title: 'Yêu cầu gỡ số',
    blocks: [
      'Chủ số, doanh nghiệp hoặc người dùng mới của số có thể gửi yêu cầu gỡ kèm giấy tờ hoặc ảnh minh chứng. Thời gian phản hồi dự kiến trong khoảng 3 ngày làm việc.',
      'Chúng tôi có thể từ chối khi chưa đủ căn cứ. Cung cấp thông tin hoặc giấy tờ giả mạo là hành vi vi phạm.',
      'Minh chứng chỉ được dùng để xác minh yêu cầu này.',
    ],
  },
  {
    title: 'Hành vi bị cấm',
    blocks: [
      'Bạn không được:',
      [
        'Dùng Ứng dụng để lừa đảo, quấy rối, theo dõi, bôi nhọ hoặc tống tiền người khác.',
        'Mạo danh cá nhân, tổ chức hay cơ quan nhà nước.',
        'Truy cập trái phép, dò quét lỗ hổng, thu thập dữ liệu hàng loạt hoặc đảo ngược kỹ thuật.',
        'Phát tán mã độc, gây quá tải hoặc cản trở hoạt động của Ứng dụng.',
        'Mua bán, trao đổi dữ liệu thu thập từ Ứng dụng.',
      ],
    ],
  },
  {
    title: 'Quyền sở hữu trí tuệ',
    blocks: [
      'Ứng dụng, giao diện, tên và biểu tượng CheckSố thuộc đơn vị vận hành.',
      'Nội dung bạn gửi vẫn thuộc về bạn. Bạn cấp cho chúng tôi quyền không độc quyền, miễn phí để lưu trữ, hiển thị và tổng hợp (ẩn danh) nhằm mục đích cảnh báo cộng đồng.',
    ],
  },
  {
    title: 'Miễn trừ và giới hạn trách nhiệm',
    blocks: [
      'Ứng dụng được cung cấp “như hiện có”. Chúng tôi không bảo đảm thông tin luôn đầy đủ, chính xác, cập nhật hoặc dịch vụ không gián đoạn.',
      'Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm đối với thiệt hại gián tiếp phát sinh do dựa vào kết quả của Ứng dụng. Quyền lợi của người tiêu dùng theo pháp luật không bị loại trừ.',
    ],
  },
  {
    title: 'Thay đổi và chấm dứt',
    blocks: [
      'Chúng tôi có thể cập nhật Điều khoản và sẽ thông báo trong Ứng dụng. Việc tiếp tục sử dụng sau khi cập nhật được hiểu là bạn chấp nhận nội dung mới.',
      'Chúng tôi có thể tạm ngưng hoặc chấm dứt quyền truy cập của người vi phạm Điều khoản.',
    ],
  },
  {
    title: 'Luật áp dụng và giải quyết tranh chấp',
    blocks: [
      'Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Tranh chấp phát sinh sẽ được giải quyết trước hết bằng thương lượng. Nếu không đạt được thỏa thuận, các bên có thể đưa ra Tòa án có thẩm quyền tại Việt Nam.',
    ],
  },
  {
    title: 'Thông tin đơn vị vận hành và liên hệ',
    blocks: [
      'Đơn vị vận hành: Hệ thống CheckSố Cộng đồng.',
      'Kênh tiếp nhận hỗ trợ: Mục Gỡ số / Phản hồi trực tiếp trong ứng dụng.',
    ],
  },
];

export const PRIVACY_SECTIONS: LegalDocSection[] = [
  {
    title: 'Dữ liệu chúng tôi xử lý',
    blocks: [
      'Tùy cách bạn dùng Ứng dụng, có thể gồm:',
      [
        'Đăng nhập: tên hiển thị, ảnh đại diện, email và mã định danh do Google cung cấp.',
        'Tra cứu và báo cáo: số điện thoại bạn tra cứu hoặc báo cáo, nội dung mô tả, thông tin minh chứng bạn tự đính kèm.',
        'Trên thiết bị: lịch sử tra cứu, số đã chặn, cài đặt, cỡ chữ, giao diện sáng tối.',
      ],
      'Ứng dụng không thu thập tin nhắn, danh bạ, mã OTP, mật khẩu hay giấy tờ tùy thân của bạn.',
    ],
  },
  {
    title: 'Mục đích sử dụng',
    blocks: [
      'Dữ liệu được dùng để: cung cấp tính năng tra cứu, báo cáo và cảnh báo; xác minh yêu cầu gỡ số; ngăn chặn lạm dụng; cải thiện chất lượng dịch vụ; tuân thủ yêu cầu của cơ quan nhà nước có thẩm quyền theo quy định của pháp luật.',
    ],
  },
  {
    title: 'Sự đồng ý của bạn',
    blocks: [
      'Chúng tôi chỉ xử lý dữ liệu cá nhân khi có sự đồng ý của bạn hoặc theo căn cứ pháp luật cho phép. Bạn đồng ý khi chủ động đăng nhập hoặc gửi báo cáo, và có thể rút lại sự đồng ý bất cứ lúc nào.',
    ],
  },
  {
    title: 'Quyền của bạn',
    blocks: [
      'Theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026) và Nghị định 356/2025/NĐ-CP, bạn có quyền:',
      [
        'Được biết dữ liệu của mình được xử lý như thế nào.',
        'Đồng ý hoặc không đồng ý cho xử lý dữ liệu.',
        'Truy cập, xem và yêu cầu chỉnh sửa dữ liệu.',
        'Yêu cầu xóa dữ liệu.',
        'Rút lại sự đồng ý đã cho.',
      ],
      'Với dữ liệu lưu trên thiết bị, bạn có thể tự xóa ngay bằng nút ở cuối trang này.',
    ],
  },
  {
    title: 'Nơi lưu trữ và thời hạn',
    blocks: [
      'Cài đặt giao diện, cỡ chữ và danh sách cục bộ khi chưa đăng nhập được lưu trên thiết bị của bạn. Khi đăng nhập, báo cáo, bình luận, lịch sử và hồ sơ gỡ số được đồng bộ bảo mật qua hệ thống cơ sở dữ liệu đám mây trong thời gian cần thiết.',
    ],
  },
  {
    title: 'Chia sẻ dữ liệu',
    blocks: [
      'Chúng tôi không bán dữ liệu cá nhân của bạn. Pháp luật cũng cấm mua bán dữ liệu cá nhân.',
      'Báo cáo của bạn được hiển thị cho cộng đồng ở dạng đã che bớt danh tính (ví dụ “Ng***h, Hà Nội”). Dữ liệu chỉ được cung cấp cho cơ quan nhà nước khi có yêu cầu hợp pháp.',
    ],
  },
  {
    title: 'Bảo mật',
    blocks: [
      'Chúng tôi áp dụng biện pháp kỹ thuật và phân quyền kiểm soát chặt chẽ để bảo vệ dữ liệu. Hãy giữ bí mật thiết bị, đăng xuất khi dùng máy chung và báo ngay cho chúng tôi nếu nghi ngờ lộ lọt.',
    ],
  },
  {
    title: 'Người dưới 18 tuổi',
    blocks: [
      'Người dưới 18 tuổi nên dùng Ứng dụng khi có cha mẹ hoặc người giám hộ đồng hành, và không nên gửi thông tin cá nhân của mình hay của người khác.',
    ],
  },
  {
    title: 'Thay đổi chính sách',
    blocks: [
      'Khi cập nhật Chính sách, chúng tôi sẽ thông báo trong Ứng dụng. Phiên bản mới có hiệu lực từ ngày công bố.',
    ],
  },
  {
    title: 'Liên hệ',
    blocks: [
      'Đơn vị chịu trách nhiệm xử lý dữ liệu: Hệ thống CheckSố Cộng đồng.',
      'Kênh tiếp nhận yêu cầu về dữ liệu cá nhân: Mục Quản trị & Hỗ trợ trong ứng dụng.',
    ],
  },
];

export const TREND7: Record<ScamCategoryKey, number[]> = {
  police: [182, 176, 201, 219, 243, 262, 291],
  bank: [154, 160, 149, 171, 168, 190, 204],
  job: [121, 134, 140, 129, 157, 166, 172],
  invest: [96, 88, 104, 99, 117, 121, 119],
  ship: [88, 92, 85, 101, 96, 104, 111],
  loan: [41, 46, 44, 52, 49, 55, 58],
  ads: [63, 59, 66, 61, 70, 64, 68],
  other: [22, 25, 21, 27, 24, 26, 25],
};

export const TREND_COLORS: Record<ScamCategoryKey, string> = {
  police: '#c2261d',
  bank: '#e0702b',
  job: '#3b82f6',
  invest: '#8b5cf6',
  ship: '#d9a21b',
  loan: '#2f8fb3',
  ads: '#7c8a86',
  other: '#5b6d69',
};

export const TREND_SIGNS: Record<ScamCategoryKey, string[]> = {
  police: [
    'Tự xưng công an, viện kiểm sát, tòa án và nói bạn liên quan đến một vụ án.',
    'Yêu cầu giữ bí mật và chuyển tiền vào “tài khoản an toàn”.',
    'Gửi lệnh bắt hoặc giấy tờ giả qua Zalo, email.',
  ],
  bank: [
    'Tin nhắn báo khóa tài khoản kèm đường link lạ.',
    'Xin mã OTP, mật khẩu hoặc yêu cầu cài ứng dụng.',
    'Số gọi đến mạo danh tổng đài ngân hàng.',
  ],
  ship: [
    'Báo có gói hàng bạn không đặt và yêu cầu đóng phí.',
    'Gửi link theo dõi đơn hàng giả.',
    'Đòi thanh toán trước khi giao hàng.',
  ],
  job: [
    'Mời làm nhiệm vụ like, chốt đơn và hứa hoa hồng cao.',
    'Ban đầu trả tiền nhỏ thật để tạo lòng tin.',
    'Sau đó bắt nạp tiền lớn mới cho rút.',
  ],
  invest: [
    'Cam kết lãi cao, không rủi ro.',
    'Mời vào nhóm kín có “chuyên gia” dẫn dắt.',
    'Yêu cầu nạp tiền qua sàn không rõ nguồn gốc.',
  ],
  loan: [
    'Cho vay online lãi cao, thu phí trước khi giải ngân.',
    'Đòi nợ bằng cách dọa người thân, danh bạ.',
    'Yêu cầu cài ứng dụng vay không rõ nguồn gốc.',
  ],
  ads: [
    'Tin nhắn quảng cáo, mời gọi dồn dập.',
    'Chèn link rút gọn, mời vào nhóm chat.',
    'Gọi nhiều lần từ số lạ không có nội dung rõ ràng.',
  ],
  other: [
    'Số lạ yêu cầu chuyển tiền hoặc cung cấp thông tin.',
    'Hối thúc, dọa dẫm hoặc hứa quà lớn.',
    'Hãy kiểm chứng qua kênh chính thức trước khi làm theo.',
  ],
};

export interface QuickLegalSummary {
  id: string;
  title: string;
  subtitle: string;
  points: string[];
}

export const QUICK_LEGAL_SUMMARIES: Record<'terms' | 'privacy', QuickLegalSummary> = {
  terms: {
    id: 'terms',
    title: 'Điều khoản sử dụng',
    subtitle: 'Quyền và nghĩa vụ khi dùng CheckSố',
    points: [
      'Kết quả chỉ mang tính tham khảo, không phải kết luận của cơ quan nhà nước.',
      'Báo cáo phải trung thực. Bịa đặt, bôi nhọ có thể bị xử lý theo pháp luật.',
      'Không đăng CCCD, mã OTP, số tài khoản hay ảnh của người khác.',
      'CheckSố có thể ẩn hoặc gỡ nội dung vi phạm.',
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Chính sách bảo mật',
    subtitle: 'Dữ liệu nào được xử lý và quyền của bạn',
    points: [
      'Khi đăng nhập chỉ nhận tên, email và ảnh đại diện, không đọc tin nhắn hay danh bạ.',
      'Không bán dữ liệu cá nhân của bạn.',
      'Bạn có quyền xem, sửa, xóa dữ liệu và rút lại sự đồng ý.',
      'Cài đặt thiết bị và danh sách cục bộ có thể xóa bất cứ lúc nào.',
    ],
  },
};
