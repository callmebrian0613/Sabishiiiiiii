# Session — SCR-11 `/session/[id]`

**Vai:** Người tập  |  **US:** US-003, US-006  |  **Trạng thái:** ✅ Đang chạy
**Màn phức tạp nhất của app.**

## Lối vào
- Từ Home khi tap **Bắt đầu buổi** (tạo mới) hoặc **Tiếp tục** (resume).
- Từ `/history` khi tap vào ngày đã tập (xem lại, read-only).

## Đọc dữ liệu
- `WorkoutSession` theo id.
- `PlanDay` + `PlanExercise` của ngày.
- **Lần trước**: `SessionSet` gần nhất của mỗi `exerciseId` từ session khác của cùng user.
- Rest duration theo BR-01 3-tier.

## Bố cục

```
┌──────────────────────────────┐
│ Thứ Ba · 26/12 · Push A      │
│ ⏱️ 42:15 (đồng hồ chạy)       │
│                              │
│ ┌──────────────────────────┐ │
│ │ 1. Bench Press          │ │
│ │ ┌───┬────────┬────┬────┐│ │
│ │ │Set│Lần trc │ Kg │Reps││ │
│ │ ├───┼────────┼────┼────┤│ │
│ │ │ 1 │60kg×10 │ 65 │ 10 │✓│ │ ← hoàn tất
│ │ │ 2 │60kg×9  │ 65 │ 10 │✓│ │
│ │ │ 3 │60kg×8  │ 65 │  8 │⬜│ │ ← đang nhập
│ │ │ 4 │60kg×6  │    │    │⬜│ │
│ │ └───┴────────┴────┴────┘│ │
│ │ [💬 Ghi chú bài này]    │ │
│ └──────────────────────────┘ │
│                              │
│ ⏲️ Đồng hồ nghỉ 2:30         │
│   [−15s] [Skip] [+15s]       │
│                              │
│ ┌──────────────────────────┐ │
│ │ 2. OHP (đang thu gọn)   │ │  ← bài đã xong thu gọn
│ │ ✓ 4/4 set                │ │
│ └──────────────────────────┘ │
│                              │
│ [Kết thúc buổi]              │
└──────────────────────────────┘
```

## Form theo kind

### STRENGTH — kg · reps · RPE
- Ô Kg: `number`, bước 0.25, chấp nhận dấu phẩy. Khoảng 0–500.
- Ô Reps: `number` nguyên. Khoảng 0–200.
- RPE (tuỳ chọn): 1–10, hiện dạng chip.

### CARDIO — form riêng theo loại máy (BR-13)
- Thời lượng (giây), quãng đường (m), nhịp tim TB/max, calo tiêu hao.
- **Treadmill** → thêm ô Độ dốc (%).
- **Bike / Elliptical / Rower / Stair** → thêm ô Mức kháng lực (1–30).
- Gửi sai loại thì server bỏ qua, không lưu (BR-13).

### STATIC (plank) — duration thay reps
- Dù library ghi `kind = STRENGTH`, nếu `force = STATIC` → form hiện ô **Thời gian giữ (giây)** thay cho Kg × Reps.

## Thao tác
- `logSet({ sessionId, libraryId, setNumber, weightKg, reps, rpe, ... })`
- `recordRest({ setId, restSec })` — ghi nghỉ **thực tế** (không phải nghỉ dự kiến)
- `updateSetNote({ setId, note })` — ≤ 300 ký tự (BR-27)
- `updateSessionNote({ sessionId, note })` — ≤ 1000 ký tự (BR-27)
- `deleteSet({ setId })`
- `finishSession({ sessionId })` → UPDATE `endedAt`
- `deleteSession({ sessionId })`

## Đồng hồ nghỉ (BR-01)
- Tự chạy sau mỗi set STRENGTH.
- Thời gian = tier 1 `PlanExercise.targetRestSec` → tier 2 `ExerciseLibrary.defaultRestSec` → tier 3 `User.defaultRestSec` (90s).
- ±15s, Skip. Beep + rung + browser notification khi hết.
- **Wake Lock API** giữ màn hình sáng.
- Khi hết giờ: ghi `SessionSet.restSec = elapsed thực tế`, không phải thời gian dự kiến.

## Kết thúc buổi
- Chưa ghi set nào → **xoá luôn buổi** (BR-12). Toast: "Buổi không có dữ liệu, đã huỷ".
- Có ít nhất 1 set → UPDATE `endedAt`. Chuyển sang **chế độ xem lại**:
  - Không ghi thêm set được.
  - `SessionSet.notes` **khoá** (BR-27).
  - `WorkoutSession.notes` **vẫn sửa được** (BR-27).

## Trạng thái đặc biệt
- Bài xong hết set → thẻ **tự thu gọn**.
- Session không có `planDayId` (ad-hoc, không theo plan) → cho user thêm bài tự do.
- Bài STRENGTH không có mức tạ trước đó → cột "Lần trước" hiện `—`.

## BR liên quan
- BR-01 (3-tier rest)
- BR-12 (buổi rỗng tự xoá)
- BR-13 (cardio theo loại máy)
- BR-14 (pace cần distance)
- BR-27 (ghi chú khoá sau khi finish)

## Test case
TC-WRK-01..15, TC-RST-01..08
