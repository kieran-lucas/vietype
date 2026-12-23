import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  formatDateTimeVi,
  formatDurationCompact,
  formatNumberVi,
  getPersonalRecords,
} from '../analytics/analytics';
import { DIFFICULTY_LABELS } from '../content/words';
import {
  exportBackupJson,
  parseAndValidateBackupJson,
} from '../storage/persistence';
import type {
  Difficulty,
  TestMode,
  TestRecord,
  UserSettings,
  WeeklyGoals,
} from '../types/typing';
import { PerformanceLineChart } from './Charts';

const MODE_LABELS: Record<TestMode, string> = {
  time: 'Thời gian',
  words: 'Số từ',
  paragraph: 'Đoạn văn',
  custom: 'Tự nhập',
};

type SortField = 'completedAt' | 'wpm' | 'rawWpm' | 'accuracy' | 'errorCount' | 'elapsedMs';

interface HistoryViewProps {
  history: TestRecord[];
  settings: UserSettings;
  weeklyGoals: WeeklyGoals;
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  onImportBackup: (payload: {
    history: TestRecord[];
    settings?: UserSettings;
    weeklyGoals?: WeeklyGoals;
  }) => void;
  onStartTest: () => void;
  onPracticeWords: (words: string[]) => void;
}

export function HistoryView({
  history,
  settings,
  weeklyGoals,
  onDeleteRecord,
  onClearHistory,
  onImportBackup,
  onStartTest,
  onPracticeWords,
}: HistoryViewProps) {
  const [modeFilter, setModeFilter] = useState<TestMode | 'all'>('all');
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [sortField, setSortField] = useState<SortField>('completedAt');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  const [selectedRecord, setSelectedRecord] = useState<TestRecord | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(50);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Close detail modal with Escape
  useEffect(() => {
    if (!selectedRecord) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedRecord(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedRecord]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const personalRecords = useMemo(() => getPersonalRecords(history), [history]);

  const sortedHistory = useMemo(() => {
    const filtered = history.filter((r) => {
      if (modeFilter !== 'all' && r.mode !== modeFilter) return false;
      if (diffFilter !== 'all' && r.difficulty !== diffFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'completedAt') {
        cmp = Date.parse(a.completedAt) - Date.parse(b.completedAt);
      } else {
        cmp = a[sortField] - b[sortField];
      }
      return sortDesc ? -cmp : cmp;
    });
  }, [history, modeFilter, diffFilter, sortField, sortDesc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc((d) => !d);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  const handleExport = () => {
    const json = exportBackupJson({ history, settings, weeklyGoals });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vietky-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: `Đã xuất ${history.length} bản ghi ra tệp JSON.` });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateBackupJson(text);
      if (!result.valid || !result.history) {
        setFeedback({
          type: 'err',
          text: result.error ?? 'Không thể nhập tệp sao lưu.',
        });
        return;
      }
      onImportBackup({
        history: result.history,
        settings: result.settings,
        weeklyGoals: result.weeklyGoals,
      });
      setFeedback({
        type: 'ok',
        text: `Đã khôi phục thành công ${result.importedCount ?? 0} bản ghi hợp lệ.`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Lỗi khi đọc tệp sao lưu.' });
    }
  };

  const formatModeDetail = (r: TestRecord) => {
    if (r.mode === 'time') return `Thời gian · ${r.durationSetting ?? 30}s`;
    if (r.mode === 'words') return `Số từ · ${r.wordCountSetting ?? 25} từ`;
    if (r.mode === 'paragraph') return r.passageTitle ? `Đoạn văn · ${r.passageTitle}` : 'Đoạn văn';
    return 'Văn bản tự nhập';
  };

  return (
    <section aria-label="Lịch sử kiểm tra và kỷ lục cá nhân">
      <div className="section-head">
        <div>
          <div className="eyebrow">Lưu trữ cục bộ</div>
          <h1 className="section-title">Lịch sử & Kỷ lục cá nhân</h1>
          <p className="section-subtitle">
            Dữ liệu được lưu an toàn trên trình duyệt của bạn, hỗ trợ sao lưu và khôi phục JSON.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={handleExport}>
            Xuất JSON
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Nhập JSON
          </button>
          {history.length > 0 && !confirmClear && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => setConfirmClear(true)}
            >
              Xóa tất cả
            </button>
          )}
          {confirmClear && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  onClearHistory();
                  setSelectedRecord(null);
                  setConfirmClear(false);
                  setFeedback({ type: 'ok', text: 'Đã xóa toàn bộ lịch sử cục bộ.' });
                }}
              >
                Xác nhận xóa ({history.length})
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setConfirmClear(false)}
              >
                Hủy
              </button>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Chọn tệp JSON để nhập dữ liệu"
            onChange={handleImportFile}
          />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderRadius: 4,
            fontSize: 13,
            border: '1px solid',
            borderColor: feedback.type === 'ok' ? 'var(--success)' : 'var(--error)',
            background: feedback.type === 'ok' ? 'var(--success-bg)' : 'var(--error-bg)',
            color: feedback.type === 'ok' ? 'var(--success)' : 'var(--error)',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Personal Records by Comparable Setting */}
      {personalRecords.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>
            Kỷ lục cá nhân theo từng cấu hình chuẩn
          </div>
          <div className="grid-4">
            {personalRecords.slice(0, 8).map(({ comparabilityKey, record }) => (
              <div key={comparabilityKey} className="stat-card">
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {formatModeDetail(record)} · {DIFFICULTY_LABELS[record.difficulty]}
                </div>
                <div className="stat-card-value" style={{ color: 'var(--accent)', fontSize: 26 }}>
                  {formatNumberVi(record.wpm)} WPM
                </div>
                <div className="live-metric-sub">
                  Chính xác {formatNumberVi(record.accuracy)}% · {formatDateTimeVi(record.completedAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="control-bar">
        <div className="control-group" style={{ gap: 8 }}>
          <select
            className="select-input"
            aria-label="Lọc lịch sử theo chế độ"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as TestMode | 'all');
              setVisibleCount(50);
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
            aria-label="Lọc lịch sử theo độ khó"
            value={diffFilter}
            onChange={(e) => {
              setDiffFilter(e.target.value as Difficulty | 'all');
              setVisibleCount(50);
            }}
          >
            <option value="all">Mọi độ khó</option>
            <option value="de">Dễ</option>
            <option value="vua">Vừa</option>
            <option value="kho">Khó</option>
          </select>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }} className="tabular">
          Hiển thị {Math.min(visibleCount, sortedHistory.length)} / {sortedHistory.length} bài
        </div>
      </div>

      {sortedHistory.length === 0 ? (
        <div className="empty-state">
          <h3>Chưa có lịch sử kiểm tra</h3>
          <p>
            Các bài kiểm tra hoàn thành sẽ xuất hiện tại đây với đầy đủ chỉ số và biểu đồ chi tiết.
          </p>
          <button type="button" className="btn btn-primary" onClick={onStartTest}>
            Thực hiện bài kiểm tra
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort('completedAt')}
                  >
                    Thời điểm {sortField === 'completedAt' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>Chế độ</th>
                <th>Độ khó</th>
                <th>
                  <button type="button" className="th-sort" onClick={() => toggleSort('wpm')}>
                    WPM {sortField === 'wpm' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort('rawWpm')}
                  >
                    Raw WPM {sortField === 'rawWpm' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort('accuracy')}
                  >
                    Chính xác {sortField === 'accuracy' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>Ổn định</th>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort('errorCount')}
                  >
                    Lỗi {sortField === 'errorCount' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => toggleSort('elapsedMs')}
                  >
                    Thời lượng {sortField === 'elapsedMs' ? (sortDesc ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {sortedHistory.slice(0, visibleCount).map((r) => (
                <tr key={r.id}>
                  <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                    {formatDateTimeVi(r.completedAt)}
                  </td>
                  <td>
                    {formatModeDetail(r)}
                    {r.isPersonalBest && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 10,
                          fontWeight: 700,
                          color: 'var(--success)',
                          textTransform: 'uppercase',
                        }}
                      >
                        PB
                      </span>
                    )}
                  </td>
                  <td>{DIFFICULTY_LABELS[r.difficulty]}</td>
                  <td className="tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {formatNumberVi(r.wpm)}
                  </td>
                  <td className="tabular">{formatNumberVi(r.rawWpm)}</td>
                  <td className="tabular">{formatNumberVi(r.accuracy)}%</td>
                  <td className="tabular">
                    {r.consistency !== null ? `${formatNumberVi(r.consistency)}%` : '—'}
                  </td>
                  <td className="tabular">{r.errorCount}</td>
                  <td className="tabular">{formatDurationCompact(r.elapsedMs)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setSelectedRecord(r)}
                    >
                      Chi tiết
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      style={{ marginLeft: 4 }}
                      onClick={() => {
                        onDeleteRecord(r.id);
                        if (selectedRecord?.id === r.id) setSelectedRecord(null);
                      }}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sortedHistory.length > visibleCount && (
            <div style={{ padding: 14, textAlign: 'center', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setVisibleCount((c) => c + 50)}
              >
                Xem thêm ({sortedHistory.length - visibleCount} bài còn lại)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <div>
                <div className="eyebrow">{formatDateTimeVi(selectedRecord.completedAt)}</div>
                <h2 id="record-detail-title" style={{ margin: '4px 0 0', fontSize: 18 }}>
                  {MODE_LABELS[selectedRecord.mode]} · {DIFFICULTY_LABELS[selectedRecord.difficulty]}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSelectedRecord(null)}
              >
                Đóng
              </button>
            </div>

            <div className="grid-4" style={{ marginBottom: 16 }}>
              <div className="stat-card" style={{ padding: 12 }}>
                <div className="eyebrow">WPM</div>
                <div className="tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent)' }}>
                  {formatNumberVi(selectedRecord.wpm)}
                </div>
              </div>
              <div className="stat-card" style={{ padding: 12 }}>
                <div className="eyebrow">Raw WPM</div>
                <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>
                  {formatNumberVi(selectedRecord.rawWpm)}
                </div>
              </div>
              <div className="stat-card" style={{ padding: 12 }}>
                <div className="eyebrow">Chính xác</div>
                <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>
                  {formatNumberVi(selectedRecord.accuracy)}%
                </div>
              </div>
              <div className="stat-card" style={{ padding: 12 }}>
                <div className="eyebrow">Lỗi</div>
                <div className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>
                  {selectedRecord.errorCount}
                </div>
              </div>
            </div>

            {selectedRecord.samples.length > 0 && (
              <PerformanceLineChart
                points={selectedRecord.samples.map((s) => ({
                  xLabel: `${s.second}s`,
                  primary: s.wpm,
                  secondary: s.rawWpm,
                  errors: s.errors,
                }))}
                primaryLabel="WPM chuẩn"
                secondaryLabel="Raw WPM"
                unit="WPM"
                height={180}
                ariaLabel="Biểu đồ chi tiết bài kiểm tra"
              />
            )}

            {selectedRecord.mistypedWords && selectedRecord.mistypedWords.length > 0 && (
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div className="eyebrow">
                    Từ gõ sai ({selectedRecord.mistypedWords.length})
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const words = selectedRecord.mistypedWords ?? [];
                      setSelectedRecord(null);
                      onPracticeWords(words);
                    }}
                  >
                    Luyện các từ này
                  </button>
                </div>
                <div className="word-list">
                  {selectedRecord.mistypedWords.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
