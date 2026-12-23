"use server";

import { TargetKind } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentForKind } from "@/lib/targets-data";
import { getCurrentUserId } from "@/lib/user";

export type TargetFormState = { error?: string; ok?: boolean } | null;

const LIMITS: Record<TargetKind, { min: number; max: number; label: string; int: boolean }> = {
  WEIGHT: { min: 20, max: 300, label: "Cân nặng đích (kg)", int: false },
  LIFT: { min: 1, max: 500, label: "Mức tạ đích (kg)", int: false },
  SESSIONS_PER_WEEK: { min: 1, max: 14, label: "Số buổi mỗi tuần", int: true },
};

function refresh() {
  revalidatePath("/progress");
  revalidatePath("/");
}

function num(fd: FormData, key: string) {
  const raw = String(fd.get(key) ?? "").trim().replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

export async function createTarget(_prev: TargetFormState, fd: FormData): Promise<TargetFormState> {
  const userId = await getCurrentUserId();

  const kindRaw = String(fd.get("kind") ?? "");
  if (!Object.values(TargetKind).includes(kindRaw as TargetKind)) return { error: "Chọn loại mục tiêu" };
  const kind = kindRaw as TargetKind;
  const limit = LIMITS[kind];

  const value = num(fd, "value");
  if (value == null || Number.isNaN(value) || value < limit.min || value > limit.max) {
    return { error: `${limit.label} phải từ ${limit.min} đến ${limit.max}` };
  }
  if (limit.int && !Number.isInteger(value)) return { error: `${limit.label} phải là số nguyên` };

  // Mốc bắt đầu quyết định HƯỚNG của mục tiêu (tăng hay giảm) nên lấy số thật, không để người dùng tự gõ
  let libraryId: string | null = null;
  let startValue: number | null = null;

  if (kind === "LIFT") {
    const slug = String(fd.get("librarySlug") ?? "");
    if (!slug) return { error: "Chọn bài tập" };
    const lib = await prisma.exerciseLibrary.findUnique({ where: { slug }, select: { id: true } });
    if (!lib) return { error: "Không tìm thấy bài tập" };
    libraryId = lib.id;
    startValue = await getCurrentForKind(userId, kind, slug);
    if (startValue == null) return { error: "Chưa có buổi tập nào với bài này — tập vài buổi rồi hãy đặt mục tiêu" };
  } else if (kind === "WEIGHT") {
    startValue = await getCurrentForKind(userId, kind);
    if (startValue == null) return { error: "Chưa ghi cân nặng lần nào — vào tab Tôi ghi cân trước đã" };
    if (Math.abs(startValue - value) < 0.1) return { error: "Mục tiêu đang bằng cân nặng hiện tại" };
  }

  const deadlineRaw = String(fd.get("deadline") ?? "").trim();
  let deadline: Date | null = null;
  if (deadlineRaw) {
    const m = deadlineRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { error: "Hạn không hợp lệ" };
    deadline = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    const now = new Date();
    if (deadline.getTime() <= Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) {
      return { error: "Hạn phải là ngày trong tương lai" };
    }
  }

  // Mỗi loại chỉ giữ 1 mục tiêu đang theo đuổi (riêng LIFT thì mỗi bài 1 cái)
  await prisma.target.deleteMany({ where: { userId, kind, ...(kind === "LIFT" ? { libraryId } : {}) } });
  await prisma.target.create({
    data: { userId, kind, value, startValue, libraryId, deadline: kind === "SESSIONS_PER_WEEK" ? null : deadline },
  });

  refresh();
  return { ok: true };
}

export async function deleteTarget(id: string) {
  const userId = await getCurrentUserId();
  await prisma.target.deleteMany({ where: { id, userId } }); // deleteMany + userId = vừa xoá vừa kiểm tra quyền
  refresh();
}
