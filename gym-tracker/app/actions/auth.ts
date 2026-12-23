"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Tạo / cập nhật bản ghi `User` từ tài khoản Supabase.
 * Gọi một lần sau khi đăng nhập thành công (route callback), không gọi mỗi request.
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
