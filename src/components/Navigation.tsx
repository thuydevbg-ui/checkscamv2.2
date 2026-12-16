import React from 'react';
import {
  Bell,
  ChevronLeft,
  Clock,
  Flame,
  Megaphone,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserRound,
} from 'lucide-react';
import type { ViewName } from '../types';

export const SUB_VIEW_TITLES: Partial<Record<ViewName, string>> = {
  result: 'Chi tiết số',
  report: 'Báo cáo lừa đảo',
  reportDone: 'Đã gửi báo cáo',
  unlist: 'Yêu cầu gỡ số',
  unlistDone: 'Hồ sơ gỡ số',
  tips: 'Mẹo an toàn',
  law: 'Pháp luật về lừa đảo',
  lawDetail: 'Chi tiết điều luật',
  terms: 'Điều khoản sử dụng',
  privacy: 'Chính sách bảo mật',
  tools: 'Công cụ kiểm tra',
};

interface TopBarProps {
  currentView: ViewName;
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate: (view: ViewName) => void;
  onBack: () => void;
  isAdmin: boolean;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  scrolled: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  darkMode,
  onToggleDark,
  onNavigate,
  onBack,
  isAdmin,
  unreadNotificationsCount,
  onOpenNotifications,
  scrolled,
}) => {
  const subTitle = SUB_VIEW_TITLES[currentView];
  const isSubView = Boolean(subTitle);

  const activeNavTab: string =
    currentView === 'result' || currentView === 'tools'
      ? 'home'
      : currentView === 'reportDone'
      ? 'report'
      : ['law', 'lawDetail', 'tips', 'terms', 'privacy', 'unlist', 'unlistDone'].includes(currentView)
      ? 'me'
      : currentView;

  return (
    <header className={`top ${scrolled ? 'scrolled' : ''} ${isSubView ? 'is-sub' : ''}`}>
      <div className="wrap top-inner">
        {isSubView && (
          <div className="top-sub-left">
            <button
              type="button"
              className="top-back"
              onClick={onBack}
              aria-label="Quay lại"
            >
              <ChevronLeft />
              <span>Quay lại</span>
            </button>
            <h1 className="top-sub-title">{subTitle}</h1>
          </div>
        )}

        <div className="top-brand">
          <button
            type="button"
            className="logo"
            onClick={() => onNavigate('home')}
            aria-label="Về trang chủ CheckSố"
          >
            <ShieldCheck />
          </button>
          <button
            type="button"
            className="top-brand-txt"
            onClick={() => onNavigate('home')}
          >
            <span className="brand-name">CheckSố</span>
            <small>Tra cứu số lừa đảo</small>
          </button>
        </div>

        <nav className="desk-nav" aria-label="Điều hướng chính trên máy tính">
          <button
            type="button"
            className="desk-nav-link"
            aria-current={activeNavTab === 'home' ? 'page' : undefined}
            onClick={() => onNavigate('home')}
          >
            Tra cứu
          </button>
          <button
            type="button"
            className="desk-nav-link"
            aria-current={activeNavTab === 'feed' ? 'page' : undefined}
            onClick={() => onNavigate('feed')}
          >
            Cảnh báo
          </button>
          <button
            type="button"
            className="desk-nav-link is-report"
            aria-current={activeNavTab === 'report' ? 'page' : undefined}
            onClick={() => onNavigate('report')}
          >
            Báo cáo
          </button>
          <button
            type="button"
            className="desk-nav-link"
            aria-current={activeNavTab === 'history' ? 'page' : undefined}
            onClick={() => onNavigate('history')}
          >
            Lịch sử
          </button>
          <button
            type="button"
            className="desk-nav-link"
            aria-current={activeNavTab === 'me' ? 'page' : undefined}
            onClick={() => onNavigate('me')}
          >
            Tài khoản
          </button>
        </nav>

        <span className="sp" />

        <div className="top-actions">
          {isAdmin && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onNavigate('admin')}
              aria-label="Mở bảng quản trị"
              title="Bảng quản trị Admin"
            >
              <SlidersHorizontal />
            </button>
          )}

          <button
            type="button"
            className="icon-btn theme-btn"
            role="switch"
            aria-checked={darkMode}
            aria-label={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            title={darkMode ? 'Chế độ tối' : 'Chế độ sáng'}
            onClick={onToggleDark}
          >
            <span className="theme-ic" key={darkMode ? 'sun' : 'moon'}>
              {darkMode ? <Sun /> : <Moon />}
            </span>
          </button>

          <button
            type="button"
            className="icon-btn"
            id="bellBtn"
            onClick={onOpenNotifications}
            aria-label="Thông báo"
            title="Thông báo"
          >
            <Bell />
            {unreadNotificationsCount > 0 && <span className="dot" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
};

export const PcSubBar: React.FC<{
  currentView: ViewName;
  onBack: () => void;
}> = ({ currentView, onBack }) => {
  const title = SUB_VIEW_TITLES[currentView];
  if (!title) return null;

  return (
    <div className="pc-subbar">
      <button type="button" className="pc-back" onClick={onBack}>
        <ChevronLeft />
        <span>Quay lại</span>
      </button>
      <span className="pc-sep" aria-hidden="true">/</span>
      <span className="pc-sub-title">{title}</span>
    </div>
  );
};

export const PcFooter: React.FC<{
  onNavigate: (view: ViewName) => void;
}> = ({ onNavigate }) => (
  <footer className="pc-footer">
    <div className="wrap pc-footer-in">
      <div className="pc-footer-brand">
        <ShieldCheck />
        <span>CheckSố · Cộng đồng tra cứu &amp; phòng chống lừa đảo</span>
      </div>
      <div className="pc-footer-links">
        <button type="button" onClick={() => onNavigate('tips')}>
          22 mẹo an toàn
        </button>
        <button type="button" onClick={() => onNavigate('law')}>
          Pháp luật
        </button>
        <button type="button" onClick={() => onNavigate('terms')}>
          Điều khoản
        </button>
        <button type="button" onClick={() => onNavigate('privacy')}>
          Bảo mật
        </button>
      </div>
    </div>
  </footer>
);

export const MobileTabBar: React.FC<{
  currentView: ViewName;
  onNavigate: (view: ViewName) => void;
}> = ({ currentView, onNavigate }) => {
  const showTabBar =
    currentView === 'home' ||
    currentView === 'feed' ||
    currentView === 'history' ||
    currentView === 'me';

  if (!showTabBar) return null;

  return (
    <nav className="tabbar" aria-label="Điều hướng chính">
      <div className="in">
        <button
          type="button"
          className="tab"
          aria-current={currentView === 'home' ? 'page' : undefined}
          onClick={() => onNavigate('home')}
        >
          <Search />
          <span>Tra cứu</span>
        </button>

        <button
          type="button"
          className="tab"
          aria-current={currentView === 'feed' ? 'page' : undefined}
          onClick={() => onNavigate('feed')}
        >
          <Flame />
          <span>Cảnh báo</span>
        </button>

        <div>
          <button
            type="button"
            className="fab"
            aria-label="Báo cáo số lừa đảo"
            onClick={() => onNavigate('report')}
          >
            <Megaphone />
          </button>
        </div>

        <button
          type="button"
          className="tab"
          aria-current={currentView === 'history' ? 'page' : undefined}
          onClick={() => onNavigate('history')}
        >
          <Clock />
          <span>Lịch sử</span>
        </button>

        <button
          type="button"
          className="tab"
          aria-current={currentView === 'me' ? 'page' : undefined}
          onClick={() => onNavigate('me')}
        >
          <UserRound />
          <span>Tài khoản</span>
        </button>
      </div>
    </nav>
  );
};
