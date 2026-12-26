# Progress — SCR-13, SCR-14, SCR-20

## SCR-13 — `/progress` Tiến độ

**Vai:** Người tập  |  **US:** US-008, US-009, US-011  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- Link từ Home + từ `/me`.
- Không có tab riêng trong bottom nav.

### Bố cục

```
┌──────────────────────────────┐
│ Khoảng: [4 tuần] 12 tuần ALL │
│                              │
│ ─ Khối lượng tập theo tuần ─ │
│ (biểu đồ cột SVG)            │
│  █ █ █ █                     │
│  █ █ █ █ █                   │
│  T47 T48 T49 T50 T51         │
│                              │
│ ─ 1RM ước tính từng bài ──── │
│ Bench Press     82kg  ▲ +4kg │
│ Squat          110kg  ▲ +2kg │
│ Deadlift       140kg  ·      │
│ OHP             52kg  ▼ -1kg │
│   [ Xem chi tiết → ]         │  → SCR-14
│                              │
│ ─ Kỷ lục mới (30 ngày) ────── │
│ 🏆 Bench Press 80kg × 5      │
│ 🏆 Squat 105kg × 3           │
│                              │
│ ─ Mục tiêu đang theo ─────── │
│ 🎯 Cân nặng 65kg            │
│    Hiện: 68.5kg · 70% · ⚡ Đúng tiến độ
│ 🎯 Bench 1RM 90kg           │
│    Hiện: 82kg · 60% · ⚡ Đúng tiến độ
│    [ + Thêm mục tiêu ]       │
│                              │
│ ─ Khám phá riêng ─────────── │
│ 🧬 Gym DNA →                 │  → SCR-20
└──────────────────────────────┘
```

### 1RM Epley (BR-03)
`1RM = kg × (1 + reps/30)`. **Chỉ tính set ≤ 12 reps**. Mỗi buổi lấy set tốt nhất.
Bài không tạ (pull-up) → dùng số rep cao nhất thay cho 1RM.

### Mũi tên và màu
- ▲ xanh = tăng · ▼ đỏ = giảm · · trung tính = không đổi
- **Luôn kèm mũi tên + dấu, không dựa riêng vào màu** (BR-16 — accessible).

### Mục tiêu (BR-25, 26)
- 3 loại: WEIGHT / LIFT / SESSIONS_PER_WEEK.
- **1 active mỗi loại** (BR-26).
- Hướng tăng/giảm suy ra từ `startValue` vs `value` (BR-25).
- Trạng thái: Đã đạt (achievedAt set) / Đúng tiến độ / Chậm tiến độ.
- Chặn tạo khi chưa có dữ liệu nền.

### Thao tác
- `createTarget({ kind, value, startValue, libraryId?, deadline? })`
- `deleteTarget({ id })`

---

## SCR-14 — `/progress/[slug]` Tiến độ 1 bài

**Vai:** Người tập  |  **US:** US-008  |  **Trạng thái:** ✅ Đang chạy

### Bố cục

```
┌──────────────────────────────┐
│ Bench Press — tiến độ        │
│                              │
│ ─ 1RM theo thời gian ─────── │
│ (biểu đồ đường SVG)          │
│  tooltip khi hover            │
│                              │
│ ─ Lịch sử tập bài này ─────── │
│ 23/12: 65×8, 65×8, 65×6      │
│ 20/12: 62.5×10, 62.5×10...   │
│ 17/12: 60×10, 60×10, 60×8    │
│ ...                          │
└──────────────────────────────┘
```

### Đọc dữ liệu
- Tất cả `SessionSet` của user với `libraryId` khớp slug.
- Tính 1RM Epley mỗi buổi theo BR-03.

---

## SCR-20 — `/progress/dna` Gym DNA

**Vai:** Người tập  |  **US:** US-019  |  **Trạng thái:** ✅ Đang chạy (ẩn phần khi chưa đủ dữ liệu)

### Bố cục

```
┌──────────────────────────────┐
│ 🧬 Gym DNA — 12 tuần gần nhất│
│                              │
│ ⚠️ Phân tích thống kê, không  │
│   phải khoa học. Tương quan ≠ │
│   nhân quả.                  │
│                              │
│ ─ Bài nào đang lên / tụt ──── │
│ 📈 Squat          +1.2kg/tuần│
│ 📈 Deadlift       +0.8kg/tuần│
│ ➡️ Bench Press    đứng yên   │
│ 📉 OHP            -0.3kg/tuần│
│ (cỡ mẫu: 24 tuần dữ liệu)    │
│                              │
│ ─ Nghỉ lâu có giữ rep? ────── │
│ So 2 set liên tiếp cùng mức: │
│ Nghỉ 2-3 phút: giữ 92% reps  │
│ Nghỉ 3+ phút:  giữ 96% reps  │
│ (cỡ mẫu: 48 cặp set)         │
│ ⚠️ Chưa kết luận được gì.    │
│                              │
│ ─ Ngủ có ảnh hưởng tạ? ─── ─ │
│ Khi ngủ < 6h, cùng mức tạ    │
│ RPE trung bình tăng 0.8 điểm │
│ (cỡ mẫu: 18 ngày có logging) │
│                              │
│ (phần nghỉ theo bài: CHƯA ĐỦ │
│  DỮ LIỆU — cần ≥ 20 cặp set, │
│  bạn đang có 12. Tiếp tục    │
│  tập và quay lại sau.)       │
└──────────────────────────────┘
```

### Ngưỡng dữ liệu (BR-30)
- ≥ 20 cặp set cho phân tích nghỉ
- ≥ 12 set mỗi nhóm cho phân tích giấc ngủ
- ≥ 4 tuần cho xu hướng 1 bài
- **Dưới ngưỡng → ẩn hẳn phần đó**, không hiện con số vô nghĩa.

### Nguyên tắc trình bày
- Mọi kết quả nói rõ là **tương quan**, kèm **cỡ mẫu**.
- Mỗi phần có câu "Chưa kết luận được gì" / "Không thể khẳng định nhân quả".
- **Làm bằng thống kê thuần, không gọi AI** (decision log: tất định hơn, không tốn credit).

### BR liên quan
- BR-30 (ngưỡng dữ liệu tối thiểu)

### Trạng thái rỗng
- User mới / dưới ngưỡng ở tất cả 3 phần → hiện màn "Chưa đủ dữ liệu" + hướng dẫn cần ghi gì để mở khoá.
