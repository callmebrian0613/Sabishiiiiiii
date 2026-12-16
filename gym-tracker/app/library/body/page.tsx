import type { Metadata } from "next";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { BodyPicker } from "@/components/body/body-picker";
import { getBodyPickerData } from "@/lib/body-picker-data";

export const metadata: Metadata = { title: "Chọn theo nhóm cơ · Gym Tracker" };

// AC-4: SVG body → tap nhóm cơ → danh sách bài; nút Cardio riêng
export default function BodyPickerPage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-3 px-4 pt-2">
      <BackButton fallback="/library" label="Thư viện" />
      <h1 className="text-base font-semibold text-gray-900">Chọn theo nhóm cơ</h1>
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <PickerWithData />
      </Suspense>
    </main>
  );
}

async function PickerWithData() {
  return <BodyPicker data={await getBodyPickerData()} />;
}
