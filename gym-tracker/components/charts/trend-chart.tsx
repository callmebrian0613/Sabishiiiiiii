"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/** date = "YYYY-MM-DD", sắp xếp tăng dần; note = dòng phụ trong tooltip (vd "80kg × 5") */
export type TrendPoint = { date: string; value: number; note?: string };

const RANGES = [
  { key: "30", label: "30 ngày", days: 30 },
  { key: "90", label: "90 ngày", days: 90 },
  { key: "all", label: "Tất cả", days: Infinity },
] as const;

const H = 200;
const PAD = { top: 14, right: 52, bottom: 26, left: 36 };
const DAY = 86400000;

const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const fmtDay = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};


/** Bước vạch trục Y "tròn" (0.5 / 1 / 2 / 5 / 10 / 20 / 50) sao cho có ~3-5 vạch. */
function niceTicks(min: number, max: number) {
  const span = Math.max(max - min, 1);
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => span / s <= 4) ?? 200;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 10) / 10);
  return { lo, hi: hi === lo ? lo + step : hi, ticks };
}

/**
 * Biểu đồ đường theo thời gian (cân nặng, 1RM ước tính…) — 1 chuỗi (không cần chú giải, tiêu đề đã nói),
 * đường 2px + vùng tô 10%, chấm cuối có viền 2px màu nền, nhãn giá trị ở cuối,
 * lưới mảnh nhạt, đường dọc dò + tooltip (chuột, chạm, bàn phím ← →).
 */
