"use client";

import { useActionState, useState } from "react";
import { signInAction, signUpAction, type AuthFormState } from "@/app/actions/auth";

/** Chọn action theo ô `mode` trong form — đọc từ FormData nên luôn đúng với nút người dùng vừa bấm. */
async function authAction(prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  return fd.get("mode") === "signup" ? signUpAction(prev, fd) : signInAction(prev, fd);
}

const INPUT =
  "min-h-12 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-900 focus:border-primary-400 focus:outline-none";

export function EmailPasswordForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [state, formAction, pending] = useActionState(authAction, null);
  const signup = mode === "signup";

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Đăng nhập hoặc tạo tài khoản" className="grid grid-cols-2 rounded-lg bg-gray-100 p-1">
        {(
          [
            ["signin", "Đăng nhập"],
            ["signup", "Tạo tài khoản"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={mode === v}
            onClick={() => setMode(v)}
            className={`min-h-11 rounded-md text-sm font-medium ${
              mode === v ? "bg-white text-primary shadow-sm" : "text-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form action={formAction} className="space-y-3">
        <input type="hidden" name="mode" value={mode} />
        {next && <input type="hidden" name="next" value={next} />}

        {signup && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-[13px] font-medium text-gray-700">
              Tên hiển thị
            </label>
            <input id="auth-name" name="name" autoComplete="name" className={INPUT} />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            className={INPUT}
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Mật khẩu
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            className={INPUT}
          />
          {signup && <p className="mt-1 text-[11px] text-gray-500">Ít nhất 8 ký tự</p>}
        </div>

        {state?.error && (
          <p className="rounded-md bg-danger-bg px-3 py-2 text-[13px] leading-relaxed text-danger">{state.error}</p>
        )}

        {/* Không phải lỗi — tài khoản đã tạo, chỉ còn một việc cần làm */}
        {state?.notice && (
          <p className="rounded-md bg-info-bg px-3 py-2 text-[13px] leading-relaxed text-info">{state.notice}</p>
        )}

        <button
          disabled={pending}
          className="min-h-12 w-full rounded-md bg-primary text-sm font-semibold text-white active:bg-primary-600 disabled:bg-primary-200"
        >
          {pending ? "Đang xử lý…" : signup ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      {/* Chưa làm chức năng quên mật khẩu. Nói đúng thứ người dùng cần biết và cần làm —
          tên dịch vụ, bảng điều khiển quản trị là chuyện bên trong, không phải việc của họ. */}
      <p className="text-center text-[11px] leading-relaxed text-gray-500">
        Chưa có chức năng đặt lại mật khẩu.
        <br />
        Quên mật khẩu thì nhắn cho người tạo app giúp bạn.
      </p>
    </div>
  );
}
