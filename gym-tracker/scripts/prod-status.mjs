// Đếm dữ liệu trong database production. CHỈ ĐỌC — không ghi, không xóa gì.
//   node scripts/with-env.mjs .env.supabase node scripts/prod-status.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const rows = [
  ["Bài tập (thư viện)", () => prisma.exerciseLibrary.count()],
  ["Giáo án mẫu", () => prisma.workoutPlanTemplate.count()],
  ["Bài trong giáo án mẫu", () => prisma.templateExercise.count()],
  ["Món ăn dùng chung", () => prisma.food.count({ where: { userId: null } })],
  ["Tài khoản", () => prisma.user.count()],
  ["Giáo án của người dùng", () => prisma.workoutPlan.count()],
  ["Buổi tập", () => prisma.workoutSession.count()],
];

try {
  for (const [label, fn] of rows) {
    console.log(`${label.padEnd(26)} ${await fn()}`);
  }
} finally {
  await prisma.$disconnect();
}
