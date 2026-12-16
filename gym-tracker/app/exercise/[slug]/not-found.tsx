import Link from "next/link";

export default function ExerciseNotFound() {
  return (
    <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
      <h1 className="text-base font-semibold text-gray-900">Không tìm thấy bài tập</h1>
      <p className="text-sm text-gray-700">Bài tập này không có trong thư viện, hoặc link đã cũ.</p>
      <Link href="/library" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
        Về thư viện bài tập
      </Link>
    </div>
  );
}
