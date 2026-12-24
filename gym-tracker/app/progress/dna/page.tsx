import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { liftTrends, restEffect, sleepEffect } from "@/lib/gym-dna";
import { getDnaData } from "@/lib/gym-dna-data";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Gym DNA · Gym Tracker" };

// AC-18 — tìm quy luật trong chính nhật ký tập của người dùng.
// Mọi con số ở đây là TƯƠNG QUAN trong dữ liệu, không phải thí nghiệm có đối chứng.
// Giao diện phải nói đúng mức đó: nêu dữ kiện và cỡ mẫu, không khuyên bảo.
export default function DnaPage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-base font-semibold text-gray-900">Gym DNA</h1>
        <Link href="/progress" className="text-[13px] font-medium text-primary">
          ← Tiến độ
        </Link>
      </div>
      <p className="text-[13px] leading-relaxed text-gray-600">
        Những gì xuất hiện trong nhật ký <b>12 tuần gần đây</b> của chú. Đây là tương quan, không phải thí nghiệm —
        chú không bốc thăm ngẫu nhiên xem hôm nay nghỉ 60 hay 120 giây, nên không kết luận được cái nào{" "}
        <i>làm</i> chú khoẻ hơn.
      </p>

      <Suspense fallback={<div className="h-[400px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Findings />
      </Suspense>
    </main>
  );
}

const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const signed = (v: number) => (v > 0 ? `+${n1(v)}` : n1(v));

async function Findings() {
  await connection();
  const userId = await getCurrentUserId();
  const { sets, sleepByDate } = await getDnaData(userId);

  if (sets.length === 0) {
    return (
      <Empty>
        Chưa có buổi tập nào trong 12 tuần qua. Ghi vài buổi rồi quay lại — phần này cần dữ liệu thật mới nói được gì.
      </Empty>
    );
  }

  const rest = restEffect(sets);
  const sleep = sleepEffect(sets, sleepByDate);
  const trends = liftTrends(sets);
  const rising = trends.filter((t) => t.status === "tăng");
  const stalled = trends.filter((t) => t.status !== "tăng");

  const nothing = !rest && !sleep && trends.length === 0;

  return (
    <div className="space-y-4">
      <p className="text-[12px] text-gray-500">
        Dựa trên {sets.length.toLocaleString("vi-VN")} set tạ đã ghi.
      </p>

      {nothing && (
        <Empty>
          Chưa đủ dữ liệu để nói chắc điều gì. Cần ít nhất 4 tuần ghi đều, có thời gian nghỉ và mức gắng sức (RPE)
          thì các phần dưới mới hiện.
        </Empty>
      )}

      {/* --- Bài nào đang lên, bài nào đứng --- */}
      {trends.length > 0 && (
        <Card title="Bài nào đang lên">
          {rising.length > 0 ? (
            <ul className="space-y-1.5">
              {rising.slice(0, 5).map((t) => (
                <li key={t.slug} className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className="min-w-0 truncate text-gray-900">{t.name}</span>
                  <span className="shrink-0 tabular-nums font-medium text-success">
                    +{n1(t.kgPerWeek)} kg/tuần
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-gray-700">Không bài nào đang tăng rõ rệt trong 12 tuần qua.</p>
          )}

          {stalled.length > 0 && (
            <div className="mt-3 border-t border-gray-100 pt-3">
              <p className="mb-1.5 text-[13px] font-medium text-gray-700">Đứng yên hoặc đang tụt</p>
              <ul className="space-y-1.5">
                {stalled.slice(0, 5).map((t) => (
                  <li key={t.slug} className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span className="min-w-0 truncate text-gray-900">{t.name}</span>
                    <span className={`shrink-0 tabular-nums ${t.status === "giảm" ? "text-warning" : "text-gray-500"}`}>
                      {signed(t.kgPerWeek)} kg/tuần
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Note>
            Tính trên mức 1RM ước tính tốt nhất mỗi tuần (công thức Epley, chỉ dùng set ≤ 12 rep). Cần ít nhất 4
            tuần có dữ liệu thì một bài mới được tính. Đứng yên vài tuần là chuyện bình thường, không phải lỗi.
          </Note>
        </Card>
      )}

      {/* --- Nghỉ bao lâu thì set sau giữ được rep --- */}
      {rest && (
        <Card title="Nghỉ lâu hơn có giữ được rep không">
          <p className="text-[14px] leading-relaxed text-gray-700">
            So hai set liên tiếp <b>cùng một bài, cùng mức tạ</b>:
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-3">
            <Stat label={`Nghỉ dưới ${rest.cutSec}s`} value={`${signed(rest.shortMeanDelta)} rep`} sub={`${rest.shortN} cặp set`} />
            <Stat label={`Nghỉ từ ${rest.cutSec}s`} value={`${signed(rest.longMeanDelta)} rep`} sub={`${rest.longN} cặp set`} />
          </dl>
          <Note>
            Mốc {rest.cutSec} giây là trung vị của chính chú, không phải con số khuyến nghị. Set càng về sau càng
            mệt nên cả hai nhóm đều âm là bình thường — chỗ đáng xem là chênh lệch giữa hai cột.
          </Note>
        </Card>
      )}

      {/* --- Ngủ ít thì cùng mức tạ thấy nặng hơn không --- */}
      {sleep && (
        <Card title="Ngủ ít thì tạ có nặng hơn không">
          <p className="text-[14px] leading-relaxed text-gray-700">
            Mức gắng sức tự chấm (RPE) trên <b>cùng bài, cùng mức tạ</b>:
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-3">
            <Stat
              label={`Ngủ dưới ${Math.round(sleep.thresholdMin / 60)} giờ`}
              value={n1(sleep.shortSleepRpe)}
              sub={`${sleep.shortN} set`}
            />
            <Stat label="Ngủ đủ hơn" value={n1(sleep.normalSleepRpe)} sub={`${sleep.normalN} set`} />
          </dl>
          <Note>
            RPE là số chú tự chấm, nó đo cảm giác chứ không đo cơ thể. Chỉ đếm những mức tạ xuất hiện ở cả hai
            nhóm, để không so nhầm bài nặng với bài nhẹ.
          </Note>
        </Card>
      )}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-100 bg-white p-4">
      <h2 className="mb-2 text-sm font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-md bg-gray-50 px-3 py-2">
      <dt className="text-[12px] text-gray-600">{label}</dt>
      <dd className="text-[17px] font-semibold tabular-nums text-gray-900">{value}</dd>
      <dd className="text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 border-t border-gray-100 pt-2 text-[12px] leading-relaxed text-gray-500">{children}</p>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-100 bg-white p-4">
      <p className="text-[14px] leading-relaxed text-gray-700">{children}</p>
    </section>
  );
}
