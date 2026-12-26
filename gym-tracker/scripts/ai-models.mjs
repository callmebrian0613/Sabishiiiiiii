// In ra những model mà key hiện tại THẬT SỰ gọi được, cho CẢ HAI nhà cung cấp.
//
// Danh sách model đổi liên tục, model cũ bị khai tử. Thay vì chép một cái tên
// từ bài blog rồi ngồi đoán xem sao nó báo 404, hỏi thẳng nhà cung cấp.
//
//   npm run ai:models
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Nạp .env thủ công: script này chạy ngoài Next nên không có sẵn.
try {
  for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const [, k, raw] = m;
    if (process.env[k]) continue; // biến môi trường thật thắng file
    process.env[k] = raw.trim().replace(/^["'](.*)["']$/, "$1");
  }
} catch {
  // không có .env cũng được, miễn là có biến môi trường
}

const hasOpenai = Boolean(process.env.OPENAI_API_KEY);
const hasAnthropicKey = Boolean(process.env.ANTHROPIC_API_KEY);
const want = process.env.AI_PROVIDER?.trim().toLowerCase();

// Profile của `ant auth login` cũng tính là đã cấu hình Anthropic — giống hệt
// hasCliProfile() trong lib/ai/providers/anthropic.ts. Bỏ qua chỗ này là script
// báo một đằng, app gọi một nẻo.
function hasAntProfile() {
  try {
    const dir =
      process.env.ANTHROPIC_CONFIG_DIR ||
      (process.platform === "win32"
        ? process.env.APPDATA && join(process.env.APPDATA, "Anthropic")
        : process.env.HOME && join(process.env.HOME, ".config", "anthropic"));
    if (!dir) return false;
    return readdirSync(join(dir, "credentials")).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

const hasAnthropic = hasAnthropicKey || Boolean(process.env.ANTHROPIC_AUTH_TOKEN) || hasAntProfile();

// Giữ GIỐNG HỆT activeProvider() trong lib/ai/food-vision.ts.
const active =
  want === "anthropic" || want === "openai" ? want : hasOpenai ? "openai" : hasAnthropic ? "anthropic" : "openai";

console.log(`AI_PROVIDER = ${process.env.AI_PROVIDER || "(chưa đặt — tự dò)"}`);
console.log(`App sẽ gọi : ${active}\n`);

async function listOpenai() {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  console.log(`--- OpenAI ---`);
  console.log(`    endpoint : ${base}`);
  console.log(`    model    : ${process.env.OPENAI_MODEL || "(chưa đặt — mặc định gpt-5-mini)"}`);
  if (!hasOpenai) return console.log(`    (chưa có OPENAI_API_KEY)\n`);

  const res = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` } });
  if (!res.ok) return console.log(`    lỗi ${res.status}: ${(await res.text()).slice(0, 200)}\n`);
  show((await res.json()).data.map((m) => m.id));
}

async function listAnthropic() {
  console.log(`--- Anthropic ---`);
  console.log(`    model    : ${process.env.ANTHROPIC_MODEL || "(chưa đặt — mặc định claude-opus-5-5)"}`);
  if (!hasAnthropicKey) {
    // Profile của `ant auth login` không phải API key, không gọi /v1/models được.
    return console.log(
      hasAntProfile()
        ? `    có profile \`ant auth login\` (gọi API được, nhưng không liệt kê model được) — xem \`ant auth status\`\n`
        : `    (chưa cấu hình)\n`,
    );
  }
  const res = await fetch("https://api.anthropic.com/v1/models?limit=100", {
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
  });
  if (!res.ok) return console.log(`    lỗi ${res.status}: ${(await res.text()).slice(0, 200)}\n`);
  show((await res.json()).data.map((m) => m.id));
}

function show(ids) {
  ids.sort();
  // Gemini tra id co tien to "models/", OpenAI thi khong. Bo tien to truoc khi loc —
  // quen chuyen nay la bo loc truot sach, roi roi xuong nhanh "in bua 15 cai dau".
  const bare = (id) => id.replace(/^models\//, "");
  // Chi giu model DOC DUOC ANH. Khong API nao noi thang dieu do, nen loc theo ten:
  // bo cac dong chuyen am thanh / sinh anh / dich truc tiep / dung cu rieng.
  const likely = ids.filter((id) => {
    const b = bare(id);
    if (!/^(gpt-5|gpt-4o|gemini-\d|claude)/.test(b)) return false;
    return !/(audio|realtime|tts|whisper|embed|image|live|transcribe|computer-use|customtools)/.test(b);
  });
  console.log(`    ${ids.length} model goi duoc. Nhieu kha nang doc duoc anh:\n`);
  const picked = likely.length ? likely : ids;
  for (const id of picked.slice(0, 15)) console.log(`      ${bare(id)}`);
  if (picked.length > 15) console.log(`      … con ${picked.length - 15} cai nua`);
  if (!likely.length) console.log(`    (khong loc duoc theo ten — day la 15 cai dau)`);
  console.log(`\n    Dat OPENAI_MODEL bang ten KHONG co "models/" dang truoc.\n`);
}

await listOpenai();
await listAnthropic();
console.log(`Đổi nhà cung cấp: đặt AI_PROVIDER="openai" hoặc "anthropic" trong .env.`);
