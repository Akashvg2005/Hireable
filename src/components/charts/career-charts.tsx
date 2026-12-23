'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

export interface TrendPoint {
  id: string;
  label: string;
  sublabel: string;
  value: number; // 0..100
  detail?: string;
}

/**
 * Publication-grade SVG area/line chart with dotted gridlines, Y-axis ticks,
 * tabular numbers, and interactive hover tooltips. Zero dependencies.
 */
export function AssessmentTrendChart({
  data,
  height = 220,
  className,
}: {
  data: TrendPoint[];
  height?: number;
  className?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-[#dcdbd5] bg-[#faf9f6] text-xs text-[#64676e]"
        style={{ height }}
      >
        Complete an assessment to plot your progress here.
      </div>
    );
  }

  const width = 620;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? padLeft + innerW / 2
        : padLeft + (i / (data.length - 1)) * innerW;
    const y = padTop + (1 - Math.max(0, Math.min(100, d.value)) / 100) * innerH;
    return { x, y, ...d };
  });

  // Smooth cubic Bezier path
  const linePath = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
  }, '');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + innerH} L ${points[0].x} ${padTop + innerH} Z`
      : '';

  const ticks = [0, 25, 50, 75, 100];
  const activePoint = hovered !== null ? points[hovered] : null;

  return (
    <div className={cn('relative w-full', className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Assessment score progression chart"
      >
        <defs>
          <linearGradient id="hireable-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#166534" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#166534" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y labels */}
        {ticks.map((t) => {
          const y = padTop + (1 - t / 100) * innerH;
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke={t === 0 ? '#dcdbd5' : '#efeee9'}
                strokeDasharray={t === 0 ? undefined : '3 3'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#7b7e86] text-[10px] tabular-nums"
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* Vertical hover guide */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padTop}
            y2={padTop + innerH}
            stroke="#d4d3cd"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill="url(#hireable-area-grad)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#166534"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Interactive Data Points + X Labels */}
        {points.map((p, i) => {
          const isActive = hovered === i;
          return (
            <g
              key={p.id}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              {/* Wider invisible hit zone */}
              <rect
                x={p.x - 24}
                y={padTop}
                width={48}
                height={innerH + padBottom}
                fill="transparent"
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 5.5 : 3.5}
                fill={isActive ? '#166534' : '#ffffff'}
                stroke="#166534"
                strokeWidth="2"
                className="transition-all duration-150"
              />
              <text
                x={p.x}
                y={padTop + innerH + 16}
                textAnchor="middle"
                className="fill-[#141619] text-[10px] font-medium"
              >
                {p.label}
              </text>
              <text
                x={p.x}
                y={padTop + innerH + 29}
                textAnchor="middle"
                className="fill-[#7b7e86] text-[9.5px]"
              >
                {p.sublabel}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Crisp Floating Tooltip */}
      {activePoint && (
        <div
          className="pointer-events-none absolute -top-1 z-10 px-2.5 py-1.5 rounded-lg bg-[#141619] text-white text-[11px] shadow-md whitespace-nowrap"
          style={{
            left: `${(activePoint.x / width) * 100}%`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <span className="font-semibold tabular-nums">{activePoint.value}%</span>
          <span className="text-white/70"> · {activePoint.detail || activePoint.label}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Clean proportional horizontal stacked bar for Job Description match summary.
 */
export function MatchStackedBar({
  evidenced,
  partial,
  gap,
  unknown = 0,
}: {
  evidenced: number;
  partial: number;
  gap: number;
  unknown?: number;
}) {
  const total = Math.max(1, evidenced + partial + gap + unknown);
  const segments = [
    { key: 'Matched', count: evidenced, color: 'bg-[#166534]', dot: 'bg-[#166534]' },
    { key: 'Partial', count: partial, color: 'bg-[#ca8a04]', dot: 'bg-[#ca8a04]' },
    { key: 'Gap', count: gap, color: 'bg-[#b91c1c]', dot: 'bg-[#b91c1c]' },
    { key: 'Review', count: unknown, color: 'bg-[#c9c8c0]', dot: 'bg-[#c9c8c0]' },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex w-full h-2.5 rounded-full overflow-hidden bg-[#efeee9] gap-px">
        {segments
          .filter((s) => s.count > 0)
          .map((s) => (
            <div
              key={s.key}
              className={cn(s.color, 'h-full transition-all duration-300')}
              style={{ width: `${(s.count / total) * 100}%` }}
              title={`${s.key}: ${s.count}`}
            />
          ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#52555c]">
        {segments.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 tabular-nums">
            <span className={cn('h-2 w-2 rounded-full', s.dot)} />
            <span>{s.key}</span>
            <strong className="font-semibold text-[#141619]">{s.count}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Clean 5-axis SVG Radar Chart for Interview & HR Voice evaluation reports.
 */
export function InterviewRadarChart({
  dimensions,
  size = 240,
}: {
  dimensions: Array<{ label: string; value: number }>;
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.34;
  const n = dimensions.length;

  const angleFor = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointAt = (i: number, frac: number) => {
    const a = angleFor(i);
    return { x: cx + Math.cos(a) * r * frac, y: cy + Math.sin(a) * r * frac };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const polyPoints = dimensions
    .map((d, i) => {
      const pt = pointAt(i, Math.max(0.06, Math.min(1, d.value / 100)));
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[260px] h-auto mx-auto overflow-visible"
      role="img"
      aria-label="Interview dimension profile"
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={dimensions
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke="#e6e5e0"
          strokeWidth="1"
        />
      ))}
      {dimensions.map((_, i) => {
        const end = pointAt(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke="#e6e5e0"
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={polyPoints}
        fill="#166534"
        fillOpacity="0.16"
        stroke="#166534"
        strokeWidth="1.75"
      />
      {dimensions.map((d, i) => {
        const pt = pointAt(i, Math.max(0.06, Math.min(1, d.value / 100)));
        const lbl = pointAt(i, 1.27);
        return (
          <g key={d.label}>
            <circle cx={pt.x} cy={pt.y} r="3" fill="#166534" />
            <text
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[#3b3e45] text-[9.5px] font-medium"
            >
              {d.label}
            </text>
            <text
              x={lbl.x}
              y={lbl.y + 11}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-[#7b7e86] text-[9px] tabular-nums"
            >
              {d.value}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Horizontal declared-vs-assessed skill comparison rows.
 */
export function SkillComparisonChart({
  items,
}: {
  items: Array<{ name: string; declared: number; assessed?: number }>;
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.name} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#141619] truncate">{item.name}</span>
            <span className="text-[11px] text-[#64676e] tabular-nums shrink-0 ml-2">
              {item.assessed !== undefined ? `${item.assessed}% assessed` : 'Not assessed'}
            </span>
          </div>
          <div className="relative h-2 rounded-full bg-[#efeee9]">
            {item.assessed !== undefined && (
              <div
                className="h-full rounded-full bg-[#166534] transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, item.assessed))}%` }}
              />
            )}
            <span
              className="absolute top-1/2 -translate-y-1/2 h-3 w-0.5 bg-[#141619] rounded-full"
              style={{ left: `${Math.max(2, Math.min(98, item.declared))}%` }}
              title={`Self-declared level (~${item.declared}%)`}
            />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-4 pt-1 text-[10.5px] text-[#64676e]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm bg-[#166534]" /> Assessed score
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0.5 bg-[#141619]" /> Self-declared level
        </span>
      </div>
    </div>
  );
}
