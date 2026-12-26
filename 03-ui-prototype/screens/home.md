# Home — SCR-04 `/`

**Vai:** Người tập  |  **US:** US-005, US-020  |  **Trạng thái:** ✅ Đang chạy

## Lối vào
- Tab Hôm nay trong bottom nav (mặc định).
- Đăng nhập xong + đã onboarding → tự về đây.

## Đọc dữ liệu
- Plan đang active của user (`WorkoutPlan.active = true`)
- Ngày trong tuần hôm nay (`dayOfWeek`, 1=Thứ 2 — BR-11)
- `PlanDay` của hôm nay + `PlanExercise` theo thứ tự
- `WorkoutSession` của hôm nay (nếu có) — để biết chưa bắt đầu / đang dở / đã xong
- Nhắc hồi phục: nhóm cơ đã tập trong 48h + `SleepLog` đêm qua
- Mục tiêu đang active + tiến độ

## Bố cục

```
┌──────────────────────────────┐
│ Chào buổi sáng, Hien 👋     │
│                              │
│ [Khối Đáng lưu ý hôm nay]    │  ← chỉ hiện khi có dữ kiện
│  • Đùi trước mới tập hôm qua │
│  • Đêm qua ngủ 5h30          │
│                              │
│ ┌──────────────────────────┐ │
│ │ Thứ Ba — Push A          │ │  ← plan.name · label ngày
│ │ 🏋️ Ngực · Vai · Tay sau   │ │  ← muscleGroups chip
│ │                          │ │
│ │ 1. Bench Press  4×8-12   │ │
│ │ 2. OHP          3×8-12   │ │
│ │ 3. Dips         3×AMRAP  │ │  ← Danh sách bài + target
│ │                          │ │
│ │   [Bắt đầu buổi]         │ │  ← CTA chính
│ └──────────────────────────┘ │
│                              │
│ [Khối mục tiêu đang theo]    │  ← tuỳ chọn, chỉ hiện khi có Target
└──────────────────────────────┘
```

## Thao tác
- Tap **Bắt đầu buổi** → `startSession(planDayId)` → chuyển sang `/session/[id]` (SCR-11)
- Buổi đang dở → nút đổi thành **Tiếp tục**
- Buổi đã xong → nút **Đã hoàn thành** (disabled) + link "Xem lại"

## Khối "Đáng lưu ý hôm nay" (AC-20)
- Hiện khi nhóm cơ hôm nay vừa tập trong 48h, hoặc đêm qua ngủ < 6h.
- **Chỉ nêu dữ kiện, không bảo người dùng nghỉ** (BR-29).
- Không đưa ra lời khuyên y tế — mốc 48h là ước lệ phổ biến.

## Trạng thái rỗng
- Chưa có plan → màn "Chưa có lịch tập" + 2 lối đi:
  - **Bắt đầu với wizard** → `/onboarding`
  - **Xem plan mẫu** → `/templates`
- Hôm nay là ngày nghỉ theo plan → thẻ "Ngày nghỉ" + gợi ý hồi phục nhẹ.

## BR liên quan
- BR-10 (1 plan active mỗi user)
- BR-11 (tuần từ Thứ 2)
- BR-29 (nhắc hồi phục chỉ nêu dữ kiện)

## Test case
TC-WRK-01, TC-AUT-13
