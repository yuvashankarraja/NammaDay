import { useState } from 'react';
import { formatShortDate } from '../../utils/date';

export function ProgressRing({
  size = 112,
  strokeWidth = 9,
  percent,
  color = '#10B981',
  trackColor = 'var(--surface-3)',
  children,
}: {
  size?: number;
  strokeWidth?: number;
  percent: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="ring-progress"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export function MacroBar({
  label,
  consumed,
  target,
  color,
  unit = 'g',
}: {
  label: string;
  consumed: number;
  target: number;
  color: string;
  unit?: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((consumed / target) * 100)) : 0;
  const remaining = Math.round((target - consumed) * 10) / 10;
  const over = remaining < 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--text)]">{label}</span>
        <span className="tabular-nums text-[var(--text-muted)]">
          <span className="font-semibold text-[var(--text)]">
            {Math.round(consumed * 10) / 10}
          </span>
          /{target}
          {unit}{' '}
          <span className={over ? 'text-rose-400' : 'text-[var(--text-subtle)]'}>
            ({over ? `+${Math.abs(remaining)}` : remaining} {over ? 'over' : 'left'})
          </span>
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: over ? '#F43F5E' : color }}
        />
      </div>
    </div>
  );
}

export function WeightTrendChart({
  data,
  targetWeightKg,
}: {
  data: { date: string; weightKg: number }[];
  targetWeightKg?: number;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center rounded-xl bg-[var(--surface-2)] text-xs text-[var(--text-muted)] px-4 text-center">
        Log your first weigh-in to see your trend curve here.
      </div>
    );
  }

  const width = 340;
  const height = 160;
  const padX = 28;
  const padY = 20;
  const weights = data.map((d) => d.weightKg);
  if (targetWeightKg) weights.push(targetWeightKg);
  const minW = Math.floor(Math.min(...weights) - 1);
  const maxW = Math.ceil(Math.max(...weights) + 1);
  const range = Math.max(2, maxW - minW);

  const getX = (i: number) =>
    data.length === 1 ? width / 2 : padX + (i / (data.length - 1)) * (width - padX * 2);
  const getY = (w: number) =>
    height - padY - ((w - minW) / range) * (height - padY * 2);

  const points = data.map((d, i) => ({ x: getX(i), y: getY(d.weightKg), ...d }));
  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const targetY = targetWeightKg ? getY(targetWeightKg) : null;
  const active = selectedIdx !== null ? points[selectedIdx] : points[points.length - 1];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-[var(--text-muted)]">
          {formatShortDate(active.date)}
        </span>
        <span className="font-bold tabular-nums text-emerald-400">
          {active.weightKg.toFixed(1)} kg
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id="wtGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal guides */}
        {[minW, (minW + maxW) / 2, maxW].map((val, idx) => (
          <g key={idx}>
            <line
              x1={padX}
              x2={width - padX}
              y1={getY(val)}
              y2={getY(val)}
              stroke="var(--border)"
              strokeDasharray="3 4"
            />
            <text
              x={padX - 6}
              y={getY(val) + 3}
              textAnchor="end"
              fill="var(--text-subtle)"
              fontSize="9"
            >
              {val.toFixed(0)}
            </text>
          </g>
        ))}

        {/* Target line */}
        {targetY !== null && (
          <g>
            <line
              x1={padX}
              x2={width - padX}
              y1={targetY}
              y2={targetY}
              stroke="#0EA5E9"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            <text
              x={width - padX}
              y={targetY - 5}
              textAnchor="end"
              fill="#38BDF8"
              fontSize="9"
              fontWeight="600"
            >
              Goal {targetWeightKg} kg
            </text>
          </g>
        )}

        {areaPath && <path d={areaPath} fill="url(#wtGrad)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, i) => (
          <g
            key={p.date}
            className="cursor-pointer"
            onClick={() => setSelectedIdx(i)}
          >
            <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={active.date === p.date ? 5 : 3.2}
              fill={active.date === p.date ? '#34D399' : '#10B981'}
              stroke="var(--surface)"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function WeeklyBarChart({
  data,
  target,
  color = '#10B981',
  unit = '',
}: {
  data: { label: string; value: number; highlight?: boolean }[];
  target?: number;
  color?: string;
  unit?: string;
}) {
  const maxVal = Math.max(
    target ? target * 1.1 : 1,
    ...data.map((d) => d.value),
    1
  );

  return (
    <div className="space-y-2">
      <div className="relative h-32 flex items-end justify-between gap-2 pt-4 pb-1 px-1">
        {target && target > 0 && (
          <div
            className="absolute left-0 right-0 border-t border-dashed border-[var(--border-strong)] pointer-events-none"
            style={{ bottom: `${Math.min(92, (target / maxVal) * 100)}%` }}
          >
            <span className="absolute right-0 -top-4 text-[10px] text-[var(--text-subtle)] tabular-nums">
              Goal {Math.round(target)}
              {unit}
            </span>
          </div>
        )}
        {data.map((d, i) => {
          const hPct = Math.max(d.value > 0 ? 6 : 2, Math.min(100, (d.value / maxVal) * 100));
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <div className="w-full max-w-[30px] h-full flex items-end">
                <div
                  className="w-full rounded-t-lg transition-all duration-500"
                  style={{
                    height: `${hPct}%`,
                    backgroundColor: d.value === 0 ? 'var(--surface-3)' : color,
                    opacity: d.highlight ? 1 : d.value === 0 ? 0.55 : 0.72,
                  }}
                  title={`${d.label}: ${Math.round(d.value)}${unit}`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 px-1">
        {data.map((d, i) => (
          <span
            key={i}
            className={`flex-1 text-center text-[10px] font-medium ${
              d.highlight ? 'text-[var(--text)] font-bold' : 'text-[var(--text-subtle)]'
            }`}
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
