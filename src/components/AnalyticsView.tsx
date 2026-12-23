import { useMemo, useState } from 'react';
import {
  computeAnalytics,
  filterHistory,
  formatDurationCompact,
  formatNumberVi,
  type AnalyticsFilters,
  type TimePeriodFilter,
} from '../analytics/analytics';
import { DIFFICULTY_LABELS } from '../content/words';
import type { Difficulty, TestMode, TestRecord } from '../types/typing';
import { PerformanceLineChart, SimpleBarChart } from './Charts';

const MODE_LABELS: Record<TestMode, string> = {
  time: 'Thời gian',
  words: 'Số từ',
  paragraph: 'Đoạn văn',
  custom: 'Tự nhập',
};

interface AnalyticsViewProps {
  history: TestRecord[];
  onStartTest: () => void;
  onPracticeWords: (words: string[]) => void;
}

export function AnalyticsView({ history, onStartTest, onPracticeWords }: AnalyticsViewProps) {
  const [filters, setFilters] = useState<AnalyticsFilters>({
    period: 'all',
    mode: 'all',
    difficulty: 'all',
    duration: 'all',
  });

  const filtered = useMemo(() => filterHistory(history, filters), [history, filters]);
  const summary = useMemo(() => computeAnalytics(filtered), [filtered]);

  return (
    <section aria-label="Thống kê hiệu suất">
      <div className="section-head">
        <div>
          <div className="eyebrow">Phân tích hiệu suất</div>
          <h1 className="section-title">Thống kê cá nhân</h1>
          <p className="section-subtitle">
            Tổng hợp dữ liệu thực tế từ các bài kiểm tra đã hoàn thành trên thiết bị này.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="control-bar" role="region" aria-label="Bộ lọc thống kê">
        <div className="control-group">
          <span className="eyebrow" style={{ marginRight: 8 }}>
            Khoảng thời gian
          </span>
          {(
            [
              ['all', 'Tất cả'],
              ['7d', '7 ngày'],
              ['30d', '30 ngày'],
              ['90d', '90 ngày'],
            ] as Array<[TimePeriodFilter, string]>
          ).map(([p, label]) => (
            <button
              key={p}
              type="button"
              className="seg-btn"
              aria-pressed={filters.period === p}
              onClick={() => setFilters((f) => ({ ...f, period: p }))}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="control-group" style={{ gap: 8 }}>
          <select
            className="select-input"
            aria-label="Lọc theo chế độ"
            value={filters.mode}
            onChange={(e) => {
              const mode = e.target.value as TestMode | 'all';
              setFilters((f) => ({
                ...f,
                mode,
                duration: mode === 'time' || mode === 'all' ? f.duration : 'all',
              }));
            }}
          >
            <option value="all">Mọi chế độ</option>
            <option value="time">Thời gian</option>
            <option value="words">Số từ</option>
            <option value="paragraph">Đoạn văn</option>
            <option value="custom">Tự nhập</option>
          </select>

          <select
            className="select-input"
            aria-label="Lọc theo độ khó"
            value={filters.difficulty}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                difficulty: e.target.value as Difficulty | 'all',
              }))
            }
          >
            <option value="all">Mọi độ khó</option>
            <option value="de">Dễ</option>
            <option value="vua">Vừa</option>
            <option value="kho">Khó</option>
          </select>

          {(filters.mode === 'all' || filters.mode === 'time') && (
            <select
              className="select-input"
              aria-label="Lọc theo thời lượng"
              value={String(filters.duration)}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  duration: e.target.value === 'all' ? 'all' : Number(e.target.value),
                }))
              }
            >
              <option value="all">Mọi thời lượng</option>
              <option value="15">15 giây</option>
              <option value="30">30 giây</option>
              <option value="60">60 giây</option>
              <option value="120">120 giây</option>
            </select>
          )}
        </div>
      </div>

      {summary.totalTests === 0 ? (
        <div className="empty-state">
          <h3>Chưa có dữ liệu thống kê phù hợp</h3>
          <p>
            {history.length === 0
              ? 'Hoàn thành bài kiểm tra đầu tiên để bắt đầu theo dõi tốc độ, độ chính xác và xu hướng tiến bộ của bạn.'
              : 'Không có bài kiểm tra nào khớp với bộ lọc hiện tại. Hãy thử mở rộng khoảng thời gian hoặc đặt lại bộ lọc.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={onStartTest}>
            Bắt đầu kiểm tra
          </button>
        </div>
      ) : (
        <>
          {/* KPI Summary Grid */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="eyebrow">Kỷ lục cao nhất</div>
              <div className="stat-card-value" style={{ color: 'var(--accent)' }}>
                {summary.bestWpm !== null ? `${formatNumberVi(summary.bestWpm)}` : '—'}
              </div>
              <div className="live-metric-sub">WPM trong phạm vi lọc</div>
            </div>

            <div className="stat-card">
              <div className="eyebrow">WPM trung bình</div>
              <div className="stat-card-value">
                {summary.averageWpm !== null ? formatNumberVi(summary.averageWpm) : '—'}
              </div>
              <div className="live-metric-sub">
                Ổn định TB:{' '}
                {summary.averageConsistency !== null
                  ? `${formatNumberVi(summary.averageConsistency)}%`
                  : '—'}
              </div>
            </div>

            <div className="stat-card">
              <div className="eyebrow">Độ chính xác TB</div>
              <div className="stat-card-value">
                {summary.averageAccuracy !== null
                  ? `${formatNumberVi(summary.averageAccuracy)}%`
                  : '—'}
              </div>
              <div className="live-metric-sub">Trên {summary.totalTests} bài hoàn thành</div>
            </div>

            <div className="stat-card">
              <div className="eyebrow">Tổng thời gian gõ</div>
              <div className="stat-card-value">
                {formatDurationCompact(summary.totalActiveMs)}
              </div>
              <div className="live-metric-sub">Thời gian hoạt động thực tế</div>
            </div>
          </div>

          {/* Trend Charts */}
          <div className="grid-2" style={{ marginBottom: 24 }}>
            <div className="panel panel-pad">
              <div className="eyebrow" style={{ marginBottom: 12 }}>
                Xu hướng tốc độ gần đây (tối đa 30 bài)
              </div>
              <PerformanceLineChart
                points={summary.trendPoints.map((p) => ({
                  xLabel: `#${p.index}`,
                  primary: p.wpm,
                  secondary: p.rawWpm,
                }))}
                primaryLabel="WPM chuẩn"
                secondaryLabel="Raw WPM"
                unit="WPM"
                height={200}
                minPoints={2}
                ariaLabel="Biểu đồ xu hướng WPM gần đây"
              />
            </div>

            <div className="panel panel-pad">
              <div className="eyebrow" style={{ marginBottom: 12 }}>
                Xu hướng độ chính xác (%)
              </div>
              <PerformanceLineChart
                points={summary.trendPoints.map((p) => ({
                  xLabel: `#${p.index}`,
                  primary: p.accuracy,
                }))}
                primaryLabel="Độ chính xác"
                unit="%"
                height={200}
                minPoints={2}
                ariaLabel="Biểu đồ xu hướng độ chính xác"
              />
            </div>
          </div>

          {/* Weekly & Distribution */}
          <div className="grid-2" style={{ marginBottom: 24 }}>
            <div className="panel panel-pad">
              <div className="eyebrow" style={{ marginBottom: 12 }}>
                Hoạt động 7 ngày gần nhất (số bài)
              </div>
              <SimpleBarChart
                items={summary.weeklyBars.map((b) => ({
                  label: b.dayLabel,
                  value: b.tests,
                  sublabel:
                    b.tests > 0
                      ? `TB ${formatNumberVi(b.avgWpm)} WPM · ${formatNumberVi(b.totalMinutes)} phút`
                      : 'Chưa có bài',
                }))}
                unit="bài"
                height={190}
                ariaLabel="Biểu đồ số bài kiểm tra trong 7 ngày gần nhất"
              />
            </div>

            <div className="panel panel-pad">
              <div className="eyebrow" style={{ marginBottom: 12 }}>
                Phân bố tốc độ WPM
              </div>
              <SimpleBarChart
                items={summary.wpmDistribution.map((d) => ({
                  label: d.bucket,
                  value: d.count,
                }))}
                unit="bài"
                height={190}
                ariaLabel="Biểu đồ phân bố WPM"
              />
            </div>
          </div>

          {/* Breakdown Tables */}
          {summary.topMistypedWords.length > 0 && (
            <div className="panel panel-pad" style={{ marginBottom: 24 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div className="eyebrow">Từ hay gõ sai nhất</div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onPracticeWords(summary.topMistypedWords.map((w) => w.word))}
                >
                  Luyện các từ này
                </button>
              </div>
              <div className="word-list">
                {summary.topMistypedWords.map((w) => (
                  <span key={w.word}>
                    {w.word}
                    <small className="tabular">×{w.count}</small>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid-2">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Chế độ</th>
                    <th>Số bài</th>
                    <th>WPM TB</th>
                    <th>Cao nhất</th>
                    <th>Chính xác TB</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byMode.map((row) => (
                    <tr key={row.mode}>
                      <td style={{ fontWeight: 600 }}>{MODE_LABELS[row.mode]}</td>
                      <td className="tabular">{row.tests}</td>
                      <td className="tabular">{formatNumberVi(row.avgWpm)}</td>
                      <td className="tabular">{formatNumberVi(row.bestWpm)}</td>
                      <td className="tabular">{formatNumberVi(row.avgAccuracy)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Độ khó</th>
                    <th>Số bài</th>
                    <th>WPM TB</th>
                    <th>Cao nhất</th>
                    <th>Chính xác TB</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byDifficulty.map((row) => (
                    <tr key={row.difficulty}>
                      <td style={{ fontWeight: 600 }}>
                        {DIFFICULTY_LABELS[row.difficulty]}
                      </td>
                      <td className="tabular">{row.tests}</td>
                      <td className="tabular">{formatNumberVi(row.avgWpm)}</td>
                      <td className="tabular">{formatNumberVi(row.bestWpm)}</td>
                      <td className="tabular">{formatNumberVi(row.avgAccuracy)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
