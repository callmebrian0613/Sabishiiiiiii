// Kiểm tra cấu hình Supabase trước khi chạy migrate/seed.
// CHỈ ĐỌC file, không kết nối, KHÔNG in mật khẩu.
//   node scripts/check-supabase-env.mjs
import { readFileSync } from "node:fs";

function read(file, key) {
  try {
    const s = readFileSync(file, "utf8");
    const m = s.match(new RegExp(`^${key}=(.*)$`, "m"));
    return m ? m[1].trim().replace(/^["']|["']$/g, "") : null;
  } catch {
    return null;
  }
}

let bad = 0;
const ok = (c, msg, extra = "") => {
  if (c) console.log(`  ✓ ${msg}`);
  else {
    bad++;
    console.log(`  ✗ ${msg}${extra ? " — " + extra : ""}`);
  }
};

/** Đoán vùng từ hostname pooler: aws-1-ap-southeast-1.pooler.supabase.com */
function regionOf(host) {
  const m = host.match(/aws-\d+-([a-z0-9-]+)\.pooler\.supabase\.com/);
  return m ? m[1] : null;
}

const NEAR = { "ap-southeast-1": "Singapore", "ap-southeast-2": "Sydney", "ap-northeast-1": "Tokyo" };

console.log("=== gym-tracker/.env.supabase (database) ===");
const db = read(".env.supabase", "DATABASE_URL");
const direct = read(".env.supabase", "DIRECT_URL");

let ref = null;
let region = null;

for (const [name, raw] of [["DATABASE_URL", db], ["DIRECT_URL", direct]]) {
  if (!raw) {
    ok(false, `${name} có mặt`);
    continue;
  }
  if (/<.*>/.test(raw)) {
    ok(false, `${name} đã thay placeholder`, "vẫn còn <...>");
    continue;
  }
  let u;
  try {
    u = new URL(raw);
  } catch {
    ok(false, `${name} là URL hợp lệ`);
    continue;
  }
  ok(u.port === "5432", `${name} dùng cổng 5432 (session pooler)`, `đang là ${u.port}`);
  ok(!!u.password, `${name} có mật khẩu`);
  ok(!/pgbouncer/.test(u.search), `${name} KHÔNG có pgbouncer`, u.search);
  ok(!/connection_limit/.test(u.search), `${name} KHÔNG có connection_limit`, u.search);
  region = regionOf(u.hostname);
  ref = u.username.includes(".") ? u.username.split(".")[1] : u.username;
}

ok(db === direct, "DATABASE_URL và DIRECT_URL giống hệt nhau", "hai chuỗi đang khác nhau");

console.log(`\n=== Vùng đặt máy chủ ===`);
if (region) {
  const near = NEAR[region];
  console.log(`  Database đặt ở: ${region}${near ? ` (${near})` : ""}`);
  ok(!!near, "vùng gần Việt Nam", `${region} ở xa — Vercel Function Region phải đặt cùng vùng này`);
} else {
  ok(false, "đọc được vùng từ hostname");
}

console.log(`\n=== gym-tracker/.env (đăng nhập) ===`);
const url = read(".env", "NEXT_PUBLIC_SUPABASE_URL");
const key = read(".env", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
ok(!!url, "NEXT_PUBLIC_SUPABASE_URL có mặt");
ok(!!key && key.startsWith("sb_publishable_"), "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY đúng dạng", key ? key.slice(0, 12) + "…" : "trống");

const urlRef = url?.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] ?? null;
console.log(`\n=== Hai file có cùng một project không ===`);
console.log(`  mã project trong .env.supabase: ${ref ?? "?"}`);
console.log(`  mã project trong .env:          ${urlRef ?? "?"}`);
ok(!!ref && ref === urlRef, "hai file trỏ CÙNG một project", "khác nhau → đăng nhập và dữ liệu sẽ ở hai nơi");

console.log(bad === 0 ? "\n✓ Cấu hình ổn, chạy migrate được." : `\n✗ Còn ${bad} chỗ cần sửa.`);
process.exit(bad === 0 ? 0 : 1);
