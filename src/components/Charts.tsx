import { useState } from 'react';
import { formatNumberVi } from '../analytics/analytics';

export interface LineSeriesPoint {
  xLabel: string;
  primary: number;
  secondary?: number;
  errors?: number;
}

interface PerformanceLineChartProps {
  points: LineSeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  unit: string;
  height?: number;
  ariaLabel: string;
  /** Minimum number of points required before a line is drawn. */
  minPoints?: number;
}

export function PerformanceLineChart({
  points,
  primaryLabel,
  secondaryLabel,
  unit,
  height = 220,
  ariaLabel,
  minPoints = 1,
}: PerformanceLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < minPoints) {
    return (
      <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
        {minPoints > 1
          ? `Cần tối thiểu ${minPoints} bài để thể hiện xu hướng.`
          : 'Chưa đủ dữ liệu để vẽ biểu đồ.'}
      </div>
    );
  }
  if (points.length === 0) {
    return null;
  }

  const width = 680;
  const pad = { top: 18, right: 20, bottom: 30, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = points.flatMap((p) =>
    p.secondary !== undefined ? [p.primary, p.secondary] : [p.primary],
  );
  const rawMax = Math.max(...allValues, 10);
  const yMax = Math.ceil(rawMax / 20) * 20;
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const getX = (idx: number) =>
    points.length === 1
      ? pad.left + plotW / 2
      : pad.left + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) => pad.top + plotH - (Math.max(0, val) / yMax) * plotH;

  const primaryPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.primary).toFixed(1)}`)
    .join(' ');

  const secondaryPath =
    secondaryLabel && points.every((p) => p.secondary !== undefined)
      ? points
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.secondary ?? 0).toFixed(1)}`,
          )
          .join(' ')
      : null;

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const xStep = Math.max(1, Math.ceil(points.length / 8));

  return (
    <div className="chart-container" onMouseLeave={() => setHoverIdx(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Secondary line (e.g. Raw WPM) */}
        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* Primary line */}
        <path
          d={primaryPath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Error markers & hover hit zones */}
        {points.map((p, i) => {
          const cx = getX(i);
          const cy = getY(p.primary);
          const isHovered = hoverIdx === i;
          return (
            <g key={i}>
              {isHovered && (
                <line
                  x1={cx}
                  x2={cx}
                  y1={pad.top}
                  y2={pad.top + plotH}
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                />
              )}
              {p.errors !== undefined && p.errors > 0 && (
                <circle
                  cx={cx}
                  cy={pad.top + plotH - 6}
                  r="3.5"
                  fill="var(--error)"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 4.5 : points.length <= 20 ? 2.5 : 0}
                fill="var(--accent)"
              />
              {/* X-axis labels */}
              {(i % xStep === 0 || i === points.length - 1) && (
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--text-muted)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {p.xLabel}
                </text>
              )}
              {/* Invisible hover hit strip */}
              <rect
                x={cx - Math.max(8, plotW / points.length / 2)}
                y={pad.top}
                width={Math.max(16, plotW / points.length)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          );
        })}
      </svg>

      {hovered && hoverIdx !== null && (
        <div
          className="chart-tooltip"
          style={{
            left: `${Math.min(72, Math.max(6, (getX(hoverIdx) / width) * 100))}%`,
            top: 8,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 2 }}>{hovered.xLabel}</div>
          <div>
            {primaryLabel}: {formatNumberVi(hovered.primary)} {unit}
          </div>
          {secondaryLabel && hovered.secondary !== undefined && (
            <div>
              {secondaryLabel}: {formatNumberVi(hovered.secondary)} {unit}
            </div>
          )}
          {hovered.errors !== undefined && hovered.errors > 0 && (
            <div style={{ color: '#FCA5A5' }}>Lỗi phát sinh: {hovered.errors}</div>
          )}
        </div>
      )}
    </div>
  );
}

export interface BarItem {
  label: string;
  value: number;
  sublabel?: string;
}

interface BarChartProps {
  items: BarItem[];
  unit: string;
  height?: number;
  ariaLabel: string;
}

export function SimpleBarChart({ items, unit, height = 190, ariaLabel }: BarChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
        Chưa có dữ liệu.
      </div>
    );
  }

  const width = 520;
  const pad = { top: 16, right: 12, bottom: 28, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...items.map((i) => i.value), 1);
  const barGap = 10;
  const rawBarW = (plotW - barGap * (items.length - 1)) / items.length;
  const barW = Math.min(52, Math.max(12, rawBarW));
  const totalBarsW = items.length * barW + (items.length - 1) * barGap;
  const startX = pad.left + Math.max(0, (plotW - totalBarsW) / 2);
  const hovered = hoverIdx !== null ? items[hoverIdx] : null;

  return (
    <div className="chart-container" onMouseLeave={() => setHoverIdx(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label={ariaLabel}
      >
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={pad.top + plotH}
          y2={pad.top + plotH}
          stroke="var(--border)"
          strokeWidth="1"
        />
        {items.map((item, idx) => {
          const x = startX + idx * (barW + barGap);
          const barH = (item.value / maxVal) * plotH;
          const y = pad.top + plotH - barH;
          const active = hoverIdx === idx;
          return (
            <g
              key={item.label}
              onMouseEnter={() => setHoverIdx(idx)}
              style={{ cursor: 'default' }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(item.value > 0 ? 3 : 0, barH)}
                fill={active ? 'var(--accent-hover)' : 'var(--accent)'}
                rx="2"
              />
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill="var(--text-muted)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && hoverIdx !== null && (
        <div className="chart-tooltip" style={{ right: 8, top: 8 }}>
          <div style={{ fontWeight: 600 }}>{hovered.label}</div>
          <div>
            {formatNumberVi(hovered.value)} {unit}
          </div>
          {hovered.sublabel && <div style={{ opacity: 0.8 }}>{hovered.sublabel}</div>}
        </div>
      )}
    </div>
  );
}
