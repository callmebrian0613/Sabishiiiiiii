# Test Cases — Library (SCR-05, 06, 07)

> **Ghi chú:** TC thủ công, chạy trên browser thật.

---

### TC-LIB-01 — Library hiện 907 bài + phân trang

**Priority:** P1  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** DB đã seed từ free-exercise-db
**Steps:** Open `/library`
**Expected:** Hiện danh sách card bài. Footer phân trang. Count ≥ 907.

---

### TC-LIB-02 — Search filter theo tên

**Priority:** P1  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/library`
**Steps:** Gõ 'bench' vào ô tìm
**Expected:** List thu hẹp còn các bài có 'bench' trong `name` hoặc `nameVi`. Bench Press đứng đầu.

---

### TC-LIB-03 — Lọc bottom sheet theo nhóm cơ + dụng cụ

**Priority:** P1  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/library`
**Steps:** Tap 'Lọc' → chọn chip 'Ngực' + 'Tạ đòn' → áp dụng
**Expected:** Danh sách chỉ hiện bài `primaryMuscle=CHEST` AND `equipment=BARBELL`. Chip tag hiện ở trên.

---

### TC-LIB-04 — Lọc Cardio ra ĐỦ 44 bài (BR-20)

**Priority:** P2  |  **US:** US-004  |  **BR:** BR-20  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/library`
**Steps:** Lọc theo kind=CARDIO
**Expected:** Hiện 44 bài (lọc theo `kind`). **KHÔNG** lọc theo `muscleGroup=CARDIO` (chỉ ra 9 bài). Giữ đúng BR-20.

---

### TC-LIB-05 — Trạng thái rỗng + nút xoá bộ lọc

**Priority:** P3  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/library`
**Steps:** Lọc tổ hợp không có kết quả (vd CHEST + JUMP_ROPE)
**Expected:** Hiện 'Không có bài nào khớp bộ lọc' + nút 'Xoá bộ lọc' — tap thì reset về ALL.

---

### TC-LIB-06 — Body picker chọn vùng cơ redirect về library

**Priority:** P2  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/library/body`
**Steps:** Tap vùng ngực trên hình người
**Expected:** Redirect `/library?primaryMuscle=CHEST`. Chip 'Ngực' active.

---

### TC-LIB-07 — Exercise detail hiện ảnh + hướng dẫn + metadata

**Priority:** P1  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Có bài 'bench-press' trong DB
**Steps:** Mở `/exercise/bench-press`
**Expected:** Hiện: `name` + `nameVi` (nếu có) + carousel 2 ảnh + badge COMPOUND/BARBELL/INTERMEDIATE + primaryMuscle + list hướng dẫn tiếng Anh.

---

### TC-LIB-08 — Exercise không có video thì ẩn khối video

**Priority:** P3  |  **US:** US-004  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Bài không có `videoUrl`
**Steps:** Mở trang chi tiết
**Expected:** Không hiện khối video, không hiện thumbnail trống.
