// Hàm thuần để tìm món — KHÔNG import gì từ server.
//
// Tách khỏi `lib/nutrition.ts` vì file đó import Prisma: component client mà
// import vào là webpack kéo cả Prisma xuống trình duyệt.

/**
 * Bỏ dấu tiếng Việt và hạ chữ thường, để gõ không dấu vẫn tìm được món có dấu
 * ("pho bo" → "Phở bò"). Bàn phím điện thoại gõ dấu chậm, và người ta hay gõ tắt.
 * `đ` không phải `d` + dấu nên NFD không tách được, phải thay tay.
 */
export function foldVi(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/**
 * Món có khớp từ khóa không. Mỗi từ trong từ khóa phải xuất hiện ở đâu đó trong tên,
 * không cần đúng thứ tự — "ga uc" vẫn ra "Ức gà".
 */
export function matchesFood(food: { name: string; nameEn?: string | null }, query: string) {
  const q = foldVi(query);
  if (!q) return true;
  const hay = `${foldVi(food.name)} ${foldVi(food.nameEn ?? "")}`;
  return q.split(/\s+/).every((word) => hay.includes(word));
}
