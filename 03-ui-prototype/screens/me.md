# Me — SCR-17, SCR-18, SCR-19

## SCR-17 — `/me` Chỉ số cơ thể

**Vai:** Người tập  |  **US:** US-010, US-020  |  **Trạng thái:** 🟡 Thiếu khối ảnh tiến độ (AC-19)

### Lối vào
- Tab Tôi trong bottom nav.

### Đọc dữ liệu
- `BodyMetric` của user (toàn bộ hoặc n ngày gần nhất).
- `DailyCalorie` hôm nay.
- `SleepLog` của tối gần nhất.

### Bố cục

```
┌──────────────────────────────┐
│ [⚙️] Hồ sơ                    │  → /me/profile
│                              │
│ ─ Cân nặng ────────────────  │
│   68.5 kg                    │
│   (biểu đồ xu hướng 4 tuần)  │
│   -1.2 kg so với 4 tuần trước│
│                              │
│ ─ Năng lượng hôm nay ──────  │
│   Ước tính đốt: 2,100 kcal   │
│   Đã nạp:      1,420 kcal    │
│   Chênh:        -680 kcal    │
│   (±10% sai số — BR-06)      │
│                              │
│ ─ Giấc ngủ ────────────────  │
│   Đêm qua: 6h30 · 😊 4/5     │
│   TB tuần: 7h12              │
│                              │
│ ─ Số đo vòng ──────────────  │
│   Ngực  98 cm  Eo  80 cm     │
│   Tay   36 cm  Đùi 58 cm     │
│   Bắp chân 38 cm             │
│                              │
│ ─ Nhật ký theo ngày ───────  │
│ 26/12: 68.5 kg · 😊 ngủ 6h30 │
│ 25/12: 68.7 kg · · ngủ 7h    │
│ ...                          │
│                              │
│ [+ Ghi chỉ số hôm nay]       │  → mở SCR-18
│                              │
│ ⚠️ CHƯA CÓ ảnh tiến độ       │  ← 🟡 WIP (US-010, AC-19)
│   (R1 còn thiếu)             │
└──────────────────────────────┘
```

### Thao tác
- Tap **+ Ghi chỉ số hôm nay** → chuyển sang URL `/me?log=YYYY-MM-DD` → mở SCR-18.
- Tap từng dòng nhật ký → `/me?log=<ngày đó>` để sửa.

### BR liên quan
- BR-06 (BMR + hệ số)
- BR-08 (watch kcal = buổi tập, không phải cả ngày)
- BR-15 (BMI châu Á)
- BR-16 (màu theo mục tiêu)

### Trạng thái đặc biệt
- Thiếu dữ liệu tính BMR → thẻ "Năng lượng" hiện "Thiếu: cân nặng, chiều cao..." + nút dẫn thẳng (BR-33).
- Chưa có BodyMetric nào → thẻ cân nặng + số đo thay bằng CTA.

### Đề xuất chưa có
- 🟡 Khối **ảnh tiến độ** (AC-19) — cần quyết object storage (Supabase Storage vs Vercel Blob) + chính sách lưu nhạy cảm. Chưa code.

---

## SCR-18 — Bottom sheet ghi chỉ số

**Vai:** Người tập  |  **US:** US-010, US-020  |  **Trạng thái:** ✅ Đang chạy

Mở bằng `/me?log=YYYY-MM-DD`. Đóng xoá query param.

### Bố cục

```
┌──────────────────────────────┐
│ ──────── (drag handle) ──────│
│ Ghi chỉ số · 26/12/2026      │
│                              │
│ ─ Tab Cân nặng + Số đo ───── │
│ Cân nặng: [68,5____] kg      │
│ Ngực:    [98______] cm       │
│ Eo:      [80______] cm       │
│ Tay:     [36______] cm       │
│ Đùi:     [58______] cm       │
│ Bắp chân:[38______] cm       │
│                              │
│ ─ Tab Năng lượng ──────────  │
│ Calo buổi tập (đồng hồ):     │
│          [420____] kcal      │
│ (chỉ calo buổi tập, không    │
│  phải cả ngày — BR-08)       │
│                              │
│ ─ Tab Giấc ngủ ───────────── │
│ Giờ đi ngủ: [23:30]          │
│ Giờ dậy:    [06:00]          │
│ = 6h30                       │
│ Chất lượng: [😴 1-2-3-4-5 😊] │
│                              │
│ [Lưu]                        │
└──────────────────────────────┘
```

### Validate
- Chấp nhận dấu phẩy thập phân (`68,5` → `68.5`).
- Khoảng hợp lệ theo data dictionary.
- Nhập sai → báo lỗi tiếng Việt ngay dưới ô, giá trị cũ không mất.
- Ngày tương lai: không mở được sheet.
- Ngày > 3 năm trước: bị chặn (BR-18).

### Thao tác
- `saveBodyEntry({ date, weightKg, chestCm, ..., caloriesOut, bedTime, wakeTime, quality })` — **1 transaction, 3 bảng**:
  1. Nhóm Body → UPSERT `BodyMetric` (hoặc DELETE nếu hết trống — BR-17).
  2. `caloriesOut` → UPSERT `DailyCalorie` (hoặc DELETE nếu trống).
  3. `bedTime` + `wakeTime` cùng có → UPSERT `SleepLog` ở ngày **WAKE** (BR-28).

### Rule để trống = xoá (BR-17)
- Để trống ô nào → xoá giá trị đó.
- Xoá hết toàn tab → xoá bản ghi của ngày.

### BR liên quan
- BR-17 (trống = xoá)
- BR-18 (ngày today..-3 năm)
- BR-28 (sleep ngày WAKE, cần cả bedTime + wakeTime)

### Test case
TC-BOD-01..09

---

## SCR-19 — `/me/profile` Hồ sơ

**Vai:** Người tập  |  **US:** US-002  |  **Trạng thái:** ✅ Đang chạy

### Bố cục

```
┌──────────────────────────────┐
│ Hồ sơ                        │
│                              │
│ Giới tính: [ Nam / Nữ ]      │
│ Năm sinh:  [1995__]          │
│ Chiều cao: [172___] cm       │
│ Cân nặng ban đầu: [70,0] kg  │
│ Mức vận động:                │
│   ⚪ Ít vận động   (×1.2)    │
│   🔘 Vận động vừa  (×1.35)   │
│   ⚪ Vận động nhiều(×1.5)    │
│                              │
│ Nghỉ mặc định giữa set:      │
│   [90___] giây               │
│                              │
│ [Lưu]                        │
│                              │
│ ─ Nhắc nhở ─────────────── R2│
│ (thông báo + push: R2)       │
│                              │
│ ─ Tài khoản ──────────────── │
│ email@example.com            │
│ [Đăng xuất]                  │
└──────────────────────────────┘
```

### Thao tác
- `saveProfile({ sex, birthYear, heightCm, startWeightKg, activityFactor, defaultRestSec })`
- `signOut()` → Supabase sign out → redirect `/login`.

### Validate
- Chiều cao 100–250.
- Năm sinh 1900–năm hiện tại.
- defaultRestSec 15–600.

### Trạng thái đặc biệt
- Thiếu field → không chặn lưu, nhưng thẻ "Năng lượng" ở `/me` sẽ hiện "chưa đủ hồ sơ" (BR-33).

### Chưa làm — R2
- Toggle bật/tắt Web Push (AC-12).
- Chuyển ngôn ngữ.
- Xoá tài khoản.

### BR liên quan
- BR-06 (BMR cần các field hồ sơ)
- BR-33 (thiếu thông tin → nêu đúng)
