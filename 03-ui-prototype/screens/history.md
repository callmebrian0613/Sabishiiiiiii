# History — SCR-12 `/history`

**Vai:** Người tập  |  **US:** US-007  |  **Trạng thái:** ✅ Đang chạy

## Lối vào
- Tab Lịch sử trong bottom nav.

## Đọc dữ liệu
- `WorkoutSession` của user trong tháng đang xem.
- `PlanDay` của plan active để tính **ngày bỏ lỡ** (BR-05).

## Bố cục

```
┌──────────────────────────────┐
│ [◀] Tháng 12 / 2026 [▶]      │
│                              │
│ T2  T3  T4  T5  T6  T7  CN   │
│  1   2   3   4   5   6   7   │
│  ✅  ✅  🛌  ✅  ❌   ·   ·   │  ← dấu theo trạng thái
│  8   9  10  11  12  13  14   │
│  ✅  🛌  ✅  ✅  ❌   ·   ·   │
│ 15  16  17  18  19  20  21   │
│ ...                          │
│                              │
│ ─────────────────────────    │
│ Thống kê tháng này           │
│   Số buổi:     18            │
│   Số set:      182           │
│   Ngày bỏ lỡ:  3             │
│                              │
│ (KHÔNG hiện tổng khối lượng  │
│  tạ — đã gỡ theo yêu cầu)    │
└──────────────────────────────┘
```

## Chú thích icon
- ✅ Có buổi tập (có SessionSet)
- 🛌 Ngày nghỉ theo plan (`PlanDay.restDay = true`)
- ❌ Ngày bỏ lỡ (BR-05)
- `·` Không có lịch / chưa đến

## Ngày bỏ lỡ (BR-05)
Thoả **cả 4**:
1. Có lịch tập theo plan đang dùng (PlanDay không phải rest)
2. Đã qua (date < today)
3. Từ buổi tập đầu tiên của user trở đi (không tính thời gian trước khi user bắt đầu)
4. Không có WorkoutSession nào vào ngày đó

## Thao tác
- Chuyển tháng trước / sau.
- Tap ngày có buổi → chuyển sang `/session/[id]` (chế độ xem lại).

## Trạng thái đặc biệt
- Tháng không có buổi nào → vẫn hiện lịch, không có thống kê.
- User mới chưa có buổi → gợi ý "Ghi buổi đầu tiên" → về Home.

## Quyết định đáng ghi nhớ
- **Bỏ "tổng khối lượng tạ"** khỏi thống kê theo yêu cầu người dùng (decision log). Người dùng thấy không có ý nghĩa khi xem lại lịch sử.
- **Chuyển từ danh sách dài sang lịch theo tháng** — 1 năm ~300 buổi = 15 trang danh sách; lịch theo tháng = 12 màn hình.

## BR liên quan
- BR-05 (ngày bỏ lỡ)
- BR-27 (notes editable sau khi finish — khi vào xem lại)

## Test case
TC-WRK-14, 15
