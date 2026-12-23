import {
  formatDurationCompact,
  formatNumberVi,
  getComparableContext,
} from '../analytics/analytics';
import { DIFFICULTY_LABELS } from '../content/words';
import type { TestMode, TestRecord } from '../types/typing';
import { PerformanceLineChart } from './Charts';

const MODE_LABELS: Record<TestMode, string> = {
  time: 'Theo thời gian',
  words: 'Theo số từ',
  paragraph: 'Đoạn văn',
  custom: 'Văn bản tự nhập',
};

interface ResultsViewProps {
  record: TestRecord;
  allRecords: TestRecord[];
  onRetrySame: () => void;
  onNewTest: () => void;
  onViewHistory: () => void;
  onPracticeWords: (words: string[]) => void;
}

function buildImprovementSummary(
  record: TestRecord,
  wpmDelta: number | null,
): string {
  if (record.accuracy < 92) {
    return 'Độ chính xác dưới 92%. Hãy giảm nhẹ nhịp gõ ở các từ nhiều dấu thanh để hạn chế lỗi sửa lại và nâng WPM thực tế.';
  }
  if (record.consistency !== null && record.consistency < 70) {
    return 'Tốc độ giữa các giây dao động đáng kể. Duy trì nhịp gõ đều tay sẽ giúp giảm mỏi và cải thiện tốc độ bền vững.';
  }
  if (record.isPersonalBest) {
    return 'Bạn vừa thiết lập kỷ lục cá nhân mới cho cấu hình này với sự cân bằng tốt giữa tốc độ và độ chính xác.';
  }
  if (wpmDelta !== null && wpmDelta > 0) {
    return `Tốc độ tăng ${formatNumberVi(wpmDelta)} WPM so với lần gần nhất cùng cấu hình. Tiếp tục duy trì độ chính xác trên ${formatNumberVi(record.accuracy)}%.`;
  }
  if (record.accuracy >= 98) {
    return 'Độ chính xác rất ấn tượng. Bạn có thể thử nâng dần tốc độ gõ hoặc chuyển sang độ khó cao hơn.';
  }
  return 'Kết quả ổn định. Luyện tập ngắn đều đặn mỗi ngày giúp phản xạ tổ hợp phím dấu tiếng Việt tự nhiên hơn.';
}

