"use client";

import { useEffect, useRef, useState } from "react";

type Bar = { start: string; kg: number }; // start = "YYYY-MM-DD" (Thứ 2 của tuần, hoặc ngày 1 của tháng)

const H = 180;
const PAD = { top: 22, right: 8, bottom: 24, left: 34 };

const fmtLabel = (start: string, bucket: "week" | "month") => {
  const d = new Date(`${start}T00:00:00Z`);
  return bucket === "month" ? `T${d.getUTCMonth() + 1}` : `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};
const fmtLong = (start: string, bucket: "week" | "month") => {
  const d = new Date(`${start}T00:00:00Z`);
  return bucket === "month" ? `Tháng ${d.getUTCMonth() + 1}/${d.getUTCFullYear()}` : `Tuần từ ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};
const fmtTon = (kg: number) =>
  kg >= 1000 ? `${(kg / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tấn` : `${kg.toLocaleString("vi-VN")} kg`;

/** Vạch trục Y tròn số theo tấn: 0 / 5 / 10 / 15… */
function niceMax(max: number) {
  const steps = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  const step = steps.find((s) => max / s <= 4) ?? 200000;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, ticks };
}

/**
 * Khối lượng tạ theo tuần (hoặc tháng) — 1 chuỗi, 1 màu; cột ≤ 24px, đầu bo 4px, chân vuông;
 * chỉ ghi số trên cột mới nhất; tooltip khi chạm / rê / phím ←→; có bảng dữ liệu để đọc không cần tooltip.
 */
export function VolumeBars({ series, bucket }: { series: Bar[]; bucket: "week" | "month" }) {
  const [width, setWidth] = useState(340);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const max = Math.max(...series.map((b) => b.kg), 0);
  const { top, ticks } = niceMax(max);
  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(series.length, 1);
  const barW = Math.min(24, slot * 0.6);
  const sy = (kg: number) => PAD.top + plotH - (kg / top) * plotH;
  const cx = (i: number) => PAD.left + slot * i + slot / 2;
  const labelEvery = Math.ceil(series.length / 6); // tối đa ~6 nhãn trục X
  const lastIdx = series.length - 1;

  /** Cột: đầu bo 4px, chân vuông (vẽ bằng path). */
  const barPath = (i: number, kg: number) => {
    const x = cx(i) - barW / 2;
    const y = sy(kg);
    const h = PAD.top + plotH - y;
    if (h <= 0) return "";
    const r = Math.min(4, h, barW / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + barW - r}Q${x + barW},${y} ${x + barW},${y + r}V${y + h}Z`;
  };

  const h = hover != null ? series[hover] : null;

  return (
    <div className="space-y-2">
      <div ref={boxRef} className="relative touch-pan-y select-none">
        <svg
          width={width}
          height={H}
          role="img"
          tabIndex={0}
          aria-label={`Biểu đồ khối lượng tạ theo ${bucket === "month" ? "tháng" : "tuần"}, ${series.length} cột, gần nhất ${fmtTon(series[lastIdx]?.kg ?? 0)}. Dùng phím mũi tên để xem từng cột.`}
          className="block outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          onPointerMove={(e) => {
            const px = e.clientX - boxRef.current!.getBoundingClientRect().left;
            setHover(Math.min(lastIdx, Math.max(0, Math.floor((px - PAD.left) / slot))));
          }}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            setHover((i) => {
              const cur = i ?? (e.key === "ArrowLeft" ? series.length : -1);
              return Math.min(lastIdx, Math.max(0, cur + (e.key === "ArrowRight" ? 1 : -1)));
            });
          }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? "var(--gray-300)" : "var(--gray-100)"} strokeWidth={1} />
              <text x={PAD.left - 6} y={sy(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--gray-500)">
                {t === 0 ? "0" : t >= 1000 ? `${t / 1000}t` : t}
              </text>
            </g>
          ))}

          {series.map((b, i) => (
            <g key={b.start}>
              {/* cột đang dò sáng hơn để thấy phản hồi */}
              <path d={barPath(i, b.kg)} fill="var(--primary-500)" fillOpacity={hover == null || hover === i ? 1 : 0.45} />
              {(i % labelEvery === 0 || i === lastIdx) && (i === lastIdx || lastIdx - i >= labelEvery) && (
                <text x={cx(i)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--gray-500)">
                  {fmtLabel(b.start, bucket)}
                </text>
              )}
            </g>
          ))}

          {/* Chỉ ghi số trên cột mới nhất */}
          {series[lastIdx] && series[lastIdx].kg > 0 && (
            <text x={cx(lastIdx)} y={sy(series[lastIdx].kg) - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--gray-900)">
              {fmtTon(series[lastIdx].kg)}
            </text>
          )}
        </svg>

        {h && hover != null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 rounded-md border border-gray-100 bg-white px-2.5 py-1.5 shadow-md"
            style={{ left: Math.min(Math.max(cx(hover) - 64, 0), width - 128), width: 128 }}
          >
            <p className="text-sm font-semibold text-gray-900">{fmtTon(h.kg)}</p>
            <p className="text-[11px] text-gray-600">{fmtLong(h.start, bucket)}</p>
          </div>
        )}
      </div>

      <details className="text-[13px]">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">Xem dạng bảng</summary>
        <table className="w-full">
          <tbody className="tabular-nums">
            {[...series].reverse().map((b) => (
              <tr key={b.start} className="border-t border-gray-50">
                <td className="py-1.5 text-gray-700">{fmtLong(b.start, bucket)}</td>
                <td className="py-1.5 text-right text-gray-900">{b.kg ? fmtTon(b.kg) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
