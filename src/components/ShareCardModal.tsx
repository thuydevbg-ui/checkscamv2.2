import { useEffect, useState } from 'react';
import { Download, Loader2, Share2, X } from 'lucide-react';
import {
  formatPhone,
  getRiskLevel,
  RISK_LABELS,
  SCAM_CATEGORIES,
} from '../data/phoneIntelligence';
import { CAT_IMG } from '../data/brandAssets';
import type { PhoneRecord, ScamCategoryKey } from '../types';

interface ShareCardModalProps {
  record: PhoneRecord | null;
  dangerMin: number;
  warnMin: number;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export default function ShareCardModal({
  record,
  dangerMin,
  warnMin,
  onClose,
  onToast,
}: ShareCardModalProps) {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!record) {
      setImageUrl('');
      return;
    }
    let cancelled = false;
    setGenerating(true);

    const buildCard = async () => {
      const lv = getRiskLevel(record.score, dangerMin, warnMin);
      const topCatEntry = Object.entries(record.cat || {}).sort(
        (a, b) => (b[1] || 0) - (a[1] || 0)
      )[0];
      const topCatKey = topCatEntry?.[0] as ScamCategoryKey | undefined;
      const topCatLabel = topCatKey ? SCAM_CATEGORIES[topCatKey]?.label : '';

      const palette = {
        danger: ['#6f120d', '#c2261d'] as const,
        warn: ['#7a4004', '#d97a1c'] as const,
        safe: ['#064f44', '#12907c'] as const,
      }[lv];

      try {
        await Promise.all([
          document.fonts.load('800 60px "Be Vietnam Pro"'),
          document.fonts.load('600 30px "Be Vietnam Pro"'),
        ]);
      } catch {
        // Fallback to system fonts if custom font load is skipped
      }

      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, palette[0]);
      grad.addColorStop(1, palette[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      [
        [W - 90, 150, 320],
        [90, H - 120, 250],
      ].forEach(([cx, cy, r]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      const F = '"Be Vietnam Pro", system-ui, -apple-system, sans-serif';
      const drawCentered = (txt: string, y: number, font: string, color: string) => {
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(txt, W / 2, y);
      };

      drawCentered('CheckSố · Cảnh báo số điện thoại', 120, `700 38px ${F}`, 'rgba(255,255,255,0.92)');

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(80, 230, W - 160, 880, 56);
      } else {
        ctx.rect(80, 230, W - 160, 880);
      }
      ctx.fill();

      ctx.beginPath();
      ctx.arc(W / 2, 230, 118, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(W / 2, 230, 92, 0, Math.PI * 2);
      ctx.fillStyle = lv === 'danger' ? '#fbe6e4' : lv === 'warn' ? '#fdeed9' : '#dff3e5';
      ctx.fill();

      const catBadgeSrc = topCatKey ? CAT_IMG[topCatKey] : undefined;
      let drewCatBadge = false;
      if (catBadgeSrc) {
        try {
          const badgeImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = catBadgeSrc;
          });
          ctx.drawImage(badgeImg, W / 2 - 80, 150, 160, 160);
          drewCatBadge = true;
        } catch {
          drewCatBadge = false;
        }
      }
      if (!drewCatBadge) {
        ctx.fillStyle = palette[1];
        ctx.font = `800 104px ${F}`;
        ctx.textAlign = 'center';
        ctx.fillText(lv === 'safe' ? '✓' : '!', W / 2, 266);
      }

      drawCentered(formatPhone(record.phone), 475, `800 84px ${F}`, '#12201d');

      ctx.fillStyle = lv === 'danger' ? '#fbe6e4' : lv === 'warn' ? '#fdeed9' : '#dff3e5';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(W / 2 - 210, 528, 420, 88, 44);
      } else {
        ctx.rect(W / 2 - 210, 528, 420, 88);
      }
      ctx.fill();
      drawCentered(RISK_LABELS[lv].toUpperCase(), 588, `800 42px ${F}`, palette[1]);

      drawCentered(String(record.score), 795, `800 216px ${F}`, palette[1]);
      drawCentered('điểm rủi ro / 100', 860, `600 34px ${F}`, '#5d6d69');

      const summaryLine =
        record.reports > 0
          ? `${record.reports.toLocaleString('vi-VN')} lượt báo cáo${topCatLabel ? ' · ' + topCatLabel : ''}`
          : 'Chưa có báo cáo lừa đảo';
      drawCentered(summaryLine, 960, `700 36px ${F}`, '#12201d');

      const tipLine =
        lv === 'safe'
          ? 'Luôn kiểm chứng qua kênh chính thức trước khi giao dịch'
          : 'Không đọc OTP · Không chuyển tiền · Cúp máy và gọi 113';
      drawCentered(tipLine, 1040, `600 30px ${F}`, '#5d6d69');

      drawCentered('Kiểm tra số lạ trước khi nghe máy', 1230, `700 40px ${F}`, '#ffffff');
      drawCentered('Tra cứu số lừa đảo cùng cộng đồng CheckSố', 1285, `400 30px ${F}`, 'rgba(255,255,255,0.85)');

      const dataUrl = canvas.toDataURL('image/png');
      if (!cancelled) {
        setImageUrl(dataUrl);
        setGenerating(false);
      }
    };

    void buildCard();
    return () => {
      cancelled = true;
    };
  }, [record, dangerMin, warnMin]);

  if (!record) return null;

  const lv = getRiskLevel(record.score, dangerMin, warnMin);

  const handleNativeShare = async () => {
    if (!imageUrl) return;
    const text = `Cảnh báo số ${formatPhone(record.phone)}: ${RISK_LABELS[lv]} (${record.score}/100 điểm). Kiểm tra trước khi nghe máy.`;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], `checkso-${record.phone}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      onToast('Nhấn "Tải ảnh" để lưu thẻ cảnh báo về máy.');
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Thẻ cảnh báo"
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            Thẻ cảnh báo chia sẻ
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800">
          {generating || !imageUrl ? (
            <div className="flex h-72 flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
              Đang tạo ảnh thẻ cảnh báo…
            </div>
          ) : (
            <img
              src={imageUrl}
              alt={`Thẻ cảnh báo ${formatPhone(record.phone)}`}
              className="block max-h-[58vh] w-full object-contain"
            />
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!imageUrl}
            onClick={handleNativeShare}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            Chia sẻ
          </button>
          <a
            href={imageUrl || '#'}
            download={`checkso-${record.phone}.png`}
            onClick={(e) => {
              if (!imageUrl) e.preventDefault();
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Download className="h-4 w-4" />
            Tải ảnh
          </a>
        </div>
      </div>
    </div>
  );
}
