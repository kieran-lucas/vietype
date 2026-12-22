import { useMemo, useState } from 'react';
import {
  evaluateAchievements,
  evaluateWeeklyGoalProgress,
} from '../analytics/achievements';
import { formatDateTimeVi, formatNumberVi } from '../analytics/analytics';
import type { TestRecord, WeeklyGoals } from '../types/typing';

interface AchievementsViewProps {
  history: TestRecord[];
  weeklyGoals: WeeklyGoals;
  onUpdateGoals: (goals: WeeklyGoals) => void;
}

export function AchievementsView({
  history,
  weeklyGoals,
  onUpdateGoals,
}: AchievementsViewProps) {
  const [editingGoals, setEditingGoals] = useState(false);
  const [draft, setDraft] = useState<WeeklyGoals>(weeklyGoals);

  const achievements = useMemo(() => evaluateAchievements(history), [history]);
  const goalProgress = useMemo(
    () => evaluateWeeklyGoalProgress(history, weeklyGoals),
    [history, weeklyGoals],
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const pct = (cur: number, target: number) =>
    target > 0 ? Math.min(100, Math.round((cur / target) * 100)) : 0;

  const handleSaveGoals = () => {
    onUpdateGoals(draft);
    setEditingGoals(false);
  };

  return (
    <section aria-label="Thành tích và mục tiêu hàng tuần">
      <div className="section-head">
        <div>
          <div className="eyebrow">Tiến trình cá nhân</div>
          <h1 className="section-title">Thành tích & Mục tiêu tuần</h1>
          <p className="section-subtitle">
            Đã mở khóa {unlockedCount} / {achievements.length} cột mốc từ kết quả kiểm tra thực tế.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setDraft(weeklyGoals);
            setEditingGoals((v) => !v);
          }}
        >
          {editingGoals ? 'Hủy chỉnh sửa' : 'Tùy chỉnh mục tiêu tuần'}
        </button>
      </div>

      {/* Weekly Goals Editor */}
      {editingGoals && (
        <div className="panel panel-pad" style={{ marginBottom: 24 }}>
          <div className="eyebrow" style={{ marginBottom: 14 }}>
            Thiết lập mục tiêu 7 ngày gần nhất
          </div>
          <div className="grid-4" style={{ marginBottom: 16 }}>
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              <span>Số bài kiểm tra</span>
              <input
                type="number"
                className="inline-input"
                style={{ width: '100%' }}
                min={1}
                max={200}
                value={draft.targetTests}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, targetTests: Number(e.target.value) }))
                }
              />
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              <span>Tổng thời gian (phút)</span>
              <input
                type="number"
                className="inline-input"
                style={{ width: '100%' }}
                min={1}
                max={600}
                value={draft.targetMinutes}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, targetMinutes: Number(e.target.value) }))
                }
              />
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              <span>Mục tiêu WPM</span>
              <input
                type="number"
                className="inline-input"
                style={{ width: '100%' }}
                min={10}
                max={200}
                value={draft.targetWpm}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, targetWpm: Number(e.target.value) }))
                }
              />
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13 }}>
              <span>Độ chính xác (%)</span>
              <input
                type="number"
                className="inline-input"
                style={{ width: '100%' }}
                min={50}
                max={100}
                value={draft.targetAccuracy}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, targetAccuracy: Number(e.target.value) }))
                }
              />
            </label>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveGoals}>
            Lưu mục tiêu
          </button>
        </div>
      )}

      {/* Weekly Goals Progress */}
      <div style={{ marginBottom: 32 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>
          Mục tiêu 7 ngày gần nhất
        </div>
        <div className="grid-4">
          <div className="stat-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Bài hoàn thành</div>
            <div className="stat-card-value" style={{ fontSize: 24 }}>
              {goalProgress.testsCompleted} / {goalProgress.targetTests}
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill${
                  goalProgress.testsCompleted >= goalProgress.targetTests ? ' done' : ''
                }`}
                style={{
                  width: `${pct(goalProgress.testsCompleted, goalProgress.targetTests)}%`,
                }}
              />
            </div>
          </div>

          <div className="stat-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Thời gian gõ</div>
            <div className="stat-card-value" style={{ fontSize: 24 }}>
              {formatNumberVi(goalProgress.minutesTyped)} / {goalProgress.targetMinutes}p
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill${
                  goalProgress.minutesTyped >= goalProgress.targetMinutes ? ' done' : ''
                }`}
                style={{
                  width: `${pct(goalProgress.minutesTyped, goalProgress.targetMinutes)}%`,
                }}
              />
            </div>
          </div>

          <div className="stat-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>WPM cao nhất tuần</div>
            <div className="stat-card-value" style={{ fontSize: 24 }}>
              {formatNumberVi(goalProgress.bestWpmThisWeek)} / {goalProgress.targetWpm}
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill${
                  goalProgress.bestWpmThisWeek >= goalProgress.targetWpm ? ' done' : ''
                }`}
                style={{
                  width: `${pct(goalProgress.bestWpmThisWeek, goalProgress.targetWpm)}%`,
                }}
              />
            </div>
          </div>

          <div className="stat-card">
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Chính xác TB tuần</div>
            <div className="stat-card-value" style={{ fontSize: 24 }}>
              {goalProgress.avgAccuracyThisWeek !== null
                ? `${formatNumberVi(goalProgress.avgAccuracyThisWeek)}%`
                : '—'}{' '}
              / {goalProgress.targetAccuracy}%
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill${
                  (goalProgress.avgAccuracyThisWeek ?? 0) >= goalProgress.targetAccuracy
                    ? ' done'
                    : ''
                }`}
                style={{
                  width: `${pct(
                    goalProgress.avgAccuracyThisWeek ?? 0,
                    goalProgress.targetAccuracy,
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="eyebrow" style={{ marginBottom: 10 }}>
        Cột mốc thành tích
      </div>
      <div className="grid-2">
        {achievements.map((a) => (
          <div
            key={a.id}
            className="panel"
            style={{
              padding: '18px 20px',
              borderLeftWidth: 3,
              borderLeftColor: a.unlocked ? 'var(--success)' : 'var(--border)',
              opacity: a.unlocked ? 1 : 0.82,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 12,
              }}
            >
              <strong style={{ fontSize: 15 }}>{a.title}</strong>
              <span
                className="tabular"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: a.unlocked ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {a.unlocked
                  ? 'Đã đạt'
                  : `${formatNumberVi(a.progressCurrent)} / ${a.progressTarget} ${a.unit}`}
              </span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              {a.description}
            </p>
            {a.unlocked && a.unlockedAt ? (
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                Đạt ngày {formatDateTimeVi(a.unlockedAt)}
              </div>
            ) : (
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${pct(a.progressCurrent, a.progressTarget)}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
