import { useCallback, useEffect, useState } from 'react';
import { AchievementsView } from './components/AchievementsView';
import { AnalyticsView } from './components/AnalyticsView';
import { Header, type NavSection } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { TypingView } from './components/TypingView';
import {
  addTestRecord,
  deleteTestRecord,
  loadHistory,
  loadSettings,
  loadWeeklyGoals,
  saveHistory,
  saveSettings,
  saveWeeklyGoals,
} from './storage/persistence';
import type { TestRecord, UserSettings, WeeklyGoals } from './types/typing';

function useResolvedTheme(pref: UserSettings['theme']): 'light' | 'dark' {
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (pref === 'system') {
    return systemDark ? 'dark' : 'light';
  }
  return pref;
}

export function App() {
  const [section, setSection] = useState<NavSection>('test');
  const [history, setHistory] = useState<TestRecord[]>(() => loadHistory());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklyGoals>(() => loadWeeklyGoals());

  const resolvedTheme = useResolvedTheme(settings.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      settings.reducedMotion ? 'true' : 'false',
    );
  }, [settings.reducedMotion]);

  const handleCompleteTest = useCallback(
    (record: TestRecord): TestRecord => {
      const res = addTestRecord(history, record);
      setHistory(res.records);
      return res.savedRecord;
    },
    [history],
  );

  const handleDeleteRecord = useCallback((id: string) => {
    setHistory((prev) => deleteTestRecord(prev, id));
  }, []);

  const handleUpdateSettings = useCallback((next: UserSettings) => {
    setSettings(saveSettings(next));
  }, []);

  const handleUpdateGoals = useCallback((next: WeeklyGoals) => {
    setWeeklyGoals(saveWeeklyGoals(next));
  }, []);

  const handleImportBackup = useCallback(
    (payload: {
      history: TestRecord[];
      settings?: UserSettings;
      weeklyGoals?: WeeklyGoals;
    }) => {
      setHistory(saveHistory(payload.history));
      if (payload.settings) {
        setSettings(saveSettings(payload.settings));
      }
      if (payload.weeklyGoals) {
        setWeeklyGoals(saveWeeklyGoals(payload.weeklyGoals));
      }
    },
    [],
  );

  const handleToggleTheme = useCallback(() => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    handleUpdateSettings({ ...settings, theme: nextTheme });
  }, [resolvedTheme, settings, handleUpdateSettings]);

  return (
    <div className="app-shell">
      <Header
        activeSection={section}
        onNavigate={setSection}
        resolvedTheme={resolvedTheme}
        themePref={settings.theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="app-main">
        {section === 'test' && (
          <TypingView
            settings={settings}
            history={history}
            onCompleteTest={handleCompleteTest}
            onNavigateHistory={() => setSection('history')}
          />
        )}

        {section === 'analytics' && (
          <AnalyticsView
            history={history}
            onStartTest={() => setSection('test')}
          />
        )}

        {section === 'history' && (
          <HistoryView
            history={history}
            settings={settings}
            weeklyGoals={weeklyGoals}
            onDeleteRecord={handleDeleteRecord}
            onImportBackup={handleImportBackup}
            onStartTest={() => setSection('test')}
          />
        )}

        {section === 'achievements' && (
          <AchievementsView
            history={history}
            weeklyGoals={weeklyGoals}
            onUpdateGoals={handleUpdateGoals}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>ViệtKý · Đánh giá tốc độ gõ tiếng Việt chuẩn Unicode NFC</span>
          <span>Dữ liệu lưu cục bộ trên trình duyệt · Không thu thập dữ liệu</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
