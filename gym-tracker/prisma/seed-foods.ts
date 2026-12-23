// prisma/seed-foods.ts
// Chạy: npm run seed:foods
//
// ⚠️ SỐ LIỆU LÀ ƯỚC TÍNH, KHÔNG PHẢI NGUỒN ĐÃ KIỂM CHỨNG.
// Dùng để khỏi phải gõ tay từ đầu, không dùng cho mục đích y tế.
// Người dùng sửa được mọi món; món sửa rồi thì lần seed sau không ghi đè.
//
// Hai loại, độ tin cậy khác nhau:
//   • NGUYÊN LIỆU (100 g)  — khá sát, vì số liệu chuẩn hoá theo khối lượng
//   • MÓN NẤU SẴN (1 phần) — chỉ là mức trung bình. Một tô phở có thể 350–600 kcal
//     tuỳ quán, tuỳ lượng bánh và thịt. Luôn coi là điểm khởi đầu để chỉnh.

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type F = {
  name: string;
  nameEn?: string;
  serving: string;
  gram?: number;
  kcal: number;
  p?: number; // đạm
  c?: number; // tinh bột
  f?: number; // béo
};

// --- Nguyên liệu, tính cho 100 g (đáng tin hơn) ---------------------------
const INGREDIENTS: F[] = [
  // Tinh bột
  { name: "Cơm trắng", nameEn: "White rice, cooked", serving: "100 g", gram: 100, kcal: 130, p: 2.7, c: 28, f: 0.3 },
  { name: "Gạo lứt (đã nấu)", serving: "100 g", gram: 100, kcal: 123, p: 2.7, c: 26, f: 1 },
  { name: "Bún tươi", serving: "100 g", gram: 100, kcal: 110, p: 2, c: 25, f: 0.2 },
  { name: "Bánh phở tươi", serving: "100 g", gram: 100, kcal: 140, p: 2.5, c: 32, f: 0.3 },
  { name: "Miến dong", serving: "100 g", gram: 100, kcal: 330, p: 0.2, c: 83, f: 0.1 },
  { name: "Khoai lang luộc", serving: "100 g", gram: 100, kcal: 86, p: 1.6, c: 20, f: 0.1 },
  { name: "Khoai tây luộc", serving: "100 g", gram: 100, kcal: 87, p: 2, c: 20, f: 0.1 },
  { name: "Yến mạch khô", nameEn: "Rolled oats", serving: "100 g", gram: 100, kcal: 389, p: 17, c: 66, f: 7 },
  { name: "Bánh mì trắng", serving: "100 g", gram: 100, kcal: 265, p: 9, c: 49, f: 3.2 },

  // Đạm
  { name: "Ức gà (không da)", nameEn: "Chicken breast", serving: "100 g", gram: 100, kcal: 165, p: 31, c: 0, f: 3.6 },
  { name: "Đùi gà (không da)", serving: "100 g", gram: 100, kcal: 172, p: 25, c: 0, f: 8 },
  { name: "Thịt bò nạc", serving: "100 g", gram: 100, kcal: 180, p: 26, c: 0, f: 8 },
  { name: "Thịt heo nạc", serving: "100 g", gram: 100, kcal: 190, p: 27, c: 0, f: 9 },
  { name: "Ba chỉ heo", serving: "100 g", gram: 100, kcal: 370, p: 15, c: 0, f: 34 },
  { name: "Cá hồi", nameEn: "Salmon", serving: "100 g", gram: 100, kcal: 208, p: 20, c: 0, f: 13 },
  { name: "Cá basa", serving: "100 g", gram: 100, kcal: 120, p: 16, c: 0, f: 6 },
  { name: "Tôm sú", serving: "100 g", gram: 100, kcal: 99, p: 24, c: 0, f: 0.3 },
  { name: "Trứng gà", serving: "1 quả (~55 g)", gram: 55, kcal: 78, p: 6.3, c: 0.6, f: 5.3 },
  { name: "Lòng trắng trứng", serving: "1 quả", gram: 33, kcal: 17, p: 3.6, c: 0.2, f: 0.1 },
  { name: "Đậu phụ", nameEn: "Tofu", serving: "100 g", gram: 100, kcal: 76, p: 8, c: 1.9, f: 4.8 },
  { name: "Whey protein", serving: "1 muỗng (~30 g)", gram: 30, kcal: 120, p: 24, c: 3, f: 1.5 },

  // Rau củ
  { name: "Rau muống luộc", serving: "100 g", gram: 100, kcal: 23, p: 2.6, c: 3.1, f: 0.2 },
  { name: "Cải xanh luộc", serving: "100 g", gram: 100, kcal: 22, p: 2.2, c: 3, f: 0.3 },
  { name: "Bông cải xanh", nameEn: "Broccoli", serving: "100 g", gram: 100, kcal: 34, p: 2.8, c: 7, f: 0.4 },
  { name: "Cà chua", serving: "100 g", gram: 100, kcal: 18, p: 0.9, c: 3.9, f: 0.2 },
  { name: "Dưa leo", serving: "100 g", gram: 100, kcal: 15, p: 0.7, c: 3.6, f: 0.1 },
  { name: "Cà rốt", serving: "100 g", gram: 100, kcal: 41, p: 0.9, c: 10, f: 0.2 },

  // Trái cây
  { name: "Chuối", serving: "1 quả vừa (~118 g)", gram: 118, kcal: 105, p: 1.3, c: 27, f: 0.4 },
  { name: "Táo", serving: "1 quả vừa (~180 g)", gram: 180, kcal: 95, p: 0.5, c: 25, f: 0.3 },
  { name: "Cam", serving: "1 quả vừa (~130 g)", gram: 130, kcal: 62, p: 1.2, c: 15, f: 0.2 },
  { name: "Xoài chín", serving: "100 g", gram: 100, kcal: 60, p: 0.8, c: 15, f: 0.4 },
  { name: "Dưa hấu", serving: "100 g", gram: 100, kcal: 30, p: 0.6, c: 7.6, f: 0.2 },
  { name: "Bơ", nameEn: "Avocado", serving: "100 g", gram: 100, kcal: 160, p: 2, c: 9, f: 15 },

  // Sữa, hạt, dầu
  { name: "Sữa tươi không đường", serving: "100 ml", gram: 100, kcal: 42, p: 3.4, c: 5, f: 1 },
  { name: "Sữa chua không đường", serving: "1 hộp (100 g)", gram: 100, kcal: 61, p: 3.5, c: 4.7, f: 3.3 },
  { name: "Phô mai", serving: "1 miếng (~20 g)", gram: 20, kcal: 80, p: 5, c: 0.4, f: 6.5 },
  { name: "Hạnh nhân", serving: "30 g", gram: 30, kcal: 174, p: 6.4, c: 6.5, f: 15 },
  { name: "Đậu phộng rang", serving: "30 g", gram: 30, kcal: 170, p: 7.5, c: 5, f: 14 },
  { name: "Dầu ăn", serving: "1 muỗng canh (~14 g)", gram: 14, kcal: 124, p: 0, c: 0, f: 14 },
];

