# Plan — SCR-08, SCR-09, SCR-10, SCR-10a, SCR-10b

## SCR-08 — `/onboarding` Wizard 4 bước

**Vai:** Người tập mới  |  **US:** US-005  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- User mới (`onboardingDone = false`) đăng nhập → tự về đây.
- Từ Home khi chưa có plan → qua CTA "Bắt đầu với wizard".

### Flow 4 bước

```
Bước 1: Trình độ
┌──────────────────────────┐
│ Bạn tập được bao lâu?    │
│  ⚪ Người mới (< 6 tháng) │
│  ⚪ Trung cấp (6-24 tháng)│
│  ⚪ Nâng cao (> 2 năm)    │
│                [Tiếp →]  │
└──────────────────────────┘

Bước 2: Mục tiêu
  BUILD_MUSCLE · LOSE_FAT · STRENGTH · ENDURANCE · GENERAL_FITNESS

Bước 3: Dụng cụ
  FULL_GYM · HOME_WITH_WEIGHTS · BODYWEIGHT_ONLY

Bước 4: Lịch
  Số buổi/tuần:   3 · 4 · 5 · 6
  Thời lượng:     30 · 45 · 60 · 90 phút

Kết quả: 3 plan mẫu điểm cao nhất kèm lý do
┌──────────────────────────────┐
│ ⭐ Full Body 3 ngày          │
│ 💡 Đúng mục tiêu BUILD_MUSCLE│
│    Đúng dụng cụ FULL_GYM     │
│    Đúng 3 buổi/tuần          │
│    [ Dùng plan này ]         │
└──────────────────────────────┘
```

### Thuật toán gợi ý (BR-02)
- **Loại thẳng** nếu: không đủ dụng cụ · level plan **cao hơn** user · số buổi/tuần plan **nhiều hơn** user.
- **Chấm điểm** phần còn lại: đúng goal +40 · dụng cụ +15 · level +20 · số buổi (+20, lệch 1 trừ 7) · thời lượng vừa +10, dài hơn trừ 5 mỗi 15 phút vượt · popularity 0–5.
- Lấy 3 plan điểm cao nhất.

### Thao tác
- `saveProfile` khi hoàn tất bước 4
- `choosePlan(templateId)` → clone → chuyển về Home

---

## SCR-09 — `/templates` 9 plan mẫu

**Vai:** Người tập  |  **US:** US-005  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- Từ Home khi chưa có plan.
- Từ `/plan` → tap "Đổi plan khác".

### Bố cục

```
┌──────────────────────────────┐
│ Plan mẫu                     │
│                              │
│ Lọc: [Beginner] [Fat loss]   │  ← chip lọc
│                              │
│ ┌──────────────────────────┐ │
│ │ Full Body 3 ngày         │ │
│ │ BEGINNER · BUILD_MUSCLE  │ │
│ │ 3 buổi/tuần · 60 phút    │ │
│ │ [Chi tiết]  [Dùng plan]  │ │
│ └──────────────────────────┘ │
│ ...                          │
└──────────────────────────────┘
```

### Đọc dữ liệu
- 9 `WorkoutPlanTemplate`: Full Body 3d, Upper/Lower 4d, PPL 6d, Fat Loss 5d, Bodyweight 3d, etc.

### Thao tác
- Lọc theo level / goal / daysPerWeek.
- Tap **Chi tiết** → expand hiện lịch từng ngày + bài tập.
- Tap **Dùng plan** → `choosePlan(templateId)` (xử lý BR-10: tắt plan cũ trong transaction).

### Trạng thái đặc biệt
- Plan đang dùng được đánh dấu **✓ Đang dùng** thay cho nút.

---

## SCR-10 — `/plan` Plan của tôi

**Vai:** Người tập  |  **US:** US-005  |  **Trạng thái:** ✅ Đang chạy

### Bố cục

```
┌──────────────────────────────┐
│ [✏️] My PPL                   │  ← renamePlan
│                              │
│ ─ Thứ 2: Push A ─────────┐   │
│   🏋️ Ngực · Vai · Tay sau │   │
│   4 bài ·  [Sửa ngày →]  │   │
│ ──────────────────────────┘   │
│ ─ Thứ 3: Pull A ─────────┐   │
│   ...                     │   │
│ ─ Thứ 4: Nghỉ ─ 🛌 ──────┘   │
│ ...                          │
│                              │
│ [Đổi plan khác]              │  → /templates
└──────────────────────────────┘
```

### Thao tác
- Tap ngày → `/plan/day/[dow]` (SCR-10a).
- `renamePlan(name)`.
- "Đổi plan khác" → `/templates`.

---

## SCR-10a — `/plan/day/[dow]` Sửa 1 ngày

**Vai:** Người tập  |  **US:** US-005  |  **Trạng thái:** ✅ Đang chạy

### Bố cục

```
┌──────────────────────────────┐
│ Thứ 2                        │
│ Nhãn: [Push A_________]      │
│ Nhóm cơ: [+ Thêm chip]       │
│   [Ngực×] [Vai×] [Tay sau×]  │
│ [⬜ Ngày nghỉ]                │
│                              │
│ Bài tập:                     │
│ ┌──────────────────────────┐ │
│ │ ≡ 1. Bench Press  4×8-12 │ │  ← drag handle
│ │   Nghỉ 150s        [✏️][🗑️]│ │
│ └──────────────────────────┘ │
│ ...                          │
│ [+ Thêm bài]                 │  → mở library picker
└──────────────────────────────┘
```

### Thao tác
- `updateDay({ label, muscleGroups, restDay })`
- `addExercise({ libraryId })` — default theo BR-09
- `updateExercise({ targetSets, targetReps, targetRestSec })`
- `removeExercise`
- `moveExercise({ fromIdx, toIdx })` — cập nhật `orderIdx`

### Default khi thêm bài (BR-09)
- Cardio → theo `defaultDurationSec` của bài
- STRETCHING → 2 × 30 giây
- `force=STATIC` (plank) → 3 × 30 giây
- Còn lại → 3 × 8-12, nghỉ theo BR-01

---

## SCR-10b — `/plan/new` Tự tạo plan

**Vai:** Người tập  |  **US:** US-005  |  **Trạng thái:** ✅ Đang chạy

### Bố cục
```
┌──────────────────────────────┐
│ Tạo plan mới                 │
│ Tên: [___________________]   │
│                              │
│ ⚠️ Plan hiện tại (My PPL)   │
│    sẽ bị tắt active khi     │
│    plan mới được tạo.        │
│                              │
│   [Tạo plan rỗng]            │
└──────────────────────────────┘
```

### Thao tác
- `createCustomPlan({ name })` → tạo `WorkoutPlan` với 7 `PlanDay` rỗng → chuyển sang `/plan`.
- `fromTemplateId = null` → đánh dấu plan tự tạo.
- Chạy trong transaction: cũ tắt active + mới active (BR-10).
