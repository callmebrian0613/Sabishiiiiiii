// Liệt kê tài khoản trong database production. CHỈ ĐỌC.
//   node scripts/with-env.mjs .env.supabase node scripts/prod-users.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  if (users.length === 0) {
    console.log("(chưa có tài khoản nào)");
  }
  for (const u of users) {
    // id dạng UUID = tài khoản thật từ Supabase Auth; "default-user" = tài khoản dev
    const kind = u.id === "default-user" ? "tài khoản dev mặc định" : "từ Supabase Auth";
    console.log(`${u.email ?? "(không có email)"}  |  ${kind}  |  tạo lúc ${u.createdAt.toISOString()}`);
  }
} finally {
  await prisma.$disconnect();
}
