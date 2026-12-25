"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import styles from "./balance-chart.module.css";
import { usd } from "@/lib/usd";

const frames = ["1H", "24H", "1W", "1M", "1Y", "All"] as const;
type Frame = (typeof frames)[number];
const minutes = {
  "1H": 60,
  "24H": 1440,
  "1W": 10080,
  "1M": 43200,
  "1Y": 525600,
  All: 2103840,
};
export interface BalancePoint {
  label: string;
  date: string;
  cents: number;
}
export interface BalanceChartProProps {
  base?: number;
  className?: string;
  series?: readonly BalancePoint[];
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sample(base: number, frame: Frame) {
  const random = mulberry32(11 + frames.indexOf(frame) * 97);
  const drift = frame === "1W" ? -0.9 : 0.35;
  let value = base * 0.94;
  const end = Date.UTC(2026, 6, 20, 6);
  const labels = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    ...(frame === "1H" || frame === "24H"
      ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
      : frame === "1W"
        ? { weekday: "short" }
        : frame === "1M"
          ? { month: "short", day: "numeric" }
          : frame === "1Y"
            ? { month: "short" }
            : { year: "numeric" }),
  });
  const dates = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
    hourCycle: "h23",
  });
  return Array.from({ length: 90 }, (_, i) => {
    value += (random() - 0.42) * base * 0.006 + drift * base * 0.0008;
    const time = end - Math.round((minutes[frame] * (89 - i)) / 89) * 60000;
    return {
      label: labels.format(time),
      date: dates.format(time),
      cents: Math.round(value * 100),
    };
  });
}

const W = 640,
  H = 240,
  stroke = 2.1;
function smoothPath(points: { x: number; y: number }[]) {
  let path = "M" + points[0].x + "," + points[0].y;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i],
      b = points[i],
      c = points[i + 1],
      d = points[i + 2] ?? c;
    path += ` C${b.x + (c.x - a.x) / 6},${b.y + (c.y - a.y) / 6} ${c.x - (d.x - b.x) / 6},${c.y - (d.y - b.y) / 6} ${c.x},${c.y}`;
  }
  return path;
}

