"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { estimatePhoto, logAiFoods, type PhotoState } from "@/app/actions/food-photo";
import type { AiFoodItem } from "@/lib/ai/food-vision";

const FIELD = "min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900";
const SMALL = "min-h-11 w-full rounded-lg border border-gray-200 px-2 text-base tabular-nums text-gray-900";

/**
 * Ảnh gửi lên API được tính tiền theo số điểm ảnh → thu nhỏ trước, vừa rẻ vừa nhanh.
 * Quan trọng hơn: Next chặn body của Server Action ở 1 MB, nên ảnh PHẢI nhỏ hơn thế.
 * Ảnh iPhone gốc 3-5 MB; hạ xuống 1024px chất lượng 0.82 thường còn ~150 KB.
 */
const STEPS = [
  { edge: 1024, quality: 0.82 },
  { edge: 1024, quality: 0.65 },
  { edge: 768, quality: 0.6 }, // ảnh rối (buffet, nhiều món) mới cần tới đây
];
/** Dưới hẳn ngưỡng 1 MB của Next, chừa chỗ cho phần còn lại của request. */
const MAX_BASE64 = 850_000;

function draw(bitmap: ImageBitmap, edge: number, quality: number) {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Đọc file ảnh, vẽ lại nhỏ hơn cho tới khi lọt ngưỡng, trả về base64 (bỏ tiền tố data:). */
async function shrink(file: File): Promise<{ base64: string; preview: string }> {
  const bitmap = await createImageBitmap(file);
  try {
    let dataUrl = "";
    for (const { edge, quality } of STEPS) {
      dataUrl = draw(bitmap, edge, quality);
      if (dataUrl.length <= MAX_BASE64) break;
    }
    return { base64: dataUrl.slice(dataUrl.indexOf(",") + 1), preview: dataUrl };
  } finally {
    bitmap.close();
  }
}

const BADGE: Record<string, string> = {
  cao: "bg-success-bg text-success",
  vừa: "bg-pending-bg text-pending",
  thấp: "bg-warning-bg text-warning",
};

export function PhotoEstimate({ date, slot, backTo }: { date: string; slot: string; backTo: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  // Mô tả do người dùng gõ. Ảnh không cho biết món nấu/gọi thế nào — "không bánh phở"
  // làm tinh bột tụt gần hết mà nhìn ảnh không đoán ra được.
  const [hintName, setHintName] = useState("");
  const [hintNote, setHintNote] = useState("");

  const [state, estimate, estimating] = useActionState(estimatePhoto, null as PhotoState);
  const [saveState, save, saving] = useActionState(async (prev: PhotoState, fd: FormData) => {
    const res = await logAiFoods(prev, fd);
    if (res && "ok" in res && res.ok) router.replace(backTo, { scroll: false });
    return res;
  }, null as PhotoState);

  /** Gửi ảnh + mô tả hiện tại cho AI. Dùng cho cả lần chụp đầu lẫn lần đoán lại. */
  function run(base64: string) {
    const fd = new FormData();
    fd.set("image", base64);
    fd.set("mediaType", "image/jpeg");
    fd.set("hintName", hintName);
    fd.set("hintNote", hintNote);
    estimate(fd);
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    setReading(true);
    try {
      const { base64, preview: url } = await shrink(file);
      setPreview(url);
      run(base64);
    } catch {
      setLocalError("Không đọc được ảnh này. Thử ảnh khác.");
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = ""; // cho phép chọn lại cùng một ảnh
    }
  }

  /** Đoán lại cùng tấm ảnh đó với mô tả vừa sửa. Tốn thêm một lần gọi API. */
  function rerun() {
    if (!preview) return;
    setLocalError(null);
    run(preview.slice(preview.indexOf(",") + 1));
  }

  const items: AiFoodItem[] = state && "ok" in state && state.ok ? state.items : [];
  const busy = reading || estimating;
  const error = localError ?? (state && "error" in state ? state.error : null) ?? (saveState && "error" in saveState ? saveState.error : null);

  return (
    <div className="space-y-3">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      {/* Mô tả — thứ ảnh không nói được. Để TRƯỚC nút chụp để người dùng điền khi còn nhớ. */}
      <div className="space-y-2 rounded-lg bg-gray-50 p-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-gray-700">Món gì? (nếu chú biết)</span>
          <input
            type="text"
            value={hintName}
            onChange={(e) => setHintName(e.target.value)}
            maxLength={100}
            placeholder="Phở bò tái nạm"
            className="min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-base text-gray-900"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-gray-700">Nấu/gọi thế nào?</span>
          <textarea
            value={hintNote}
            onChange={(e) => setHintNote(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="không bánh phở, nhiều thịt, ít béo"
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base leading-relaxed text-gray-900"
          />
        </label>
        <p className="text-[12px] leading-relaxed text-gray-600">
          Ảnh không cho biết món được nấu thế nào. Chú ghi &ldquo;không bánh phở&rdquo; thì AI bỏ hẳn phần tinh bột
          đó — nhìn ảnh không bao giờ đoán ra. Càng cụ thể, con số càng sát.
        </p>
      </div>

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-gray-300 text-[15px] font-medium text-gray-700 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        {busy ? "Đang nhận diện…" : items.length > 0 ? "Chụp ảnh khác" : "Chụp ảnh món ăn"}
      </button>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh tạm dạng data: URL, không qua next/image được
        <img src={preview} alt="Ảnh món ăn vừa chụp" className="max-h-40 w-full rounded-lg object-cover" />
      )}

      {busy && <p className="text-[13px] text-gray-600">Đang gửi ảnh cho AI, mất vài giây…</p>}
      {error && <p className="text-[13px] text-danger">{error}</p>}

      {items.length > 0 && (
        <form action={save} className="space-y-3">
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="slot" value={slot} />

          <div className="rounded-lg bg-warning-bg px-3 py-2">
            <p className="text-[12px] leading-relaxed text-gray-700">
              <b>AI chỉ đoán từ ảnh.</b> Nó không thấy được lượng dầu mỡ, đường đã cho vào món, và không đo được
              khối lượng chính xác. Chú xem lại và sửa trước khi ghi.
            </p>
          </div>

          {state && "ok" in state && state.ok && state.note && (
            <p className="text-[13px] text-gray-600">{state.note}</p>
          )}

          {/* Xem kết quả rồi mới nhớ ra chi tiết — sửa mô tả ở trên rồi bấm đây */}
          <button
            type="button"
            onClick={rerun}
            disabled={busy}
            className="min-h-11 w-full rounded-lg border border-gray-200 text-[13px] font-medium text-gray-700 disabled:opacity-60"
          >
            Sửa mô tả ở trên rồi đoán lại (tốn thêm 1 lần gọi AI)
          </button>

          {/* key đổi theo nội dung kết quả: các ô dùng defaultValue nên phải dựng lại,
              không thì đoán lại xong vẫn hiện số của lần đoán trước. */}
          <ul key={items.map((it) => `${it.name}:${it.kcal}`).join("|")} className="space-y-3">
            {items.map((it, i) => (
              <ItemFields key={i} item={it} index={i} />
            ))}
          </ul>

          <button
            type="submit"
            disabled={saving}
            className="min-h-11 w-full rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Đang ghi…" : "Ghi những món đã chọn"}
          </button>
        </form>
      )}
    </div>
  );
}

function ItemFields({ item, index }: { item: AiFoodItem; index: number }) {
  const [keep, setKeep] = useState(true);
  const id = (f: string) => `ai-${index}-${f}`;

  return (
    <li className="rounded-lg border border-gray-200 p-3">
      {/* Giá trị luôn được gửi để server khớp được các mảng song song; `keep` quyết định ghi hay bỏ */}
      <input type="hidden" name="keep" value={keep ? "1" : "0"} />

      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-5 rounded border-gray-300" />
        <span className="flex-1 text-[14px] font-medium text-gray-900">Ghi món này</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${BADGE[item.confidence] ?? "bg-gray-50 text-gray-700"}`}>
          tin cậy {item.confidence}
        </span>
      </label>

      <div className={keep ? "space-y-2" : "space-y-2 opacity-50"}>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-gray-700" id={id("name")}>Tên món</span>
          <input name="name" type="text" defaultValue={item.name} aria-labelledby={id("name")} className={FIELD} />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Khẩu phần</span>
            <input name="servingLabel" type="text" defaultValue={item.servingLabel} className={FIELD} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Số phần</span>
            <input name="quantity" type="text" inputMode="decimal" defaultValue={String(item.quantity)} className={SMALL} />
          </label>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Calo</span>
            <input name="kcal" type="text" inputMode="numeric" defaultValue={String(Math.round(item.kcal))} className={SMALL} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Đạm</span>
            <input name="proteinG" type="text" inputMode="decimal" defaultValue={String(Math.round(item.proteinG))} className={SMALL} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Bột</span>
            <input name="carbG" type="text" inputMode="decimal" defaultValue={String(Math.round(item.carbG))} className={SMALL} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Béo</span>
            <input name="fatG" type="text" inputMode="decimal" defaultValue={String(Math.round(item.fatG))} className={SMALL} />
          </label>
        </div>

        {item.uncertainty && <p className="text-[12px] leading-relaxed text-gray-600">⚠ {item.uncertainty}</p>}
      </div>
    </li>
  );
}
