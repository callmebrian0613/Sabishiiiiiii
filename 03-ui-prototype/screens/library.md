# Library — SCR-05, SCR-06, SCR-07

## SCR-05 — `/library` Danh sách 907 bài

**Vai:** Người tập  |  **US:** US-004  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- Tab Thư viện trong bottom nav.
- Từ `/library/body` khi chọn nhóm cơ.
- Từ `/plan/day/[dow]` khi tap "Thêm bài".

### Đọc dữ liệu
- `ExerciseLibrary` — 907 bài (strength, stretching, plyometric, strongman) + 10 cardio custom + 1 pike push-up.
- Ảnh phục vụ qua jsdelivr CDN.

### Bố cục

```
┌──────────────────────────────┐
│ [🔍 Tìm bài tập ___________] │
│                              │
│ [ Lọc ⚙️ ]                   │  ← mở bottom sheet lọc
│   Nhóm cơ: Ngực              │  ← chip tag các bộ lọc đang chọn
│   Dụng cụ: Tạ đòn            │
│                              │
│ ┌───┐ Bench Press (Barbell)  │
│ │🖼️ │ Compound · Intermediate │
│ └───┘                        │
│ ┌───┐ Incline Bench Press    │
│ │🖼️ │ Compound · Intermediate │
│ └───┘                        │
│  ...                         │
│                              │
│ [ Trang trước ] 1/18 [ Sau ] │
└──────────────────────────────┘
```

### Lọc
- Bottom sheet lưới chip, **không** dùng hàng chip kéo ngang (BR-20 + decision log: 14 chip cần kéo ngang quá khó bấm).
- Tiêu chí: nhóm cơ, dụng cụ, trình độ, loại bài (`kind`).
- Nhiều lựa chọn OR trong cùng 1 tiêu chí.

### Thao tác
- Tap card → `/exercise/[slug]` (SCR-07).
- Khi vào từ `/plan/day/[dow]` → tap card = chọn bài đó về plan, không mở chi tiết.

### Trạng thái rỗng
- "Không có bài nào khớp bộ lọc" + nút **Xoá bộ lọc**.

### Lưu ý
- Hướng dẫn 907 bài **đang là tiếng Anh** — dịch tuỳ chọn (US-004 backlog note).

---

## SCR-06 — `/library/body` Chọn theo hình cơ thể

**Vai:** Người tập  |  **US:** US-004  |  **Trạng thái:** ✅ Đang chạy

### Bố cục
```
┌──────────────────────────────┐
│ Chọn nhóm cơ muốn tập        │
│                              │
│    (hình người)              │
│    ├─ Tap vùng ngực ──────┐  │
│    ├─ Tap vùng tay sau ──┤  │
│    └─ Tap vùng đùi trước ─┘  │
│                              │
│   [ Tìm bài cardio ]         │
└──────────────────────────────┘
```

### Thao tác
- Tap vùng cơ → điều hướng về `/library?primaryMuscle=X`.
- Nút **Cardio** → `/library?kind=CARDIO`.

### Lưu ý
- Dùng library `react-body-highlighter`.

---

## SCR-07 — `/exercise/[slug]` Chi tiết 1 bài

**Vai:** Người tập  |  **US:** US-004  |  **Trạng thái:** ✅ Đang chạy

### Bố cục

```
┌──────────────────────────────┐
│ Bench Press                  │
│ 🇻🇳 Đẩy ngực với tạ đòn        │  ← nameVi nếu có
│                              │
│ ┌──────────────────────────┐ │
│ │  [carousel ảnh: 2 ảnh]   │ │
│ │  start pos  │  end pos   │ │
│ └──────────────────────────┘ │
│                              │
│ 🏷️ Compound  🏋️ Barbell       │  ← badge metadata
│ Primary: Chest               │
│ Secondary: Triceps, Front deltoids
│ Level: Intermediate          │
│                              │
│ Hướng dẫn:                   │
│ 1. Lie flat on bench, grip   │
│    bar slightly wider than   │
│    shoulder width...         │
│ 2. ...                       │
│                              │
│ [▶ Video]                    │  ← youtube thumbnail nếu có
└──────────────────────────────┘
```

### Đọc dữ liệu
- `ExerciseLibrary` row theo slug.

### Thao tác
- Không có thao tác ghi dữ liệu — trang read-only.
- Nút **Thêm vào plan** (tuỳ chọn) nếu vào từ context có plan active.

### Trạng thái đặc biệt
- Hướng dẫn tiếng Anh. Nếu có `instructionsVi` thì hiện cả 2 với toggle.
- Không có video → ẩn khối video.
