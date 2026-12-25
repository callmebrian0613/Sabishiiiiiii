// Xem và đổi cấu hình Auth của project Supabase qua Management API.
//
// Dùng khi không tìm thấy nút trong dashboard (Supabase hay đổi chỗ).
// KHÔNG in token ra màn hình.
//
//   node scripts/supabase-auth-config.mjs                        → chỉ xem
//   node scripts/supabase-auth-config.mjs --no-confirm-email     → TẮT xác nhận email
//   node scripts/supabase-auth-config.mjs --confirm-email        → BẬT lại
//
// Cần một "personal access token" của Supabase (khác hẳn khóa publishable):
//   1. Vào https://supabase.com/dashboard/account/tokens → Generate new token
//   2. Thêm vào gym-tracker/.env.supabase một dòng:
//        SUPABASE_ACCESS_TOKEN="sbp_..."
//   File đó đã được .gitignore nên token không lên GitHub.

import { readFileSync } from "node:fs";

const ENV_FILE = ".env.supabase";

function readEnv(key) {
  try {
    const m = readFileSync(ENV_FILE, "utf8").match(new RegExp(`^${key}=(.*)$`, "m"));
    return m ? m[1].trim().replace(/^["']|["']$/g, "") : null;
  } catch {
    return null;
  }
}

const token = readEnv("SUPABASE_ACCESS_TOKEN");
if (!token) {
  console.error(`Thiếu SUPABASE_ACCESS_TOKEN trong ${ENV_FILE}.

Lấy token ở:  https://supabase.com/dashboard/account/tokens
Rồi thêm vào ${ENV_FILE}:

    SUPABASE_ACCESS_TOKEN="sbp_..."

Token này KHÁC khóa publishable — nó cho phép đổi cấu hình project, nên đừng chia sẻ.`);
  process.exit(1);
}

// Mã project lấy từ chuỗi kết nối đã có, khỏi phải gõ lại
const dbUrl = readEnv("DIRECT_URL") ?? readEnv("DATABASE_URL");
const ref = dbUrl ? new URL(dbUrl).username.split(".")[1] : null;
if (!ref) {
  console.error(`Không đọc được mã project từ DIRECT_URL/DATABASE_URL trong ${ENV_FILE}.`);
  process.exit(1);
}

const API = `https://api.supabase.com/v1/projects/${ref}/config/auth`;
const auth = { Authorization: `Bearer ${token}` };

async function getConfig() {
  const r = await fetch(API, { headers: auth });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`Đọc cấu hình thất bại (${r.status}): ${body.slice(0, 200)}`);
  }
  return r.json();
}

function show(c, label) {
  console.log(`\n${label}`);
  console.log(`  mailer_autoconfirm : ${c.mailer_autoconfirm}  ${c.mailer_autoconfirm ? "→ KHÔNG bắt xác nhận email" : "→ ĐANG bắt xác nhận email"}`);
  console.log(`  disable_signup     : ${c.disable_signup}  ${c.disable_signup ? "→ KHÔNG cho đăng ký mới" : "→ cho đăng ký mới"}`);
  console.log(`  site_url           : ${c.site_url ?? "(chưa đặt)"}`);
  console.log(`  uri_allow_list     : ${c.uri_allow_list || "(trống)"}`);
}

console.log(`Project: ${ref}`);
const before = await getConfig();
show(before, "Hiện tại:");

const args = process.argv.slice(2);
const turnOff = args.includes("--no-confirm-email");
const turnOn = args.includes("--confirm-email");

if (!turnOff && !turnOn) {
  console.log(`
(Chỉ xem, chưa đổi gì.)
Muốn TẮT xác nhận email:  node scripts/supabase-auth-config.mjs --no-confirm-email`);
  process.exit(0);
}

const want = turnOff; // tắt xác nhận = mailer_autoconfirm true
if (before.mailer_autoconfirm === want) {
  console.log(`\nĐã đúng như mong muốn rồi, không cần đổi.`);
  process.exit(0);
}

const r = await fetch(API, {
  method: "PATCH",
  headers: { ...auth, "content-type": "application/json" },
  body: JSON.stringify({ mailer_autoconfirm: want }),
});
if (!r.ok) {
  const body = await r.text();
  console.error(`\nĐổi thất bại (${r.status}): ${body.slice(0, 300)}`);
  process.exit(1);
}

const after = await getConfig();
show(after, "Sau khi đổi:");
console.log(
  after.mailer_autoconfirm === want
    ? "\n✓ Xong. Đăng ký mới sẽ vào thẳng app, không cần mở email."
    : "\n✗ Giá trị chưa đổi — kiểm tra lại token có quyền với project này không.",
);
