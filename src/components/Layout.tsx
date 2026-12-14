import type { ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Flame,
  Home,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Zap,
} from 'lucide-react';
import type { AppView } from '../types/exam';

interface LayoutProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  daysUntilExam: number;
  weakCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: ReactNode;
}

interface NavDefinition {
  id: AppView;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavDefinition[] = [
  { id: 'home', label: 'ホーム', mobileLabel: 'ホーム', icon: Home },
  { id: 'drill', label: 'スキマ1問1答', mobileLabel: '1問1答', icon: Zap },
  { id: 'mock', label: '本番模擬試験', mobileLabel: '模試', icon: ClipboardCheck },
  { id: 'weakness', label: '弱点リベンジ', mobileLabel: '弱点', icon: RotateCcw },
  { id: 'analytics', label: '成績・分析', mobileLabel: '分析', icon: BarChart3 },
  { id: 'guide', label: '要点暗記資料', mobileLabel: '暗記', icon: BookOpen },
  { id: 'settings', label: '設定・管理', mobileLabel: '設定', icon: Settings },
];

/**
 * PCは左サイドバー＋広々コンテンツ、スマホは上部ヘッダー＋下部タブバーのレスポンシブ骨格
 */
export function Layout({
  currentView,
  onNavigate,
  daysUntilExam,
  weakCount,
  theme,
  onToggleTheme,
  children,
}: LayoutProps) {
  const daysText =
    daysUntilExam > 0
      ? `あと${daysUntilExam}日`
      : daysUntilExam === 0
        ? '本日が本番！'
        : `試験日から${Math.abs(daysUntilExam)}日経過`;

  // スマホ下部タブは片手操作しやすい6タブ（設定はヘッダー右上ボタンから即アクセス）
  const mobileBottomItems = NAV_ITEMS.filter((item) => item.id !== 'settings');

  return (
    <div className="app-shell">
      {/* PC用 左サイドバー */}
      <aside className="sidebar" aria-label="メインナビゲーション">
        <div className="brand-box">
          <div className="brand-icon" aria-hidden="true">
            <Flame size={22} />
          </div>
          <div>
            <div className="brand-title">乙4合格ナビ</div>
            <div className="brand-sub">危険物取扱者 試験対策</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'weakness' && weakCount > 0 && (
                  <span className="nav-badge tabular-nums">{weakCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="countdown-pill">
            <span>本番試験まで</span>
            <strong className="tabular-nums">{daysText}</strong>
          </div>
          <button type="button" className="btn btn-sm" onClick={onToggleTheme}>
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'ダークモードへ切替' : 'ライトモードへ切替'}</span>
          </button>
        </div>
      </aside>

      {/* スマホ用 上部ヘッダー */}
      <header className="mobile-header">
        <div className="mobile-header-left">
          <div
            className="brand-icon"
            style={{ width: 32, height: 32, borderRadius: 9, fontSize: 13 }}
          >
            <Flame size={17} />
          </div>
          <strong style={{ fontSize: 15 }}>乙4合格ナビ</strong>
        </div>

        <div className="mobile-header-actions">
          <span className="mobile-days-chip tabular-nums">{daysText}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label="テーマ切替"
            title="ライト／ダーク切替"
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onNavigate('settings')}
            aria-label="設定を開く"
            title="設定・データ管理"
            style={
              currentView === 'settings'
                ? { borderColor: 'var(--accent)', color: 'var(--accent)' }
                : undefined
            }
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {/* メインコンテンツ領域 */}
      <main className="main-area">
        <div className="content-container">{children}</div>
      </main>

      {/* スマホ用 下部タブバー */}
      <nav className="mobile-bottom-nav" aria-label="モバイルナビゲーション">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tab ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
