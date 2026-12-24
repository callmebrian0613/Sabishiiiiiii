// Chạy một lệnh với biến môi trường lấy từ file chỉ định, thay cho `.env` mặc định.
//
// Mục đích: chạy migration/seed lên database Supabase (production) mà KHÔNG phải
// đổi `.env` của máy dev — dev vẫn trỏ Postgres local, nên test không bao giờ
// đụng vào dữ liệu thật.
//
//   node scripts/with-env.mjs .env.supabase npm run db:deploy
//
// Không bao giờ in giá trị biến ra màn hình, chỉ in tên biến.

import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const [envFile, ...cmd] = process.argv.slice(2);

if (!envFile || cmd.length === 0) {
  console.error("Dùng: node scripts/with-env.mjs <file-env> <lệnh...>");
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(envFile, "utf8");
} catch {
  console.error(`Không đọc được ${envFile}.`);
  console.error("Tạo file đó theo mẫu .env.supabase.example, dán chuỗi kết nối lấy ở Supabase → Connect.");
  process.exit(1);
}

/** Đọc file .env đơn giản: KEY=value, bỏ qua dòng trống và dòng bắt đầu bằng #. */
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i < 0) continue;
  const key = t.slice(0, i).trim();
  let val = t.slice(i + 1).trim();
  // bỏ dấu nháy bao ngoài nếu có
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1);
  }
  env[key] = val;
}

const names = Object.keys(env);
if (names.length === 0) {
  console.error(`${envFile} không có biến nào.`);
  process.exit(1);
}

console.log(`Dùng biến từ ${envFile}: ${names.join(", ")}`);
console.log(`Chạy: ${cmd.join(" ")}\n`);

const res = spawnSync(cmd[0], cmd.slice(1), {
  // `...env` đặt SAU process.env để file đè được DATABASE_URL của .env
  env: { ...process.env, ...env },
  stdio: "inherit",
  shell: true,
});

process.exit(res.status ?? 1);
