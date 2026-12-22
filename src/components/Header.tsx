import type { ThemePreference } from '../types/typing';

export type NavSection = 'test' | 'analytics' | 'history' | 'achievements' | 'settings';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  resolvedTheme: 'light' | 'dark';
  themePref: ThemePreference;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'test', label: 'Kiểm tra' },
  { id: 'analytics', label: 'Thống kê' },
  { id: 'history', label: 'Lịch sử' },
  { id: 'achievements', label: 'Thành tích' },
  { id: 'settings', label: 'Cài đặt' },
];

export function Header({
  activeSection,
  onNavigate,
  resolvedTheme,
  themePref,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button
          type="button"
          className="brand-mark"
          onClick={() => onNavigate('test')}
          aria-label="ViệtKý — Trang kiểm tra chính"
        >
          <span className="brand-glyph" aria-hidden="true">
            V
          </span>
          <span className="brand-name">
            Việt<span>Ký</span>
          </span>
        </button>

        <nav className="primary-nav" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === 'dark'
                ? 'Chuyển sang giao diện sáng'
                : 'Chuyển sang giao diện tối'
            }
            title={`Chủ đề hiện tại: ${
              themePref === 'system'
                ? 'Theo hệ thống'
                : resolvedTheme === 'dark'
                  ? 'Tối'
                  : 'Sáng'
            }`}
          >
            {resolvedTheme === 'dark' ? 'Sáng' : 'Tối'}
          </button>
        </div>
      </div>
    </header>
  );
}
