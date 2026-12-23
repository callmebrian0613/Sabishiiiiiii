import Link from "next/link";

export const metadata = { title: "Đăng nhập không thành công · Gym Tracker" };

export default function AuthCodeErrorPage() {
  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-[480px] flex-col justify-center px-4">
      <div className="space-y-3 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <h1 className="text-base font-semibold text-gray-900">Đăng nhập không thành công</h1>
        <p className="text-sm text-gray-700">
          Liên kết đăng nhập đã hết hạn hoặc bị dùng lại. Thử đăng nhập lại một lần nữa.
        </p>
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-white"
        >
          Quay lại đăng nhập
        </Link>
      </div>
    </main>
  );
}
