"use server";

import type { Equipment } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { paceSecPerKm } from "@/lib/format";
import { todayDateOnly } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export type LogSetInput = {
  sessionId: string;
  librarySlug: string;
  weightKg?: number | null;
  reps?: number | null;
  rpe?: number | null;
  durationSec?: number | null;
  // Cardio (AC-7)
  distanceKm?: number | null;
  avgHeartRate?: number | null;
  maxHeartRate?: number | null;
  caloriesBurned?: number | null;
  incline?: number | null;
  resistanceLevel?: number | null;
};

export type LogSetResult = { ok: true; setId: string; setNumber: number } | { ok: false; error: string };

const RESISTANCE_EQUIPMENT: Equipment[] = ["STATIONARY_BIKE", "ELLIPTICAL", "ROWING_MACHINE", "STAIR_CLIMBER"];

function refresh(sessionId: string) {
  revalidatePath(`/session/${sessionId}`);
  revalidatePath("/");
  revalidatePath("/history");
}

/** Session phải của user hiện tại. */
async function ownedSession(id: string) {
  const userId = await getCurrentUserId();
  const s = await prisma.workoutSession.findUnique({ where: { id } });
  if (!s || s.userId !== userId) throw new Error("Không tìm thấy buổi tập");
  return s;
}

async function ownedSet(id: string) {
  const userId = await getCurrentUserId();
  const set = await prisma.sessionSet.findUnique({ where: { id }, include: { session: true } });
  if (!set || set.session.userId !== userId) throw new Error("Không tìm thấy set");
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
  const userId = await getCurrentUserId();
  const day = await prisma.planDay.findUnique({ where: { id: planDayId }, include: { plan: true } });
  if (!day || day.plan.userId !== userId) throw new Error("Không tìm thấy ngày tập");

  const date = todayDateOnly();
  const open = await prisma.workoutSession.findFirst({
    where: { userId, planDayId, date, endedAt: null },
    orderBy: { createdAt: "desc" },
  });
  const session =
    open ??
    (await prisma.workoutSession.create({
      data: { userId, planDayId, date, startedAt: new Date() },
    }));

  revalidatePath("/");
  redirect(`/session/${session.id}`);
}

/** Ghi 1 set. Trả kết quả thay vì throw để client hiện lỗi ngay dưới ô nhập. */
export async function logSet(input: LogSetInput): Promise<LogSetResult> {
  const session = await ownedSession(input.sessionId);
  if (session.endedAt) return { ok: false, error: "Buổi tập đã kết thúc" };

  const lib = await prisma.exerciseLibrary.findUnique({
    where: { slug: input.librarySlug },
    select: { id: true, kind: true, equipment: true },
  });
  if (!lib) return { ok: false, error: "Không tìm thấy bài tập" };
  const cardio = lib.kind === "CARDIO";

  let data;
  try {
    if (cardio) {
      // Client gửi giây (đổi từ phút) — báo lỗi theo phút cho dễ hiểu
      const durationSec = input.durationSec == null ? null : Math.round(Number(input.durationSec));
      if (durationSec == null || !Number.isFinite(durationSec)) return { ok: false, error: "Nhập thời gian tập" };
      if (durationSec < 60 || durationSec > 6 * 3600) return { ok: false, error: "Thời gian phải từ 1 đến 360 phút" };
      const km = check(input.distanceKm, 0.01, 300, "Quãng đường (km)", false);
      const distanceM = km == null ? null : Math.round(km * 1000);
      const avgHeartRate = check(input.avgHeartRate, 30, 230, "Nhịp tim TB");
      const maxHeartRate = check(input.maxHeartRate, 30, 230, "Nhịp tim max");
      if (avgHeartRate != null && maxHeartRate != null && maxHeartRate < avgHeartRate) {
        return { ok: false, error: "Nhịp tim max phải ≥ nhịp tim trung bình" };
      }
      data = {
        durationSec,
        distanceM,
        avgHeartRate,
        maxHeartRate,
        caloriesBurned: check(input.caloriesBurned, 0, 5000, "Calo"),
        // Chỉ lưu thông số hợp với máy: độ dốc cho máy chạy, kháng lực cho xe đạp / elliptical / chèo / leo thang
        incline: lib.equipment === "TREADMILL" ? check(input.incline, 0, 30, "Độ dốc (%)", false) : null,
        resistanceLevel: RESISTANCE_EQUIPMENT.includes(lib.equipment)
          ? check(input.resistanceLevel, 1, 30, "Mức kháng lực")
          : null,
        avgPaceSecPerKm: paceSecPerKm(durationSec, distanceM),
      };
    } else {
      data = {
        weightKg: check(input.weightKg, 0, 500, "Kg", false),
        reps: check(input.reps, 0, 200, "Reps"),
        rpe: check(input.rpe, 1, 10, "RPE"),
        durationSec: check(input.durationSec, 1, 7200, "Thời gian"),
      };
      if (data.reps == null && data.durationSec == null) return { ok: false, error: "Nhập số reps (hoặc số giây)" };
    }
  } catch (e) {
    if (e instanceof InputError) return { ok: false, error: e.message };
    throw e;
  }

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
const MAX_SET_NOTE = 300;
const MAX_SESSION_NOTE = 1000;

/** Ghi chú cho 1 set — thêm sau khi đã ghi set (vd "khuỷu tay hơi đau", "lần sau tăng 2.5kg"). */
export async function updateSetNote(setId: string, notes: string) {
  const set = await ownedSet(setId);
  if (set.session.endedAt) throw new Error("Buổi tập đã kết thúc");
  const text = String(notes ?? "").trim().slice(0, MAX_SET_NOTE);
  await prisma.sessionSet.update({ where: { id: set.id }, data: { notes: text || null } });
  refresh(set.sessionId);
}

/** Ghi chú cho cả buổi tập. Sửa được cả khi buổi đã kết thúc — thường viết lại sau lúc xem lại. */
export async function updateSessionNote(sessionId: string, notes: string) {
  const session = await ownedSession(sessionId);
  const text = String(notes ?? "").trim().slice(0, MAX_SESSION_NOTE);
  await prisma.workoutSession.update({ where: { id: session.id }, data: { notes: text || null } });
  refresh(session.id);
}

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

/** Xóa hẳn 1 buổi tập (vd nhập nhầm) — từ trang xem lại trong Lịch sử. */
export async function deleteSession(sessionId: string) {
  const session = await ownedSession(sessionId);
  await prisma.workoutSession.delete({ where: { id: session.id } }); // set bị xóa theo (onDelete: Cascade)
  revalidatePath("/history");
  revalidatePath("/");
  redirect("/history");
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
