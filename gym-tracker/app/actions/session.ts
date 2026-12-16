"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { todayDateOnly } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export type LogSetInput = {
  sessionId: string;
  librarySlug: string;
  weightKg?: number | null;
  reps?: number | null;
  rpe?: number | null;
  durationSec?: number | null;
};

export type LogSetResult = { ok: true; setId: string; setNumber: number } | { ok: false; error: string };

function refresh(sessionId: string) {
  revalidatePath(`/session/${sessionId}`);
  revalidatePath("/");
}

/** Session phải của user hiện tại. */
async function ownedSession(id: string) {
  const s = await prisma.workoutSession.findUnique({ where: { id } });
  if (!s || s.userId !== CURRENT_USER_ID) throw new Error("Không tìm thấy buổi tập");
  return s;
}

async function ownedSet(id: string) {
  const set = await prisma.sessionSet.findUnique({ where: { id }, include: { session: true } });
  if (!set || set.session.userId !== CURRENT_USER_ID) throw new Error("Không tìm thấy set");
  return set;
}

/** Số hữu hạn trong [min,max] hoặc null; ngoài khoảng → lỗi tiếng Việt. */
function check(v: unknown, min: number, max: number, label: string, int = true): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
    throw new InputError(int ? `${label} phải là số nguyên từ ${min} đến ${max}` : `${label} phải từ ${min} đến ${max}`);
  }
  return n;
}
class InputError extends Error {}

/** Bắt đầu (hoặc tiếp tục) buổi tập hôm nay cho 1 ngày trong plan. */
export async function startSession(planDayId: string) {
  const day = await prisma.planDay.findUnique({ where: { id: planDayId }, include: { plan: true } });
  if (!day || day.plan.userId !== CURRENT_USER_ID) throw new Error("Không tìm thấy ngày tập");

  const date = todayDateOnly();
  const open = await prisma.workoutSession.findFirst({
    where: { userId: CURRENT_USER_ID, planDayId, date, endedAt: null },
    orderBy: { createdAt: "desc" },
  });
  const session =
    open ??
    (await prisma.workoutSession.create({
      data: { userId: CURRENT_USER_ID, planDayId, date, startedAt: new Date() },
    }));

  revalidatePath("/");
  redirect(`/session/${session.id}`);
}

/** Ghi 1 set. Trả kết quả thay vì throw để client hiện lỗi ngay dưới ô nhập. */
export async function logSet(input: LogSetInput): Promise<LogSetResult> {
  const session = await ownedSession(input.sessionId);
  if (session.endedAt) return { ok: false, error: "Buổi tập đã kết thúc" };

  const lib = await prisma.exerciseLibrary.findUnique({ where: { slug: input.librarySlug }, select: { id: true } });
  if (!lib) return { ok: false, error: "Không tìm thấy bài tập" };

  let data;
  try {
    data = {
      weightKg: check(input.weightKg, 0, 500, "Kg", false),
      reps: check(input.reps, 0, 200, "Reps"),
      rpe: check(input.rpe, 1, 10, "RPE"),
      durationSec: check(input.durationSec, 1, 7200, "Thời gian"),
    };
  } catch (e) {
    if (e instanceof InputError) return { ok: false, error: e.message };
    throw e;
  }
  if (data.reps == null && data.durationSec == null) return { ok: false, error: "Nhập số reps (hoặc số giây)" };

  const created = await prisma.$transaction(async (tx) => {
    const n = await tx.sessionSet.count({ where: { sessionId: session.id, libraryId: lib.id } });
    return tx.sessionSet.create({
      data: { sessionId: session.id, libraryId: lib.id, setNumber: n + 1, completedAt: new Date(), ...data },
    });
  });

  refresh(session.id);
  return { ok: true, setId: created.id, setNumber: created.setNumber };
}

/** Thời gian nghỉ thực tế sau 1 set (khi đồng hồ nghỉ đóng). */
export async function recordRest(setId: string, seconds: number) {
  const set = await ownedSet(setId);
  const s = Math.round(Number(seconds));
  if (!Number.isFinite(s) || s < 0) return;
  await prisma.sessionSet.update({ where: { id: set.id }, data: { restSec: Math.min(s, 1800) } });
}

/** Xóa 1 set (nhập nhầm) và đánh số lại các set cùng bài. */
export async function deleteSet(setId: string) {
  const set = await ownedSet(setId);
  if (set.session.endedAt) throw new Error("Buổi tập đã kết thúc");
  await prisma.$transaction(async (tx) => {
    await tx.sessionSet.delete({ where: { id: set.id } });
    const rest = await tx.sessionSet.findMany({
      where: { sessionId: set.sessionId, libraryId: set.libraryId },
      orderBy: { setNumber: "asc" },
    });
    for (const [i, s] of rest.entries()) {
      if (s.setNumber !== i + 1) await tx.sessionSet.update({ where: { id: s.id }, data: { setNumber: i + 1 } });
    }
  });
  refresh(set.sessionId);
}

/** Kết thúc buổi tập. Chưa ghi set nào → hủy buổi (xóa) và về Home. */
export async function finishSession(sessionId: string) {
  const session = await ownedSession(sessionId);
  const sets = await prisma.sessionSet.count({ where: { sessionId } });
  if (sets === 0) {
    await prisma.workoutSession.delete({ where: { id: session.id } });
    revalidatePath("/");
    redirect("/");
  }
  if (!session.endedAt) {
    await prisma.workoutSession.update({ where: { id: session.id }, data: { endedAt: new Date() } });
  }
  refresh(session.id);
  redirect(`/session/${session.id}`);
}
