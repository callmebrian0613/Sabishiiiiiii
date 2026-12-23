"use server";

import type { MuscleGroup, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clonePlanFromTemplate, mondayOfThisWeek } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export type FormState = { error?: string; ok?: boolean } | null;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function refresh() {
  revalidatePath("/", "layout"); // Home + /plan/* + /templates đều đọc plan
}

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Số nguyên trong [min, max]; rỗng → null; sai → throw. */
function intOrNull(fd: FormData, key: string, min: number, max: number, label: string) {
  const raw = str(fd, key);
  if (!raw) return null;
  const n = Number(raw.replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(`${label} phải từ ${min} đến ${max}`);
  return Math.round(n);
}

function numOrNull(fd: FormData, key: string, min: number, max: number, label: string) {
  const raw = str(fd, key);
  if (!raw) return null;
  const n = Number(raw.replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(`${label} phải từ ${min} đến ${max}`);
  return n;
}

class FieldError extends Error {}

/** PlanDay phải thuộc plan của user hiện tại — chặn sửa dữ liệu của người khác qua id giả. */
async function ownedDay(planDayId: string) {
  const userId = await getCurrentUserId();
  const day = await prisma.planDay.findUnique({ where: { id: planDayId }, include: { plan: true } });
  if (!day || day.plan.userId !== userId) throw new Error("Không tìm thấy ngày tập");
  return day;
}

async function ownedExercise(id: string) {
  const userId = await getCurrentUserId();
  const ex = await prisma.planExercise.findUnique({
    where: { id },
    include: { planDay: { include: { plan: true } }, library: { select: { kind: true } } },
  });
  if (!ex || ex.planDay.plan.userId !== userId) throw new Error("Không tìm thấy bài tập");
  return ex;
}

/** Nhóm cơ của ngày = nhóm cơ chính của các bài trong ngày (cardio gom thành CARDIO). */
async function syncDayMuscles(tx: Prisma.TransactionClient, planDayId: string) {
  const items = await tx.planExercise.findMany({
    where: { planDayId },
    orderBy: { orderIdx: "asc" },
    select: { library: { select: { kind: true, primaryMuscle: true } } },
  });
  const groups = [
    ...new Set<MuscleGroup>(items.map((i) => (i.library.kind === "CARDIO" ? "CARDIO" : i.library.primaryMuscle))),
  ];
  await tx.planDay.update({ where: { id: planDayId }, data: { muscleGroups: groups } });
}

/** Đánh lại orderIdx 0..n-1 sau khi xóa / đổi chỗ. */
async function reindex(tx: Prisma.TransactionClient, planDayId: string) {
  const items = await tx.planExercise.findMany({ where: { planDayId }, orderBy: { orderIdx: "asc" } });
  await Promise.all(items.map((it, i) => tx.planExercise.update({ where: { id: it.id }, data: { orderIdx: i } })));
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

/** Clone template thành plan active (tắt plan cũ), đánh dấu đã onboarding, về Home. */
export async function choosePlan(templateSlug: string) {
  if (typeof templateSlug !== "string" || !templateSlug) throw new Error("Thiếu template");
  const userId = await getCurrentUserId();
  await clonePlanFromTemplate(templateSlug, userId);
  await prisma.user.update({ where: { id: userId }, data: { onboardingDone: true } });
  refresh();
  redirect("/");
}

/** Tự tạo plan: tên + các ngày tập; ngày còn lại là ngày nghỉ. Xong chuyển tới /plan để thêm bài. */
export async function createCustomPlan(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const days = [...new Set(fd.getAll("days").map(Number))].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  if (!name) return { error: "Đặt tên cho plan nhé" };
  if (name.length > 60) return { error: "Tên plan tối đa 60 ký tự" };
  if (days.length === 0) return { error: "Chọn ít nhất 1 ngày tập" };

  const userId = await getCurrentUserId();

  await prisma.$transaction(async (tx) => {
    await tx.workoutPlan.updateMany({ where: { userId, active: true }, data: { active: false } });
    await tx.workoutPlan.create({
      data: {
        userId,
        name,
        weekStart: mondayOfThisWeek(),
        active: true,
        planDays: {
          create: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ dayOfWeek: d, restDay: !days.includes(d), muscleGroups: [] })),
        },
      },
    });
    await tx.user.update({ where: { id: userId }, data: { onboardingDone: true } });
  });

  refresh();
  redirect("/plan");
}

