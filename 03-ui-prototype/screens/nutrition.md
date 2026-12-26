# Nutrition — SCR-15, SCR-16

## SCR-15 — `/nutrition` Nhật ký ăn uống

**Vai:** Người tập  |  **US:** US-013  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- Tab Ăn uống trong bottom nav.

### Đọc dữ liệu
- `FoodLog` của user trong ngày đang xem.
- `DailyCalorie.waterMl` của ngày.
- Mục tiêu kcal/macros tính theo BMR (BR-06) + điều chỉnh mục tiêu tập (BR-07).

### Bố cục

```
┌──────────────────────────────┐
│ [◀] Chủ Nhật 26/12 [▶ hoặc  │
│     ngày tương lai BỊ CHẶN]  │
│                              │
│ ─ Hôm nay ─────────────────  │
│ 🍽️ 1,420 / 2,100 kcal        │
│ 🥩 92g đạm · 🍞 165g carb    │
│ 🥑 48g béo                   │
│ [thanh tiến độ các cột]      │
│                              │
│ 💧 Nước 1,200 / 2,000 ml     │
│  [+200] [+330] [+500]        │
│                              │
│ ─ Sáng (420 kcal) ─ [+Thêm]  │
│  Phở bò · 1 tô · 380 kcal    │
│  Cà phê đen · 1 ly · 40 kcal │
│                              │
│ ─ Trưa (580 kcal) ─ [+Thêm]  │
│  Cơm tấm sườn · 1 đĩa · 580  │
│  🏷️ AI                        │  ← nhãn AI cam
│                              │
│ ─ Tối (420 kcal) ─ [+Thêm]   │
│  ...                         │
│                              │
│ ─ Ăn vặt (0 kcal) ─ [+Thêm]  │
│  Chưa có món                 │
└──────────────────────────────┘
```

### Tính mục tiêu
- BMR Mifflin-St Jeor (BR-06) × hệ số vận động + calo buổi tập hôm nay
- Điều chỉnh theo goal (BR-07): BUILD_MUSCLE +250 · STRENGTH +200 · LOSE_FAT −400 · còn lại 0
- Protein mục tiêu: 1.6 g/kg cân nặng (BR-32)
- Nước mục tiêu: 2000 ml (BR-32)

### Trạng thái đặc biệt
- Thiếu dữ liệu tính BMR (cân nặng / chiều cao / năm sinh / sex) → thẻ tổng hiện "Chưa đủ hồ sơ" + nút điền thẳng (BR-33).
- Không cho chọn ngày tương lai (BR-18).

### Thao tác
- `logFood`, `quickAddFood`, `updateFoodLogQuantity`, `deleteFoodLog`
- `saveWater({ date, delta })` → UPSERT `DailyCalorie.waterMl`
- `updateFood(foodId, patch)` — nếu food dùng chung (`userId=null`) → tạo bản sao riêng (BR-22)

---

## SCR-16 — Bottom sheet thêm món

**Vai:** Người tập  |  **US:** US-013, US-017  |  **Trạng thái:** ✅ Đang chạy

Mở từ SCR-15 khi tap **+ Thêm** trong 1 bữa. Không dùng URL — state client.

### Bố cục

```
┌──────────────────────────────┐
│ ──────── (drag handle) ──────│
│ Thêm vào Trưa                │
│                              │
│ [📷 Chụp ảnh món ăn]         │  ← chỉ hiện khi có AI key
│                              │
│ ─ hoặc ───────────────────── │
│                              │
│ [🔍 Tìm món _______________] │
│  Phở bò                      │
│  Phở gà                      │
│  Phở chay                    │
│                              │
│ [+ Tự nhập món mới]          │  ← luôn hiển thị
└──────────────────────────────┘
```

### 3 nhánh

#### 1. Tìm trong thư viện
- Ô tìm filter **client-side**, không gọi API mỗi ký tự.
- Match theo `nameViAscii` — gõ "pho bo" vẫn ra "Phở bò".
- Tap món → sheet con hỏi quantity → `logFood`.

#### 2. Tự nhập
- Form: tên, servingLabel, kcal, protein, carb, fat.
- Lưu: tạo `Food` với `userId=me, source=USER` → `logFood`.
- Khoảng hợp lệ: kcal 0–5000, macros 0–500g per khẩu phần.

#### 3. Chụp ảnh (AC-16) — chỉ hiện khi có AI key

```
┌──────────────────────────────┐
│ [📷 Chụp lại]  [🖼️ Chọn]     │
│                              │
│ (ảnh preview)                │
│                              │
│ Món gì? [________________]   │
│ Nấu/gọi thế nào? [________]  │
│                              │
│   [ Phân tích ảnh ]          │
└──────────────────────────────┘
```

Khi tap **Phân tích**:
1. Resize client 1024px JPEG (< 1 MB — giới hạn Server Action).
2. Gửi tới `estimatePhoto(imageBase64, description, mealType)`.
3. AI trả về list món: `[{ name, servings, kcal, proteinG, carbG, fatG, confidence, note }]`.
4. Mở **form sửa** — người dùng chỉnh được tất cả (BR-23).
5. Nút **Ghi vào nhật ký** → `logAiFoods` → `FoodLog.source = AI`, `foodId = null`.

### BR liên quan
- BR-21 (chụp lại số liệu)
- BR-22 (món dùng chung → bản sao khi sửa)
- BR-23 (AI không tự lưu)
- BR-24 (mô tả thắng ảnh)
- BR-33 (thông báo thiếu thông tin cụ thể)

### Trạng thái đặc biệt
- Tìm không ra → nút **+ Tự nhập** hiển thị lớn, mang theo từ khoá vừa gõ.
- AI timeout / lỗi → VI error "Không nhận dạng được, vui lòng thử lại hoặc nhập thủ công". Không ghi gì.
- User đóng sheet trước khi confirm → không lưu gì (BR-23).

### Lưu ý
- Nhãn **AI** cam trên FoodLog để phân biệt số máy đoán vs số người nhập.
- Món AI **không tạo** Food row để khỏi rác thư viện (BR-23); khẩu phần ghép vào tên: "Cơm tấm sườn (1 đĩa)".

### Test case
TC-NUT-01..11, TC-AI-01..06
