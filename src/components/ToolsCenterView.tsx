import React, { useState } from 'react';
import {
  Check,
  CircleAlert,
  Copy,
  GraduationCap,
  Info,
  ListChecks,
  MessageSquareWarning,
  PhoneCall,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Users,
} from 'lucide-react';
import {
  analyzeMessageText,
  formatPhone,
  getCarrierLabel,
  getRiskLevel,
  isValidPhone,
  normalizePhone,
  QUIZ_QUESTIONS,
  RISK_LABELS,
} from '../data/phoneIntelligence';
import { lookupPhone } from '../services/checksoService';
import type { PhoneRecord } from '../types';
import { CategoryBadgeIcon } from './TelecomBadges';

export type ActiveToolType = 'msg' | 'bulk' | 'quiz' | 'sos' | 'fam';

interface ToolPanelsProps {
  onCheckPhone: (phone: string) => void;
  onQuizComplete: () => void;
  onFamilyCopied: () => void;
  onToast: (msg: string) => void;
}

export const MessageAnalyzerPanel: React.FC = () => {
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ score: number; reasons: string[] } | null>(null);

  const handleAnalyze = () => {
    if (!text.trim()) return;
    setResult(analyzeMessageText(text));
  };

  const lv = result ? getRiskLevel(result.score) : 'safe';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p className="muted mini" style={{ margin: '2px 0' }}>
        Dán nội dung tin nhắn hoặc link nghi ngờ. Phân tích ngay trên máy bạn, không gửi đi đâu.
      </p>

      <div className="rp-chips">
        <button
          type="button"
          className="rp-chip sm"
          onClick={() => {
            setText(
              'THONG BAO: Tai khoan ngan hang cua ban tam khoa do nghi van rua tien. Vui long truy cap http://vneid-xacminh.xyz nhap ma OTP trong vong 2 gio.'
            );
            setResult(null);
          }}
        >
          Thử mẫu giả ngân hàng
        </button>
        <button
          type="button"
          className="rp-chip sm"
          onClick={() => {
            setText(
              'Chuc mung ban da trung thuong phan qua dac biet. Lam nhiem vu like video nhan hoa hong 500k/ngay tai bit.ly/nhan-thuong-vip'
            );
            setResult(null);
          }}
        >
          Thử mẫu việc nhẹ lương cao
        </button>
      </div>

      <textarea
        className="inp"
        rows={4}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
        }}
        placeholder="Ví dụ: Tài khoản của bạn sắp bị khóa, bấm link để xác minh…"
      />

      <button
        type="button"
        className="btn btn-p"
        style={{ width: '100%' }}
        disabled={!text.trim()}
        onClick={handleAnalyze}
      >
        <ScanSearch />
        Phân tích
      </button>

      {result && (
        <>
          <div className={`msgres ${lv}`}>
            <div className="mr-s">
              {result.score}
              <small>/100</small>
            </div>
            <div>
              <b>
                {lv === 'danger'
                  ? 'Rất có thể là lừa đảo'
                  : lv === 'warn'
                  ? 'Có dấu hiệu đáng ngờ'
                  : 'Chưa thấy dấu hiệu rõ'}
              </b>
              <small>
                {result.reasons.length
                  ? `Phát hiện ${result.reasons.length} dấu hiệu`
                  : 'Vẫn nên cảnh giác nếu bị yêu cầu tiền hoặc mã OTP'}
              </small>
            </div>
          </div>

          {result.reasons.length > 0 && (
            <ul className="mr-l">
              {result.reasons.map((r) => (
                <li key={r}>
                  <CircleAlert />
                  {r}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
};

export const BulkCheckerPanel: React.FC<{ onCheckPhone: (phone: string) => void }> = ({
  onCheckPhone,
}) => {
  const [rawList, setRawList] = useState('');
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<PhoneRecord[]>([]);
  const [noValidNotice, setNoValidNotice] = useState(false);

  const handleBulkCheck = async () => {
    const tokens = rawList
      .split(/[\s,;]+/)
      .map((s) => normalizePhone(s))
      .filter((p) => p && isValidPhone(p));
    const unique = Array.from(new Set(tokens)).slice(0, 10);
    if (unique.length === 0) {
      setNoValidNotice(true);
      setResults([]);
      return;
    }

    setNoValidNotice(false);
    setChecking(true);
    try {
      const recs = await Promise.all(unique.map((p) => lookupPhone(p)));
      setResults(recs);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p className="muted mini" style={{ margin: '2px 0' }}>
        Dán tối đa 10 số, cách nhau bằng dấu phẩy hoặc xuống dòng.
      </p>
      <textarea
        className="inp"
        rows={4}
        value={rawList}
        onChange={(e) => {
          setRawList(e.target.value);
          setNoValidNotice(false);
        }}
        placeholder="0912345678, 0987654321…"
        style={{ fontFamily: 'var(--f-num)', fontWeight: 700 }}
      />
      <button
        type="button"
        className="btn btn-p"
        style={{ width: '100%' }}
        disabled={checking || !rawList.trim()}
        onClick={handleBulkCheck}
      >
        <ListChecks />
        {checking ? 'Đang kiểm tra…' : 'Kiểm tra tất cả'}
      </button>

      {noValidNotice && (
        <div className="verdict warn" style={{ marginTop: 4 }}>
          <TriangleAlert />
          <span>Chưa có số hợp lệ nào.</span>
        </div>
      )}

      {results.length > 0 && (
        <div style={{ marginTop: 4 }}>
          {results.map((rec) => {
            const lv = getRiskLevel(rec.score);
            return (
              <button
                key={rec.phone}
                type="button"
                className="bk-r"
                onClick={() => onCheckPhone(rec.phone)}
              >
                {lv === 'danger' ? (
                  <ShieldAlert style={{ width: 18, height: 18, color: 'var(--danger)' }} />
                ) : lv === 'warn' ? (
                  <TriangleAlert style={{ width: 18, height: 18, color: 'var(--warn)' }} />
                ) : (
                  <ShieldCheck style={{ width: 18, height: 18, color: 'var(--safe)' }} />
                )}
                <span style={{ fontFamily: 'var(--f-num)' }}>
                  {formatPhone(rec.phone)}
                </span>
                <span className="muted mini" style={{ fontWeight: 500 }}>
                  {getCarrierLabel(rec.phone)}
                </span>
                <span className={`pill ${lv}`}>
                  {RISK_LABELS[lv]} · {rec.score}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const QuizPanel: React.FC<{ onQuizComplete: () => void }> = ({ onQuizComplete }) => {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = QUIZ_QUESTIONS[step];

  const handleChoose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === q.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (step + 1 < QUIZ_QUESTIONS.length) {
      setStep((s) => s + 1);
      setSelected(null);
    } else {
      setFinished(true);
      onQuizComplete();
    }
  };

  const handleRestart = () => {
    setStep(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="qres">
        <b>
          {score}/{QUIZ_QUESTIONS.length}
        </b>
        <span>
          {score === QUIZ_QUESTIONS.length
            ? 'Tuyệt vời! Bạn rất cảnh giác.'
            : score >= 2
            ? 'Khá tốt, hãy đọc thêm các chiêu lừa mới.'
            : 'Hãy ghi nhớ quy tắc 3 KHÔNG nhé.'}
        </span>
        <button type="button" className="btn btn-ghost" onClick={handleRestart}>
          <RotateCcw />
          Làm lại
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="qn">
        Câu {step + 1}/{QUIZ_QUESTIONS.length} · Điểm {score}
      </div>
      <p className="qq">{q.question}</p>

      {q.options.map((opt, idx) => {
        const isPicked = selected === idx;
        const isCorrect = idx === q.correctIndex;
        let cls = 'qopt';
        if (selected !== null) {
          if (isCorrect) cls += ' good';
          else if (isPicked) cls += ' bad';
        }
        return (
          <button
            key={opt}
            type="button"
            disabled={selected !== null}
            onClick={() => handleChoose(idx)}
            className={cls}
          >
            {opt}
          </button>
        );
      })}

      {selected !== null && (
        <div className="qfb">
          <div>
            <b>{selected === q.correctIndex ? 'Chính xác. ' : 'Chưa đúng. '}</b>
            {q.explanation}
          </div>
          <button type="button" className="btn btn-p" onClick={handleNext}>
            {step + 1 < QUIZ_QUESTIONS.length ? 'Câu tiếp' : 'Xem kết quả'}
          </button>
        </div>
      )}
    </div>
  );
};

export const HotlinesPanel: React.FC = () => {
  const hotlines = [
    { num: '113', title: 'Cảnh sát phản ứng nhanh (Công an)', desc: 'Trình báo khẩn cấp, đe dọa' },
    { num: '114', title: 'Cứu hỏa & Cứu nạn cứu hộ', desc: 'Cháy nổ, tai nạn cần ứng cứu' },
    { num: '115', title: 'Cấp cứu y tế khẩn cấp', desc: 'Hỗ trợ y tế khẩn cấp' },
    { num: '111', title: 'Tổng đài bảo vệ trẻ em', desc: 'Tư vấn, tiếp nhận phản ánh 24/7' },
    { num: '5656', title: 'Phản ánh tin nhắn, cuộc gọi rác', desc: 'Bộ Thông tin & Truyền thông' },
  ];

  return (
    <div className="sos">
      {hotlines.map((h) => (
        <a key={h.num} href={`tel:${h.num}`} className="sos-r">
          <span className="sos-i">
            {h.num === '113' ? (
              <CategoryBadgeIcon category="police" fallback={<ShieldAlert />} />
            ) : (
              <PhoneCall />
            )}
          </span>
          <span className="sos-t">
            <b>{h.num}</b>
            <small>{h.title}</small>
          </span>
          <PhoneCall />
        </a>
      ))}
    </div>
  );
};

export const FamilySafetyPanel: React.FC<{
  onCopied: () => void;
  onToast: (msg: string) => void;
}> = ({ onCopied, onToast }) => {
  const [copied, setCopied] = useState(false);

  const script =
    'Ba mẹ ơi, con dặn 3 điều: (1) Không đọc mã OTP cho ai. (2) Không chuyển tiền theo điện thoại, kể cả người xưng là công an hay ngân hàng. (3) Không bấm link, không cài app lạ. Công an không gọi điện yêu cầu chuyển tiền. Có số lạ cứ cúp máy rồi gọi con hoặc 113.';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      onCopied();
      onToast('Đã sao chép lời nhắn.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      onToast('Không sao chép được tự động.');
    }
  };

  return (
    <div>
      <p className="muted mini" style={{ margin: '6px 0 0' }}>
        Gửi lời nhắn này qua Zalo hoặc tin nhắn cho ba mẹ, ông bà.
      </p>
      <div className="fam-t">{script}</div>
      <button
        type="button"
        className="btn btn-p"
        style={{ width: '100%' }}
        onClick={handleCopy}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Đã sao chép lời nhắn' : 'Sao chép lời nhắn'}
      </button>
    </div>
  );
};

export const ToolsCenterView: React.FC<ToolPanelsProps> = ({
  onCheckPhone,
  onQuizComplete,
  onFamilyCopied,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveToolType>('msg');

  const tabs: Array<{ id: ActiveToolType; label: string; icon: React.ReactNode }> = [
    { id: 'msg', label: 'Soi tin nhắn', icon: <MessageSquareWarning /> },
    { id: 'bulk', label: 'Nhiều số', icon: <ListChecks /> },
    { id: 'quiz', label: 'Đố vui', icon: <GraduationCap /> },
    { id: 'sos', label: 'Khẩn cấp', icon: <PhoneCall /> },
    { id: 'fam', label: 'Người thân', icon: <Users /> },
  ];

  return (
    <>
      <div className="sec-h">
        <h2 className="lt">Công cụ bảo vệ</h2>
      </div>

      <div className="lw-chips" role="tablist" aria-label="Chọn công cụ">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="lw-chip"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <section className="card">
        <div className="tool-body" style={{ marginTop: 0 }}>
          {activeTab === 'msg' && <MessageAnalyzerPanel />}
          {activeTab === 'bulk' && <BulkCheckerPanel onCheckPhone={onCheckPhone} />}
          {activeTab === 'quiz' && <QuizPanel onQuizComplete={onQuizComplete} />}
          {activeTab === 'sos' && <HotlinesPanel />}
          {activeTab === 'fam' && (
            <FamilySafetyPanel onCopied={onFamilyCopied} onToast={onToast} />
          )}
        </div>
      </section>

      <div className="lw-note">
        <Info />
        <span>
          Mọi công cụ phân tích tin nhắn và nhận diện đầu số chạy trực tiếp trên thiết bị của bạn, không gửi nội dung tin nhắn riêng tư lên máy chủ.
        </span>
      </div>
    </>
  );
};
