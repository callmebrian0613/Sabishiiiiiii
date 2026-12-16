import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-[480px] px-4 pt-6">
      <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <h1 className="text-base font-semibold text-gray-900">Không tìm thấy trang</h1>
        <p className="text-sm text-gray-700">Link này không tồn tại hoặc đã cũ.</p>
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
