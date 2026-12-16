// Trang tạm — kiểm tra design tokens. Sẽ thay bằng Home screen (AC-1).
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

async function getCounts() {
  await connection(); // đọc DB lúc request, không prerender lúc build
  try {
    const [exercises, templates] = await Promise.all([
      prisma.exerciseLibrary.count(),
      prisma.workoutPlanTemplate.count(),
    ]);
    return { exercises, templates, error: null as string | null };
  } catch (e) {
    return { exercises: 0, templates: 0, error: (e as Error).message.split("\n")[0] };
  }
}

async function DbStatus() {
  const { exercises, templates, error } = await getCounts();
  return error ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger">
      Chưa kết nối: {error}
    </span>
  ) : (
    <p className="text-sm text-gray-800">
      {exercises} bài tập · {templates} template
    </p>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-[430px] space-y-4 p-4">
      <h1 className="text-base font-semibold text-gray-900">Gym Tracker — setup check</h1>

      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">Database</h2>
        <Suspense fallback={<p className="text-sm text-gray-500">Đang kiểm tra…</p>}>
          <DbStatus />
        </Suspense>
      </section>

      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">Form</h2>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-gray-700">Số kg</label>
          <input
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-primary-400 focus:outline-none"
            inputMode="decimal"
            defaultValue="60"
          />
        </div>
        <div className="flex gap-2">
          <button className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-400 active:bg-primary-600">
            Hoàn thành set
          </button>
          <button className="min-h-11 rounded-md border border-primary px-4 py-2 text-sm font-medium text-primary">
            Bỏ qua
          </button>
        </div>
      </section>

      <section className="flex flex-wrap gap-2 rounded-lg border border-gray-100 bg-white p-4">
        <span className="inline-flex items-center rounded-full bg-success-bg px-2 py-0.5 text-xs font-medium text-success">PR mới</span>
        <span className="inline-flex items-center rounded-full bg-info-bg px-2 py-0.5 text-xs font-medium text-info">Rest day</span>
        <span className="inline-flex items-center rounded-full bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning">Giảm tạ</span>
        <span className="inline-flex items-center rounded-full bg-pending-bg px-2 py-0.5 text-xs font-medium text-pending">Chưa log</span>
        <span className="inline-flex items-center rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger">Bỏ lỡ</span>
      </section>
    </main>
  );
}
