import { Chip } from "@/components/chip";

/** Placeholder cho các tab chưa build (History — AC-8, Me — body metrics). */
export function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <h1 className="text-base font-semibold text-gray-900">{title}</h1>
      <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <Chip tone="pending">Sắp có</Chip>
        <p className="text-sm text-gray-700">{note}</p>
      </div>
    </main>
  );
}
