// Xem hồ sơ + cân nặng của tài khoản trên production. CHỈ ĐỌC.
//   node scripts/with-env.mjs .env.supabase node scripts/prod-profile.mjs
import { PrismaClient } from "@prisma/client";
import { missingForBmr } from "../lib/energy.js";

const prisma = new PrismaClient();

try {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, sex: true, birthYear: true, heightCm: true, goal: true, activityFactor: true },
  });
  for (const u of users) {
    const last = await prisma.bodyMetric.findFirst({
      where: { userId: u.id, weightKg: { not: null } },
      orderBy: { date: "desc" },
      select: { date: true, weightKg: true },
    });
    console.log(`\n${u.email}`);
    console.log(`  giới tính : ${u.sex ?? "— chưa có"}`);
    console.log(`  năm sinh  : ${u.birthYear ?? "— chưa có"}`);
    console.log(`  chiều cao : ${u.heightCm ?? "— chưa có"}`);
    console.log(`  mục tiêu  : ${u.goal ?? "— chưa có"}`);
    console.log(`  vận động  : ${u.activityFactor}`);
    console.log(`  cân nặng  : ${last ? `${last.weightKg} kg (ghi ${last.date.toISOString().slice(0, 10)})` : "— CHƯA GHI LẦN NÀO"}`);
    const missing = missingForBmr(u, last?.weightKg ?? null);
    console.log(`  → thiếu để tính mục tiêu calo: ${missing.length ? missing.join(", ") : "(không thiếu gì)"}`);
  }
} finally {
  await prisma.$disconnect();
}
