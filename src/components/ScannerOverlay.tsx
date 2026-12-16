import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Database,
  Loader2,
  Radio,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatPhone } from '../data/phoneIntelligence';
import type { PhoneRecord } from '../types';
import {
  buildCarrierCheckSummary,
  buildLookupCheckSummary,
  type CheckStepTone,
} from '../utils/scannerCheckUtils';
import { CarrierIcon } from './TelecomBadges';

interface ScannerOverlayProps {
  phone: string;
  lookupPromise: Promise<PhoneRecord> | null;
  dangerMin: number;
  warnMin: number;
  onComplete: (record: PhoneRecord) => void;
  onError: (message: string) => void;
  onCancel?: () => void;
}

type StepPhase = 'pending' | 'running' | 'done';

interface CheckRowState {
  phase: StepPhase;
  value: string;
  tone: CheckStepTone;
}

export default function ScannerOverlay({
  phone,
  lookupPromise,
  dangerMin,
  warnMin,
  onComplete,
  onError,
  onCancel,
}: ScannerOverlayProps) {
  const carrierSummary = useMemo(() => buildCarrierCheckSummary(phone), [phone]);

  const [step1, setStep1] = useState<CheckRowState>({
    phase: 'running',
    value: 'Đang nhận diện…',
    tone: 'brand',
  });
  const [step2, setStep2] = useState<CheckRowState>({
    phase: 'pending',
    value: 'Chờ truy xuất',
    tone: 'muted',
  });
  const [step3, setStep3] = useState<CheckRowState>({
    phase: 'pending',
    value: 'Chờ tổng hợp',
    tone: 'muted',
  });

  const [progress, setProgress] = useState(28);
  const [done, setDone] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const fastRef = useRef(false);
  const cancelledRef = useRef(false);

  const speedUp = () => {
    fastRef.current = true;
  };

  useEffect(() => {
    if (!lookupPromise) return;
    cancelledRef.current = false;
    fastRef.current = false;

    const pause = (ms: number) =>
      new Promise<void>((resolve) => {
        if (fastRef.current || ms <= 0) {
          resolve();
          return;
        }
        setTimeout(resolve, ms);
      });

    const run = async () => {
      try {
        // Step 1: instant local telecom prefix & spoofing check
        await pause(120);
        if (cancelledRef.current) return;

        setStep1({
          phase: 'done',
          value: carrierSummary.detailLabel,
          tone: carrierSummary.tone,
        });
        setStep2({
          phase: 'running',
          value: 'Đang kiểm tra…',
          tone: 'brand',
        });
        setProgress(62);

        // Wait for real network/cache lookup in parallel with crisp minimal transition
        const [record] = await Promise.all([lookupPromise, pause(200)]);
        if (cancelledRef.current) return;

        const lookupSummary = buildLookupCheckSummary(phone, record, dangerMin, warnMin);

        setStep2({
          phase: 'done',
          value: lookupSummary.communityText,
          tone: lookupSummary.communityTone,
        });
        setStep3({
          phase: 'running',
          value: 'Đang đánh giá…',
          tone: 'brand',
        });
        setProgress(86);

        await pause(130);
        if (cancelledRef.current) return;

        setStep3({
          phase: 'done',
          value: lookupSummary.riskText,
          tone: lookupSummary.riskTone,
        });
        setProgress(100);
        setDone(true);

        if (!fastRef.current && typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(6);
          } catch {
            // ignore unsupported vibration
          }
        }

        await pause(150);
        if (cancelledRef.current) return;

        setFadingOut(true);
        await new Promise((r) => setTimeout(r, fastRef.current ? 40 : 150));
        if (!cancelledRef.current) onComplete(record);
      } catch (err: unknown) {
        if (!cancelledRef.current) {
          onError(err instanceof Error ? err.message : 'Không thể tra cứu số điện thoại.');
        }
      }
    };

    void run();

    return () => {
      cancelledRef.current = true;
    };
  }, [phone, lookupPromise, dangerMin, warnMin, carrierSummary, onComplete, onError]);

  const rows: Array<{
    key: string;
    label: string;
    icon: typeof Radio;
    state: CheckRowState;
  }> = [
    { key: 'carrier', label: 'Đầu số & nhà mạng', icon: Radio, state: step1 },
    { key: 'community', label: 'Báo cáo cộng đồng', icon: Database, state: step2 },
    { key: 'risk', label: 'Đánh giá rủi ro', icon: ShieldAlert, state: step3 },
  ];

  return (
    <div
      className={`chk-ov${fadingOut ? ' is-out' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label="Đang kiểm tra số"
      onClick={speedUp}
    >
      <section className="chk-card" onClick={(e) => e.stopPropagation()}>
        <header className="chk-top">
          <div className={`chk-badge${done ? ' is-done' : ''}`} aria-hidden="true">
            {!done && <span className="chk-ring" />}
            {done ? <Check className="chk-done-ic" /> : <ShieldCheck />}
          </div>

          <div className="chk-id">
            <span className="chk-kicker">
              {done ? 'Hoàn tất kiểm tra' : 'Đang tra cứu số'}
            </span>
            <div className="chk-num font-num">{formatPhone(phone)}</div>
            <div className="chk-sub">
              <CarrierIcon phone={phone} />
              <span>{carrierSummary.detailLabel}</span>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              className="chk-close"
              onClick={() => {
                cancelledRef.current = true;
                onCancel();
              }}
              aria-label="Đóng kiểm tra"
              title="Hủy tra cứu"
            >
              <X />
            </button>
          )}
        </header>

        <div
          className="chk-bar"
          role="progressbar"
          aria-label="Tiến độ tra cứu số"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <ul className="chk-list">
          {rows.map(({ key, label, icon: RowIcon, state }) => (
            <li key={key} className={`chk-row is-${state.phase}`}>
              <span className="chk-row-ic" aria-hidden="true">
                {state.phase === 'done' ? (
                  <Check />
                ) : state.phase === 'running' ? (
                  <Loader2 className="chk-spin" />
                ) : (
                  <RowIcon />
                )}
              </span>
              <span className="chk-row-label">{label}</span>
              <span className={`chk-row-val tone-${state.tone}`}>{state.value}</span>
            </li>
          ))}
        </ul>

        <footer className="chk-foot">
          <span className="chk-status">
            {done ? 'Đang mở kết quả chi tiết…' : 'Đang đối chiếu dữ liệu thời gian thực'}
          </span>
          <button type="button" className="chk-skip" onClick={speedUp}>
            <span>Xem ngay</span>
            <ChevronRight />
          </button>
        </footer>
      </section>
    </div>
  );
}
