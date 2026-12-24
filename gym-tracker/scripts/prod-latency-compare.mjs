// So độ trễ giữa hai cổng kết nối của Supabase, và tách riêng phần mạng thuần.
// CHỈ ĐỌC. Không in chuỗi kết nối ra màn hình.
import { PrismaClient } from "@prisma/client";
import { connect } from "node:net";

async function tcpRtt(host, port, runs = 5) {
  const ms = [];
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    await new Promise((res, rej) => {
      const s = connect({ host, port }, () => {
        ms.push(performance.now() - t);
        s.destroy();
        res();
      });
      s.on("error", rej);
      s.setTimeout(8000, () => {
        s.destroy();
        rej(new Error("timeout"));
      });
    });
  }
  ms.sort((a, b) => a - b);
  return ms[Math.floor(ms.length / 2)];
}

async function queryRtt(url, runs = 5) {
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    await prisma.$queryRaw`SELECT 1`; // mở kết nối, không tính
    const ms = [];
    for (let i = 0; i < runs; i++) {
      const t = performance.now();
      await prisma.$queryRaw`SELECT 1`;
      ms.push(performance.now() - t);
    }
    ms.sort((a, b) => a - b);
    return ms[Math.floor(ms.length / 2)];
  } finally {
    await prisma.$disconnect();
  }
}

// Dựng URL theo CỔNG, không tin vào tên biến: DATABASE_URL có thể đã được đổi
// sang session pooler, và khi đó dòng "transaction pooler" sẽ đo nhầm mà không
// ai nhận ra. Lỗi này đã xảy ra hai lần.
const base = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!base) {
  console.error("Cần DIRECT_URL hoặc DATABASE_URL. Chạy qua scripts/with-env.mjs .env.supabase");
  process.exit(1);
}
const withPort = (port, search = "") => {
  const u = new URL(base);
  u.port = String(port);
  u.search = search;
  return u.toString();
};

const host = new URL(base).hostname;
const region = host.match(/aws-\d+-([a-z0-9-]+)\.pooler/)?.[1] ?? "(không rõ)";
console.log(`Host: ${host}`);
console.log(`Vùng: ${region}\n`);

const net = await tcpRtt(host, 5432);
console.log(`Bắt tay TCP (mạng thuần, không qua Postgres) ${net.toFixed(0).padStart(5)} ms`);

console.log();
const q5432 = await queryRtt(withPort(5432));
console.log(`SELECT 1 qua session pooler 5432             ${q5432.toFixed(0).padStart(5)} ms`);
const q6543 = await queryRtt(withPort(6543, "?pgbouncer=true"));
console.log(`SELECT 1 qua transaction pooler 6543         ${q6543.toFixed(0).padStart(5)} ms`);

console.log(`
Mạng thuần tới ${region}: ~${net.toFixed(0)} ms.
Pooler cộng thêm: session ${(q5432 - net).toFixed(0)} ms, transaction ${(q6543 - net).toFixed(0)} ms.`);
