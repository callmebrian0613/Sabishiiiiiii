// So hai cổng pooler trên những mẫu truy vấn GIỐNG trang thật. CHỈ ĐỌC.
//   node scripts/with-env.mjs .env.supabase node scripts/prod-pooler-bench.mjs
import { PrismaClient } from "@prisma/client";

// Dựng URL theo CỔNG, không tin vào tên biến môi trường: DATABASE_URL có thể
// đã được đổi, và lúc đó bảng kết quả sẽ sai nhãn mà không ai nhận ra.
const base = process.env.DIRECT_URL;
if (!base) {
  console.error("Cần DIRECT_URL. Chạy qua scripts/with-env.mjs .env.supabase");
  process.exit(1);
}
const withPort = (port, search = "") => {
  const u = new URL(base);
  u.port = String(port);
  u.search = search;
  return u.toString();
};

const CASES = [
  { name: "transaction pooler 6543 + pgbouncer", url: withPort(6543, "?pgbouncer=true") },
  { name: "session pooler 5432", url: withPort(5432) },
  { name: "session pooler 5432 + connection_limit=1", url: withPort(5432, "?connection_limit=1") },
];

async function bench(url) {
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  const out = {};
  try {
    await prisma.$queryRaw`SELECT 1`; // mở kết nối, không tính

    const med = async (fn, runs = 5) => {
      const ms = [];
      for (let i = 0; i < runs; i++) {
        const t = performance.now();
        await fn();
        ms.push(performance.now() - t);
      }
      ms.sort((a, b) => a - b);
      return ms[Math.floor(ms.length / 2)];
    };

    out.one = await med(() => prisma.$queryRaw`SELECT 1`);

    // Giống trang /nutrition: 5 câu song song, rồi 1 câu nữa
    out.page = await med(async () => {
      await Promise.all([
        prisma.user.findFirst(),
        prisma.bodyMetric.findFirst(),
        prisma.workoutSession.findMany({ take: 1 }),
        prisma.foodLog.findMany({ take: 5 }),
        prisma.dailyCalorie.findFirst(),
      ]);
      await prisma.food.findMany({ where: { userId: null }, select: { id: true, name: true } });
    });

    // Giống trang chủ: 4 câu NỐI ĐUÔI nhau
    out.serial = await med(async () => {
      await prisma.workoutPlan.findFirst();
      await prisma.target.findMany({ take: 3 });
      await prisma.sleepLog.findFirst();
      await prisma.workoutSession.findFirst();
    });
  } finally {
    await prisma.$disconnect();
  }
  return out;
}

console.log("Mỗi con số là trung vị của 5 lần chạy.\n");
console.log("                                            1 câu   /nutrition  trang chủ");
for (const c of CASES) {
  if (!c.url) continue;
  const r = await bench(c.url);
  console.log(
    `${c.name.padEnd(42)} ${r.one.toFixed(0).padStart(5)}  ${r.page.toFixed(0).padStart(9)}  ${r.serial.toFixed(0).padStart(8)}`,
  );
}