export function ResultsView({
  record,
  allRecords,
  onRetrySame,
  onNewTest,
  onViewHistory,
  onPracticeWords,
}: ResultsViewProps) {
  const { comparableBest, previousComparable, wpmDeltaFromPrevious } =
    getComparableContext(allRecords, record);

  const chartPoints = record.samples.map((s) => ({
    xLabel: `${s.second}s`,
    primary: s.wpm,
    secondary: s.rawWpm,
    errors: s.errors,
  }));

  const modeSummary =
    record.mode === 'time'
      ? `${MODE_LABELS.time} (${record.durationSetting ?? 30} giây)`
      : record.mode === 'words'
        ? `${MODE_LABELS.words} (${record.wordCountSetting ?? 25} từ)`
        : record.mode === 'paragraph'
          ? `${MODE_LABELS.paragraph}${record.passageTitle ? ` · ${record.passageTitle}` : ''}`
          : MODE_LABELS.custom;

  return (
    <section aria-label="Kết quả bài kiểm tra">
      <div className="sr-only" role="status">
        Hoàn thành bài kiểm tra: {formatNumberVi(record.wpm)} WPM, độ chính xác{' '}
        {formatNumberVi(record.accuracy)} phần trăm, {record.errorCount} lỗi.
      </div>
      <div className="section-head">
        <div>
          <div className="eyebrow">Kết quả hoàn thành</div>
          <h1 className="section-title">{modeSummary}</h1>
          <p className="section-subtitle">
            Độ khó: {DIFFICULTY_LABELS[record.difficulty]}
            {record.options.punctuation ? ' · Có dấu câu' : ''}
            {record.options.uppercase ? ' · Có chữ hoa' : ''}
            {record.options.numbers ? ' · Có chữ số' : ''}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onRetrySame}>
              Kiểm tra lại
            </button>
            <button type="button" className="btn" onClick={onNewTest}>
              Bài kiểm tra mới
            </button>
            <button type="button" className="btn btn-ghost" onClick={onViewHistory}>
              Xem lịch sử
            </button>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            <kbd className="kbd">Tab</kbd> để kiểm tra lại ngay
          </span>
        </div>
      </div>

      {/* Hero Results Grid */}
      <div className="results-hero-grid">
        <div className="results-wpm-block">
          <div className="eyebrow">Tốc độ chuẩn (WPM)</div>
          <div className="results-wpm-number tabular">{formatNumberVi(record.wpm)}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {wpmDeltaFromPrevious !== null ? (
              <span className={wpmDeltaFromPrevious >= 0 ? 'delta-pos' : 'delta-neg'}>
                {wpmDeltaFromPrevious >= 0 ? '+' : ''}
                {formatNumberVi(wpmDeltaFromPrevious)} WPM so với lần trước
              </span>
            ) : (
              <span>Lần hoàn thành đầu tiên cho cấu hình này</span>
            )}
          </div>
          {record.isPersonalBest && <span className="pb-tag">Kỷ lục cá nhân mới</span>}
        </div>

        <div className="results-kpi-grid">
          <div className="kpi-cell">
            <div className="eyebrow">Độ chính xác</div>
            <div className="kpi-val tabular">{formatNumberVi(record.accuracy)}%</div>
            <div className="live-metric-sub">
              {record.correctGraphemes} đúng / {record.errorCount} lỗi
            </div>
          </div>

          <div className="kpi-cell">
            <div className="eyebrow">Raw WPM</div>
            <div className="kpi-val tabular">{formatNumberVi(record.rawWpm)}</div>
            <div className="live-metric-sub">Tính trên tổng ký tự đã gõ</div>
          </div>

          <div className="kpi-cell">
            <div className="eyebrow">Ký tự / phút (CPM)</div>
            <div className="kpi-val tabular">{formatNumberVi(record.cpm, 0)}</div>
            <div className="live-metric-sub">Theo cụm ký tự hiển thị</div>
          </div>

          <div className="kpi-cell">
            <div className="eyebrow">Độ ổn định</div>
            <div className="kpi-val tabular">
              {record.consistency !== null ? `${formatNumberVi(record.consistency)}%` : '—'}
            </div>
            <div className="live-metric-sub">
              {record.consistency !== null ? 'Biến thiên theo giây' : 'Cần tối thiểu 3 giây'}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="eyebrow">Tổng số lỗi</div>
            <div
              className="kpi-val tabular"
              style={{ color: record.errorCount > 0 ? 'var(--error)' : 'var(--success)' }}
            >
              {record.errorCount}
            </div>
            <div className="live-metric-sub">
              {record.errorCount === 0
                ? 'Không có lỗi'
                : record.mistypedWords && record.mistypedWords.length > 0
                  ? `${record.mistypedWords.length} từ có lỗi`
                  : 'Gồm sai, thừa và thiếu'}
            </div>
          </div>

          <div className="kpi-cell">
            <div className="eyebrow">Thời lượng thực tế</div>
            <div className="kpi-val tabular">{formatDurationCompact(record.elapsedMs)}</div>
            <div className="live-metric-sub">
              {comparableBest
                ? `Kỷ lục cùng cấu hình: ${formatNumberVi(comparableBest.wpm)} WPM`
                : 'Không tính vào kỷ lục chuẩn'}
            </div>
          </div>
        </div>
      </div>

      {/* Time-series Chart */}
      <div className="panel panel-pad" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div className="eyebrow">Biểu đồ hiệu suất theo thời gian</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              Di chuột vào biểu đồ để xem chi tiết từng giây
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span>
              <strong style={{ color: 'var(--accent)' }}>━━</strong> WPM chuẩn
            </span>
            <span>
              <strong style={{ color: 'var(--text-muted)' }}>┄┄</strong> Raw WPM
            </span>
            <span>
              <strong style={{ color: 'var(--error)' }}>●</strong> Lỗi phát sinh
            </span>
          </div>
        </div>

        <PerformanceLineChart
          points={chartPoints}
          primaryLabel="WPM chuẩn"
          secondaryLabel="Raw WPM"
          unit="WPM"
          height={230}
          ariaLabel="Biểu đồ tốc độ WPM và Raw WPM theo từng giây"
        />
      </div>

      {/* Insight & Comparison Summary */}
      {record.mistypedWords && record.mistypedWords.length > 0 && (
        <div className="panel panel-pad" style={{ marginBottom: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div className="eyebrow">
              Từ cần luyện thêm ({record.mistypedWords.length})
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onPracticeWords(record.mistypedWords ?? [])}
            >
              Luyện các từ này
            </button>
          </div>
          <div className="word-list">
            {record.mistypedWords.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="panel panel-pad">
          <div className="eyebrow">Nhận xét cải thiện</div>
          <p style={{ margin: '10px 0 0', fontSize: 14, color: 'var(--text-primary)' }}>
            {buildImprovementSummary(record, wpmDeltaFromPrevious)}
          </p>
        </div>

        <div className="panel panel-pad">
          <div className="eyebrow">Đối chiếu cùng cấu hình</div>
          <div style={{ marginTop: 10, fontSize: 14, display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Kỷ lục cá nhân:</span>
              <strong className="tabular">
                {comparableBest ? `${formatNumberVi(comparableBest.wpm)} WPM` : 'Chưa áp dụng'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Lần gõ trước đó:</span>
              <strong className="tabular">
                {previousComparable
                  ? `${formatNumberVi(previousComparable.wpm)} WPM (${formatNumberVi(
                      previousComparable.accuracy,
                    )}%)`
                  : 'Chưa có'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Ký tự đúng / Tổng gõ:</span>
              <strong className="tabular">
                {record.correctGraphemes} / {record.totalTypedGraphemes}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
