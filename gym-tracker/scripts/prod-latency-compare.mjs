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

const pooled = process.env.DATABASE_URL;
const direct = process.env.DIRECT_URL;
if (!pooled || !direct) {
  console.error("Cần DATABASE_URL và DIRECT_URL. Chạy qua scripts/with-env.mjs .env.supabase");
  process.exit(1);
}

const u = new URL(pooled);
const d = new URL(direct);

console.log(`Host: ${u.hostname}\n`);

const net6543 = await tcpRtt(u.hostname, Number(u.port));
console.log(`Bắt tay TCP cổng ${u.port} (mạng thuần)   ${net6543.toFixed(0).padStart(5)} ms`);
const net5432 = await tcpRtt(d.hostname, Number(d.port));
console.log(`Bắt tay TCP cổng ${d.port} (mạng thuần)   ${net5432.toFixed(0).padStart(5)} ms`);

console.log();
const q6543 = await queryRtt(pooled);
console.log(`SELECT 1 qua transaction pooler (6543) ${q6543.toFixed(0).padStart(5)} ms`);
const q5432 = await queryRtt(direct);
console.log(`SELECT 1 qua session pooler (5432)     ${q5432.toFixed(0).padStart(5)} ms`);

console.log(`
Mạng thuần tới Ireland: ~${net6543.toFixed(0)} ms.
Phần pooler cộng thêm:  transaction ${(q6543 - net6543).toFixed(0)} ms, session ${(q5432 - net5432).toFixed(0)} ms.`);
