// Đo độ trễ tới database. CHỈ ĐỌC, không ghi gì.
//   node scripts/with-env.mjs .env.supabase node scripts/prod-latency.mjs   (production)
//   node scripts/prod-latency.mjs                                          (local)
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const host = new URL(process.env.DATABASE_URL ?? "postgres://local").hostname;

async function time(label, fn, runs = 5) {
  await fn(); // lượt đầu để mở kết nối, không tính
  const ms = [];
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    await fn();
    ms.push(performance.now() - t);
  }
  ms.sort((a, b) => a - b);
  const mid = ms[Math.floor(ms.length / 2)];
  console.log(`  ${label.padEnd(34)} ${mid.toFixed(0).padStart(5)} ms  (thấp nhất ${ms[0].toFixed(0)}, cao nhất ${ms.at(-1).toFixed(0)})`);
  return mid;
}

console.log(`Database: ${host}\n`);

const one = await time("1 câu truy vấn đơn giản", () => prisma.$queryRaw`SELECT 1`);

const six = await time("6 câu TUẦN TỰ (nối đuôi nhau)", async () => {
  for (let i = 0; i < 6; i++) await prisma.$queryRaw`SELECT 1`;
});

const sixPar = await time("6 câu SONG SONG (Promise.all)", () =>
  Promise.all(Array.from({ length: 6 }, () => prisma.$queryRaw`SELECT 1`)),
);

await time("đọc thư viện món (81 dòng)", () =>
  prisma.food.findMany({ where: { userId: null }, select: { id: true, name: true, kcal: true } }),
);

console.log(`
Mỗi lượt đi-về tốn khoảng ${one.toFixed(0)} ms.
Gộp 6 câu lại chạy song song: ${sixPar.toFixed(0)} ms, thay vì ${six.toFixed(0)} ms khi nối đuôi.`);

await prisma.$disconnect();