export async function renamePlan(_prev: FormState, fd: FormData): Promise<FormState> {
  const planId = str(fd, "planId");
  const name = str(fd, "name");
  if (!name) return { error: "Tên plan không được trống" };
  if (name.length > 60) return { error: "Tên plan tối đa 60 ký tự" };
  const userId = await getCurrentUserId();
  const r = await prisma.workoutPlan.updateMany({ where: { id: planId, userId }, data: { name } });
  if (r.count === 0) return { error: "Không tìm thấy plan" };
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Ngày tập
// ---------------------------------------------------------------------------

export async function updateDay(_prev: FormState, fd: FormData): Promise<FormState> {
  const day = await ownedDay(str(fd, "planDayId"));
  const label = str(fd, "label");
  if (label.length > 40) return { error: "Tên buổi tối đa 40 ký tự" };
  await prisma.planDay.update({
    where: { id: day.id },
    data: { label: label || null, restDay: fd.get("restDay") === "on" },
  });
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Bài tập trong ngày
// ---------------------------------------------------------------------------

/** Thêm bài với target mặc định theo loại bài. */
export async function addExercise(planDayId: string, librarySlug: string) {
  const day = await ownedDay(planDayId);
  const lib = await prisma.exerciseLibrary.findUnique({ where: { slug: librarySlug } });
  if (!lib) throw new Error("Không tìm thấy bài tập");
  const userId = await getCurrentUserId();
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { defaultRestSec: true } });

  const target =
    lib.kind === "CARDIO"
      ? { targetDurationSec: lib.defaultDurationSec ?? 1800 }
      : lib.kind === "STRETCHING"
        ? { targetSets: 2, targetDurationSec: 30 }
        : lib.force === "STATIC" // plank, wall sit… → giữ theo giây thay vì đếm rep
          ? { targetSets: 3, targetDurationSec: 30, targetRestSec: 60 }
          : { targetSets: 3, targetReps: "8-12", targetRestSec: lib.defaultRestSec ?? user?.defaultRestSec ?? 90 };

  await prisma.$transaction(async (tx) => {
    const last = await tx.planExercise.findFirst({ where: { planDayId: day.id }, orderBy: { orderIdx: "desc" } });
    await tx.planExercise.create({
      data: { planDayId: day.id, libraryId: lib.id, orderIdx: (last?.orderIdx ?? -1) + 1, ...target },
    });
    await syncDayMuscles(tx, day.id);
  });
  refresh();
}

export async function updateExercise(_prev: FormState, fd: FormData): Promise<FormState> {
  const ex = await ownedExercise(str(fd, "id"));
  try {
    const reps = str(fd, "reps");
    if (reps.length > 20) return { error: "Reps tối đa 20 ký tự (vd 8-12, max, 10/leg)" };

    const data: Prisma.PlanExerciseUpdateInput =
      ex.library.kind === "CARDIO"
        ? {
            targetDurationSec: (() => {
              const m = intOrNull(fd, "durationMin", 1, 300, "Thời gian");
              return m == null ? null : m * 60;
            })(),
            targetDistanceM: (() => {
              const km = numOrNull(fd, "distanceKm", 0.1, 200, "Quãng đường");
              return km == null ? null : Math.round(km * 1000);
            })(),
          }
        : {
            targetSets: intOrNull(fd, "sets", 1, 20, "Số set"),
            targetReps: reps || null,
            targetDurationSec: intOrNull(fd, "durationSec", 5, 3600, "Thời gian"),
            targetRestSec: intOrNull(fd, "restSec", 0, 600, "Nghỉ"),
          };

    await prisma.planExercise.update({ where: { id: ex.id }, data });
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function removeExercise(id: string) {
  const ex = await ownedExercise(id);
  await prisma.$transaction(async (tx) => {
    await tx.planExercise.delete({ where: { id: ex.id } });
    await reindex(tx, ex.planDayId);
    await syncDayMuscles(tx, ex.planDayId);
  });
  refresh();
}

export async function moveExercise(id: string, dir: "up" | "down") {
  const ex = await ownedExercise(id);
  await prisma.$transaction(async (tx) => {
    const items = await tx.planExercise.findMany({ where: { planDayId: ex.planDayId }, orderBy: { orderIdx: "asc" } });
    const i = items.findIndex((it) => it.id === ex.id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    await Promise.all(items.map((it, k) => tx.planExercise.update({ where: { id: it.id }, data: { orderIdx: k } })));
    await syncDayMuscles(tx, ex.planDayId);
  });
  refresh();
}
