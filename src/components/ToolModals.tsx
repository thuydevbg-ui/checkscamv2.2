import React from 'react';
import {
  ActiveToolType,
  BulkCheckerPanel,
  FamilySafetyPanel,
  HotlinesPanel,
  MessageAnalyzerPanel,
  QuizPanel,
} from './ToolsCenterView';

interface ToolModalProps {
  tool: ActiveToolType | null;
  onClose: () => void;
  onCheckPhone: (phone: string) => void;
  onQuizComplete: () => void;
  onFamilyCopied: () => void;
  onToast: (msg: string) => void;
}

const TOOL_TITLES: Record<ActiveToolType, string> = {
  msg: 'Kiểm tra tin nhắn, link',
  bulk: 'Kiểm tra nhiều số',
  quiz: 'Đố vui nhận biết lừa đảo',
  sos: 'Số khẩn cấp',
  fam: 'Bảo vệ người thân',
};

export const ToolModal: React.FC<ToolModalProps> = ({
  tool,
  onClose,
  onCheckPhone,
  onQuizComplete,
  onFamilyCopied,
  onToast,
}) => {
  if (!tool) return null;

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={TOOL_TITLES[tool]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grab" />
        <b style={{ fontSize: 'calc(16px*var(--fs,1))' }}>{TOOL_TITLES[tool]}</b>

        <div className="tool-body">
          {tool === 'msg' && <MessageAnalyzerPanel />}
          {tool === 'bulk' && (
            <BulkCheckerPanel
              onCheckPhone={(phone) => {
                onClose();
                onCheckPhone(phone);
              }}
            />
          )}
          {tool === 'quiz' && <QuizPanel onQuizComplete={onQuizComplete} />}
          {tool === 'sos' && <HotlinesPanel />}
          {tool === 'fam' && (
            <FamilySafetyPanel onCopied={onFamilyCopied} onToast={onToast} />
          )}
        </div>

        <button
          type="button"
          className="btn btn-p"
          style={{ width: '100%', marginTop: 14 }}
          onClick={onClose}
        >
          Đóng
        </button>
      </div>
    </div>
  );
};