// --- Món nấu sẵn, tính cho 1 khẩu phần (chỉ là mức trung bình) -------------
const DISHES: F[] = [
  // Sáng
  { name: "Phở bò", serving: "1 tô vừa", kcal: 450, p: 25, c: 60, f: 11 },
  { name: "Phở gà", serving: "1 tô vừa", kcal: 400, p: 24, c: 58, f: 7 },
  { name: "Bún bò Huế", serving: "1 tô vừa", kcal: 500, p: 26, c: 62, f: 16 },
  { name: "Bún riêu", serving: "1 tô vừa", kcal: 420, p: 18, c: 58, f: 12 },
  { name: "Bún chả", serving: "1 suất", kcal: 600, p: 30, c: 70, f: 22 },
  { name: "Bún thịt nướng", serving: "1 tô", kcal: 550, p: 25, c: 70, f: 18 },
  { name: "Hủ tiếu", serving: "1 tô vừa", kcal: 420, p: 20, c: 58, f: 11 },
  { name: "Mì quảng", serving: "1 tô", kcal: 500, p: 24, c: 60, f: 18 },
  { name: "Bánh mì thịt", serving: "1 ổ", kcal: 450, p: 18, c: 55, f: 17 },
  { name: "Bánh mì trứng", serving: "1 ổ", kcal: 400, p: 15, c: 52, f: 14 },
  { name: "Xôi mặn", serving: "1 phần", kcal: 550, p: 15, c: 80, f: 18 },
  { name: "Cháo thịt bằm", serving: "1 tô", kcal: 300, p: 14, c: 45, f: 7 },

  // Cơm
  { name: "Cơm tấm sườn", serving: "1 đĩa", kcal: 650, p: 30, c: 80, f: 22 },
  { name: "Cơm gà", serving: "1 đĩa", kcal: 600, p: 32, c: 75, f: 18 },
  { name: "Cơm chiên dương châu", serving: "1 đĩa", kcal: 620, p: 20, c: 80, f: 24 },
  { name: "Cơm sườn xào chua ngọt", serving: "1 đĩa", kcal: 600, p: 25, c: 78, f: 20 },
  { name: "Cơm bò lúc lắc", serving: "1 đĩa", kcal: 620, p: 32, c: 70, f: 22 },
  { name: "Cơm trắng + thịt kho + rau", serving: "1 suất cơm nhà", kcal: 550, p: 25, c: 70, f: 18 },

  // Món lẻ
  { name: "Gỏi cuốn", serving: "1 cuốn", kcal: 80, p: 5, c: 11, f: 1.5 },
  { name: "Chả giò", serving: "1 cuốn", kcal: 130, p: 5, c: 11, f: 7 },
  { name: "Bánh xèo", serving: "1 cái", kcal: 350, p: 12, c: 35, f: 18 },
  { name: "Bánh bao", serving: "1 cái", kcal: 250, p: 10, c: 35, f: 8 },
  { name: "Trứng ốp la", serving: "1 quả chiên dầu", kcal: 110, p: 6.3, c: 0.6, f: 9 },
  { name: "Thịt kho tàu", serving: "100 g", gram: 100, kcal: 290, p: 18, c: 4, f: 22 },
  { name: "Canh rau", serving: "1 chén", kcal: 40, p: 2, c: 5, f: 1 },
  { name: "Lẩu (1 phần ăn)", serving: "1 phần", kcal: 500, p: 30, c: 40, f: 22 },

  // Đồ ăn nhanh
  { name: "Mì gói", serving: "1 gói", kcal: 350, p: 7, c: 50, f: 13 },
  { name: "Pizza", serving: "1 miếng", kcal: 280, p: 12, c: 34, f: 10 },
  { name: "Hamburger", serving: "1 cái", kcal: 500, p: 25, c: 42, f: 25 },
  { name: "Gà rán", serving: "1 miếng", kcal: 280, p: 20, c: 10, f: 18 },
  { name: "Khoai tây chiên", serving: "1 phần vừa", kcal: 340, p: 4, c: 44, f: 17 },

  // Đồ uống
  { name: "Cà phê sữa đá", serving: "1 ly", kcal: 160, p: 3, c: 25, f: 5 },
  { name: "Cà phê đen không đường", serving: "1 ly", kcal: 5, p: 0.3, c: 0, f: 0 },
  { name: "Trà sữa trân châu", serving: "1 ly vừa", kcal: 350, p: 5, c: 60, f: 10 },
  { name: "Nước ngọt có ga", serving: "1 lon 330 ml", kcal: 140, p: 0, c: 35, f: 0 },
  { name: "Bia", serving: "1 lon 330 ml", kcal: 140, p: 1.5, c: 11, f: 0 },
  { name: "Nước cam ép", serving: "1 ly 250 ml", kcal: 110, p: 1.7, c: 26, f: 0.5 },
  { name: "Sữa đậu nành", serving: "1 ly 250 ml", kcal: 130, p: 8, c: 15, f: 4 },

  // Ăn vặt
  { name: "Bánh ngọt", serving: "1 cái", kcal: 300, p: 4, c: 40, f: 14 },
  { name: "Kem", serving: "1 cây", kcal: 200, p: 3, c: 25, f: 10 },
  { name: "Snack khoai tây", serving: "1 gói nhỏ", kcal: 160, p: 2, c: 15, f: 10 },
  { name: "Chè", serving: "1 ly", kcal: 250, p: 4, c: 50, f: 4 },
];

async function main() {
  const all = [...INGREDIENTS, ...DISHES];
  let added = 0;
  let kept = 0;

  for (const x of all) {
    // Món dùng chung: userId = null. Không ghi đè nếu đã có (người dùng có thể đã sửa số).
    const existing = await prisma.food.findFirst({ where: { userId: null, name: x.name } });
    if (existing) {
      kept++;
      continue;
    }
    await prisma.food.create({
      data: {
        userId: null,
        name: x.name,
        nameEn: x.nameEn ?? null,
        source: "SEED",
        servingLabel: x.serving,
        servingGram: x.gram ?? null,
        kcal: x.kcal,
        proteinG: x.p ?? null,
        carbG: x.c ?? null,
        fatG: x.f ?? null,
      },
    });
    added++;
  }

  console.log(`✓ Món ăn: thêm ${added}, giữ nguyên ${kept} (tổng ${all.length})`);
  console.log(`  ${INGREDIENTS.length} nguyên liệu (theo 100 g) · ${DISHES.length} món nấu sẵn (theo khẩu phần)`);
  console.log("⚠️  Số liệu là ƯỚC TÍNH — sửa lại trong app nếu biết số chính xác hơn.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