export function TrendChart({
  title,
  points,
  today,
  unit,
  decimals = 1,
  defaultRange = "30",
  bare = false,
}: {
  title: string;
  points: TrendPoint[];
  today: string;
  unit: string;
  decimals?: number;
  defaultRange?: (typeof RANGES)[number]["key"];
  /** Nhúng trong thẻ khác: không khung, không tiêu đề, không dòng tóm tắt (thẻ cha đã có) */
  bare?: boolean;
}) {
  const fmt = (v: number) => `${v.toLocaleString("vi-VN", { maximumFractionDigits: decimals })} ${unit}`;
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>(defaultRange);
  const [width, setWidth] = useState(340);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);


  const todayMs = toMs(today);
  const days = RANGES.find((r) => r.key === range)!.days;
  const data = useMemo(
    () => points.filter((p) => todayMs - toMs(p.date) <= days * DAY).map((p) => ({ ms: toMs(p.date), v: p.value, note: p.note })),
    [points, todayMs, days],
  );
  const hasChart = data.length >= 2;

  // Đo chiều rộng thật → chữ trên trục không bị co giãn như khi dùng viewBox co dãn.
  // Gắn lại khi khung biểu đồ xuất hiện (khoảng ít dữ liệu → chưa có khung).
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasChart]);

  const header = (
    <div className={`flex items-center gap-2 ${bare ? "justify-end" : "justify-between"}`}>
      {!bare && <h2 className="text-sm font-semibold text-gray-900">{title}</h2>}
      <div role="radiogroup" aria-label="Khoảng thời gian" className="flex rounded-md bg-gray-100 p-0.5">
        {RANGES.map((r) => (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={range === r.key}
            onClick={() => {
              setRange(r.key);
              setHover(null);
            }}
            className={`min-h-9 rounded px-2.5 text-[13px] font-medium ${
              range === r.key ? "bg-white text-primary shadow-sm" : "text-gray-600"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!hasChart) {
    return (
      <section className={bare ? "space-y-3" : "space-y-3 rounded-lg border border-gray-100 bg-white p-4"}>
        {header}
        <p className="py-8 text-center text-sm text-gray-600">
          {points.length < 2 ? "Cần ít nhất 2 lần ghi để vẽ biểu đồ." : "Chưa đủ dữ liệu trong khoảng này — thử “Tất cả”."}
        </p>
      </section>
    );
  }

  // Thang đo
  const vals = data.map((d) => d.v);
  const { lo, hi, ticks } = niceTicks(Math.min(...vals), Math.max(...vals));
  const x0 = data[0].ms;
  const x1 = Math.max(data.at(-1)!.ms, x0 + DAY);
  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const sx = (ms: number) => PAD.left + ((ms - x0) / (x1 - x0)) * plotW;
  const sy = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * plotH;

  const line = data.map((d, i) => `${i ? "L" : "M"}${sx(d.ms).toFixed(1)},${sy(d.v).toFixed(1)}`).join("");
  const area = `${line}L${sx(data.at(-1)!.ms).toFixed(1)},${PAD.top + plotH}L${sx(x0).toFixed(1)},${PAD.top + plotH}Z`;
  const xTicks = [x0, x0 + (x1 - x0) / 2, x1];
  const last = data.at(-1)!;
  const first = data[0];
  const h = hover != null ? data[hover] : null;

  function nearest(clientX: number) {
    const rect = boxRef.current!.getBoundingClientRect();
    const px = clientX - rect.left;
    let best = 0;
    for (let i = 1; i < data.length; i++) {
      if (Math.abs(sx(data[i].ms) - px) < Math.abs(sx(data[best].ms) - px)) best = i;
    }
    setHover(best);
  }

  const change = last.v - first.v;

  return (
    <section className={bare ? "space-y-2" : "space-y-3 rounded-lg border border-gray-100 bg-white p-4"}>
      {header}
      <p className={bare ? "sr-only" : "text-[13px] text-gray-600"}>
        {fmtDay(first.ms)} → {fmtDay(last.ms)}:{" "}
        <span className="font-semibold text-gray-900">
          {change > 0 ? "+" : ""}
          {fmt(change)}
        </span>
      </p>

      <div ref={boxRef} className="relative touch-pan-y select-none">
        <svg
          width={width}
          height={H}
          role="img"
          tabIndex={0}
          aria-label={`Biểu đồ ${title.toLowerCase()}: ${data.length} điểm, từ ${fmt(first.v)} ngày ${fmtDay(first.ms)} đến ${fmt(last.v)} ngày ${fmtDay(last.ms)}. Dùng phím mũi tên để xem từng điểm.`}
          className="block outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          onPointerMove={(e) => nearest(e.clientX)}
          onPointerDown={(e) => nearest(e.clientX)}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              setHover((i) => {
                const cur = i ?? (e.key === "ArrowLeft" ? data.length : -1);
                return Math.min(data.length - 1, Math.max(0, cur + (e.key === "ArrowRight" ? 1 : -1)));
              });
            }
          }}
        >
          {/* Lưới ngang + nhãn trục Y — mảnh, nhạt, nét liền */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={sy(t)} y2={sy(t)} stroke="var(--gray-100)" strokeWidth={1} />
              <text x={PAD.left - 6} y={sy(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--gray-500)" className="tabular-nums">
                {t.toLocaleString("vi-VN")}
              </text>
            </g>
          ))}
          {/* Nhãn trục X */}
          {xTicks.map((t, i) => (
            <text
              key={i}
              x={sx(t)}
              y={H - 6}
              textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}
              fontSize={11}
              fill="var(--gray-500)"
            >
              {fmtDay(t)}
            </text>
          ))}

          <path d={area} fill="var(--primary-500)" fillOpacity={0.1} />
          <path d={line} fill="none" stroke="var(--primary-500)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* Chấm cuối + nhãn giá trị (chỉ nhãn điểm cuối, không ghi số trên mọi điểm) */}
          <circle cx={sx(last.ms)} cy={sy(last.v)} r={4} fill="var(--primary-500)" stroke="#fff" strokeWidth={2} />
          <text x={sx(last.ms) + 8} y={sy(last.v)} dy="0.32em" fontSize={12} fontWeight={600} fill="var(--gray-900)">
            {last.v.toLocaleString("vi-VN", { maximumFractionDigits: decimals })}
          </text>

          {/* Đường dò */}
          {h && (
            <g aria-hidden>
              <line x1={sx(h.ms)} x2={sx(h.ms)} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--gray-300)" strokeWidth={1} />
              <circle cx={sx(h.ms)} cy={sy(h.v)} r={5} fill="var(--primary-500)" stroke="#fff" strokeWidth={2} />
            </g>
          )}
        </svg>

        {h && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 rounded-md border border-gray-100 bg-white px-2.5 py-1.5 shadow-md"
            style={{
              left: Math.min(Math.max(sx(h.ms) - 60, 0), width - 120),
              width: 120,
            }}
          >
            <p className="text-sm font-semibold text-gray-900">{fmt(h.v)}</p>
            {h.note && <p className="text-[11px] text-gray-700">{h.note}</p>}
            <p className="text-[11px] text-gray-600">
              {new Date(h.ms).toLocaleDateString("vi-VN", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
