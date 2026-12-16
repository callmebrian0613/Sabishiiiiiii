"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clonePlanFromTemplate } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

/** Clone template thành plan active (tắt plan cũ), đánh dấu đã onboarding, về Home. */
export async function choosePlan(templateSlug: string) {
  if (typeof templateSlug !== "string" || !templateSlug) throw new Error("Thiếu template");
  await clonePlanFromTemplate(templateSlug, CURRENT_USER_ID);
  await prisma.user.update({ where: { id: CURRENT_USER_ID }, data: { onboardingDone: true } });
  revalidatePath("/");
  revalidatePath("/templates");
  redirect("/");
}
