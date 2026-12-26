# ADR-007 — Food library: seed 81 món + AI đắp phần thiếu

**Status:** Accepted
**Date:** 2026-12-23 (AC-15)
**Người quyết:** Hien Mai

## Context

AC-15 (nhật ký ăn uống) cần nguồn dữ liệu món Việt kèm dinh dưỡng. Plan ban đầu ghi "seed 150–200 món từ Bảng thành phần thực phẩm VN (Viện Dinh dưỡng)". Thực tế khảo sát:

- **Bảng thành phần thực phẩm VN (Viện Dinh dưỡng)** — có tồn tại nhưng **không có bản dữ liệu máy đọc được công khai**. Phải nhập tay.
- **Open Food Facts (VN)** — chỉ **1.774 sản phẩm**, toàn đồ đóng gói (sữa, bánh kẹo). Không có món nấu.
- **USDA FoodData Central** — tốt cho nguyên liệu phương Tây, **gần như không có món Việt**.
- **Dataset Việt trên GitHub / Kaggle** — không tồn tại dataset món Việt kèm dinh dưỡng.

## Decision

**3 lớp dữ liệu:**

1. **Seed 81 món Việt tự nhập** (`seed-foods.ts`):
   - 39 nguyên liệu theo 100 g (gạo, thịt, rau, dầu...) — số liệu khá sát.
   - 42 món nấu sẵn theo khẩu phần (phở, bún, cơm tấm...) — số liệu là **mức trung bình**, ước tính từ kiến thức AI, không phải chép.
2. **AI ước tính (AC-16)** cho món không có trong seed: chụp ảnh hoặc gõ tên → AI trả kcal + macros → user sửa → **lưu thành món riêng của user**.
3. **Open Food Facts** — dùng riêng cho quét mã vạch đồ đóng gói (sữa, whey, bánh). **Chưa làm** — nằm trong backlog.

**Số liệu seed là ƯỚC TÍNH**, tài liệu hoá rõ trong README của seed và cho user sửa được từng món.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **Nhập tay toàn bộ Bảng thành phần VN** | ~1000+ món, không khả thi với 1 người. |
| **Chỉ dùng AI mỗi lần tìm món** | Tốn credit, chậm. Món hay ăn thì seed là đủ. |
| **Dùng USDA làm nền** | Món Việt thiếu, số liệu không hợp (phở bò Việt khác beef noodle soup Mỹ). |

## Consequences

**Tích cực:**
- 81 món phủ phần lớn bữa ăn hằng ngày của chủ app.
- Món hiếm → AI đắp vào, dùng lâu list món của mỗi user tự đầy.
- `FoodLog` chụp lại số liệu lúc ghi (BR-21) → sửa `Food` sau không viết lại lịch sử.

**Tiêu cực:**
- Số liệu seed là **ước tính** — chính xác ±15-20%.
- Đã tài liệu hoá điều này trong UI (có thể cân nhắc thêm tooltip "ước tính" trên món seed).

**Rule đi kèm:**
- Món `userId=null` dùng chung (BR-22). User sửa → **tạo bản sao riêng**, không đụng bản gốc.
- Món AI (AC-16) có `FoodLog.source = AI`, **không tạo `Food` row** (BR-23).

## References

- US-013 (AC-15), US-017 (AC-16)
- BR-21, BR-22, BR-23
- `seed-foods.ts`
