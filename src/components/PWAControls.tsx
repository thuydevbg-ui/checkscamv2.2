import { CheckCircle2, ChevronRight, Download, Share, Smartphone, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div role="status" aria-live="polite" className="offline-bar">
      <WifiOff style={{ width: 15, height: 15, flex: 'none' }} />
      <span>Đang ngoại tuyến — Dữ liệu tra cứu được dùng từ bộ nhớ đệm.</span>
    </div>
  );
}

interface PWAInstallButtonProps {
  onToast?: (msg: string) => void;
}

export function PWAInstallButton({ onToast }: PWAInstallButtonProps) {
  const { canNativeInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <section className="card" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--safe)', fontWeight: 700, fontSize: 'calc(13px*var(--fs,1))' }}>
          <CheckCircle2 style={{ width: 18, height: 18, flex: 'none' }} />
          <span>Ứng dụng đã được cài đặt trên thiết bị</span>
        </div>
      </section>
    );
  }

  const handleClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onToast?.('Đang cài đặt CheckSố về màn hình chính...');
      }
      return;
    }
    setShowIOSGuide(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className="pwa-card">
        <span className="av">
          <Smartphone style={{ width: 20, height: 20 }} />
        </span>
        <span className="t">
          <b>Cài đặt ứng dụng CheckSố (PWA)</b>
          <span className="muted mini" style={{ display: 'block', marginTop: 2 }}>
            {canNativeInstall
              ? 'Thêm biểu tượng ra màn hình chính, mở nhanh'
              : isIOS
              ? 'Xem hướng dẫn thêm vào màn hình chính Safari'
              : 'Xem hướng dẫn cài đặt về màn hình chính'}
          </span>
        </span>
        {canNativeInstall ? (
          <Download style={{ width: 18, height: 18, color: 'var(--brand)', flex: 'none' }} />
        ) : (
          <ChevronRight style={{ width: 18, height: 18, color: 'var(--brand)', flex: 'none' }} />
        )}
      </button>

      {showIOSGuide && (
        <div
          className="sheet-bg"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Cài CheckSố lên màn hình chính"
        >
          <div className="sheet au-sheet" style={{ textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <img
                src="/assets/aistudio/icon-192_25d2c925.png"
                alt="CheckSố"
                style={{ width: 42, height: 42, borderRadius: 12, flex: 'none' }}
              />
              <div>
                <b style={{ display: 'block', fontSize: 'calc(15.5px*var(--fs,1))' }}>
                  Cài CheckSố lên màn hình chính
                </b>
                <span className="muted mini">Mở nhanh như ứng dụng gốc, hỗ trợ ngoại tuyến</span>
              </div>
            </div>

            {isIOS ? (
              <ol className="lw-steps" style={{ marginBottom: 16 }}>
                <li>
                  <i>1</i>
                  <div>
                    <b>Nhấn nút Chia sẻ (Share)</b>
                    <p>
                      Chọn biểu tượng <Share style={{ display: 'inline', width: 13, height: 13, verticalAlign: 'middle' }} /> ở thanh công cụ trình duyệt Safari.
                    </p>
                  </div>
                </li>
                <li>
                  <i>2</i>
                  <div>
                    <b>Thêm vào MH chính</b>
                    <p>Cuộn xuống và chọn “Thêm vào MH chính” (Add to Home Screen).</p>
                  </div>
                </li>
                <li>
                  <i>3</i>
                  <div>
                    <b>Hoàn tất</b>
                    <p>Nhấn “Thêm” (Add) ở góc phải để lưu biểu tượng CheckSố.</p>
                  </div>
                </li>
              </ol>
            ) : (
              <div className="lw-note" style={{ marginBottom: 16 }}>
                <Smartphone />
                <span>
                  Mở trình đơn trình duyệt (biểu tượng <b>⋮</b> hoặc biểu tượng cài đặt trên thanh địa chỉ) và chọn{' '}
                  <b>Cài đặt ứng dụng / Thêm vào màn hình chính</b>.
                </span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-p"
              style={{ width: '100%' }}
              onClick={() => setShowIOSGuide(false)}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
}