function plot(series: readonly BalancePoint[], smooth: boolean) {
  const values = series.map((point) => point.cents);
  const last = values.length - 1;
  let drawn = values;
  if (smooth) {
    for (let pass = 0; pass < 2; pass++) {
      drawn = drawn.map((_, i) => {
        const window = drawn.slice(Math.max(0, i - 3), i + 4);
        return window.reduce((sum, n) => sum + n, 0) / window.length;
      });
    }
  }
  const low = Math.min(...drawn),
    high = Math.max(...drawn);
  const points = series.map((point, i) => ({
    ...point,
    x: last ? (i / last) * W : W / 2,
    y:
      high === low
        ? H / 2
        : H - 26 - ((drawn[i] - low) / (high - low)) * (H - 56),
  }));
  const path = smooth
    ? smoothPath(points)
    : points.map(({ x, y }, i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return {
    points,
    path,
    min: points[values.indexOf(Math.min(...values))],
    max: points[values.indexOf(Math.max(...values))],
    up: values[last] >= values[0],
  };
}

export default function BalanceChartPro({
  base = 48213,
  className = "",
  series,
}: BalanceChartProProps) {
  const [frame, setFrame] = useState<Frame>("24H");
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(W);
  const ref = useRef<SVGSVGElement>(null);
  const id = useId();
  const data = useMemo(
    () => series ?? sample(base, frame),
    [series, base, frame],
  );
  const last = data.length - 1;
  const smooth = !series && width / (last || 1) < 2 * stroke;
  const chart = useMemo(
    () => (data.length ? plot(data, smooth) : null),
    [data, smooth],
  );
  const hasData = data.length > 0;
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(svg);
    return () => observer.disconnect();
  }, [hasData]);
  if (!chart)
    return <div className={className}>No balance history available.</div>;
  const { points, path, min, max, up } = chart;
  const hue = up ? "var(--action)" : "var(--chart-down, #c13939)";
  const active = hover === null ? null : points[Math.min(hover, last)];
  const scrub = (x: number) => {
    const rect = ref.current!.getBoundingClientRect();
    if (rect.width)
      setHover(
        Math.max(
          0,
          Math.min(last, Math.round(((x - rect.left) / rect.width) * last)),
        ),
      );
  };
  const ticks = series
    ? points
    : Array.from(
        { length: frame === "1W" ? 4 : 5 },
        (_, i) => points[Math.round((i * last) / (frame === "1W" ? 3 : 4))],
      );
  return (
    <div className={`balance-chart ${styles.chart} ${className}`}>
      <div
        className={styles.focus}
        tabIndex={0}
        role="group"
        aria-label="Balance chart. Use the left and right arrow keys to read values."
        onFocus={() => setHover((h) => h ?? last)}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 1;
          const at = hover ?? last;
          if (e.key === "Escape") return setHover(null);
          const next =
            e.key === "ArrowLeft"
              ? at - step
              : e.key === "ArrowRight"
                ? at + step
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? last
                    : null;
          if (next === null) return;
          e.preventDefault();
          setHover(Math.max(0, Math.min(last, next)));
        }}
      >
        <div className={styles.plot}>
          <svg
            ref={ref}
            viewBox="0 0 640 240"
            className={styles.svg}
            preserveAspectRatio="none"
            role="img"
            aria-label={`Balance from ${points[0].date} to ${points[last].date}, ending at ${usd(points[last].cents)}`}
            onPointerDown={(e) => scrub(e.clientX)}
            onPointerMove={(e) => scrub(e.clientX)}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setHover(null);
            }}
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={hue} stopOpacity=".16" />
                <stop offset="100%" stopColor={hue} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={path + " L640,240 L0,240 Z"} fill={`url(#${id})`} />
            <path
              d={path}
              stroke={hue}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
          </svg>
          {(min === max ? [max] : [max, min]).map((point) => (
            <div
              key={point.x}
              className={styles.extreme}
              style={{
                top: point.y + (point === max ? -21 : 6),
                left: `${(point.x / W) * 100}%`,
                transform: `translateX(-${(point.x / W) * 100}%)`,
              }}
            >
              {usd(point.cents)}
            </div>
          ))}
          {(active || !last) && (
            <div
              aria-hidden
              className={styles.dot}
              style={{
                top: (active ?? max).y,
                left: `${((active ?? max).x / W) * 100}%`,
                background: hue,
                boxShadow: "0 0 0 1.5px var(--balance-card,white)",
              }}
            />
          )}
          {active && (
            <>
              <div
                aria-hidden
                className={styles.crosshair}
                style={{ left: `${(active.x / W) * 100}%` }}
              />
              <div
                role="status"
                className={styles.tooltip}
                style={{
                  top: Math.min(H - 54, Math.max(2, active.y - 22)),
                  left: `clamp(0px, ${(active.x / W) * 100}% + ${active.x < W / 2 ? 14 : -154}px, 100% - 140px)`,
                  width: 140,
                }}
              >
                <div className={styles.amount}>{usd(active.cents)}</div>
                <div className={styles.date}>{active.date}</div>
              </div>
            </>
          )}
        </div>
        <div className={styles.axis}>
          {ticks.map((point, i) => (
            <div key={i}>{point.label}</div>
          ))}
        </div>
      </div>
      {!series && (
        <div role="group" aria-label="Timeframe" className={styles.controls}>
          <div
            aria-hidden
            className={styles.pill}
            style={{
              width: "calc((100% - 20px) / 6)",
              transform: `translateX(calc(${frames.indexOf(frame)} * (100% + 4px)))`,
            }}
          />
          {frames.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === frame}
              onClick={() => {
                setFrame(t);
                setHover(null);
              }}
              className={styles.button}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Demo() {
  return (
    <div className={styles.demo}>
      <BalanceChartPro />
    </div>
  );
}
