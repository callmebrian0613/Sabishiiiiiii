"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string } | null;

/** Chỉ cho quay về đường dẫn nội bộ — chặn chuyển hướng sang domain ngoài. */
function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

/** Supabase trả lỗi tiếng Anh — đổi sang câu người dùng hiểu được. */
function viError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email hoặc mật khẩu không đúng";
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "Email này đã có tài khoản — chuyển sang Đăng nhập";
  }
  if (m.includes("password should be at least")) return "Mật khẩu quá ngắn";
  if (m.includes("invalid") && m.includes("email")) return "Email không hợp lệ";
  if (m.includes("rate limit") || m.includes("too many")) return "Thử lại sau vài phút";
  return message;
}

export async function signInAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Nhập email và mật khẩu" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: viError(error.message) };

  await ensureUserRecord();
  redirect(safeNext(fd.get("next"))); // redirect ném lỗi điều hướng — không bọc trong try/catch
}

export async function signUpAction(_prev: AuthFormState, fd: FormData): Promise<AuthFormState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const name = String(fd.get("name") ?? "").trim();
  if (!email || !password) return { error: "Nhập email và mật khẩu" };
  if (password.length < 8) return { error: "Mật khẩu cần ít nhất 8 ký tự" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: name ? { full_name: name } : undefined },
  });
  if (error) return { error: viError(error.message) };

  // Không có phiên = Supabase đang bắt xác nhận email, mà app chưa nối dịch vụ gửi mail.
  if (!data.session) {
    return {
      error:
        "Tài khoản đã tạo nhưng Supabase đang yêu cầu xác nhận email. " +
        "Vào Supabase → Authentication → Providers → Email và tắt “Confirm email”, rồi đăng nhập lại.",
    };
  }

  await ensureUserRecord();
  redirect(safeNext(fd.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Tạo / cập nhật bản ghi `User` từ tài khoản Supabase.
 * Gọi sau khi đăng nhập thành công, không gọi mỗi request.
 */
export async function ensureUserRecord() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  const u = data.user;
  if (error || !u) return;

  const meta = (u.user_metadata ?? {}) as { full_name?: string; name?: string; avatar_url?: string };
  const name = meta.full_name ?? meta.name ?? u.email?.split("@")[0] ?? "Bạn";
  const email = u.email ?? null;
  const avatarUrl = meta.avatar_url ?? null;

  await prisma.user.upsert({
    where: { id: u.id },
    update: { email, avatarUrl },
    create: { id: u.id, email, avatarUrl, name },
  });
}
