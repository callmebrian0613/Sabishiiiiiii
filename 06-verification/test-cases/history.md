# Test Cases — History (SCR-12 `/history`)

> **Ghi chú:** TC thủ công, chạy trên browser thật.

---

### TC-HIS-01 — Lịch tháng hiện đúng ngày có buổi

**Priority:** P1  |  **US:** US-007  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có 18 WorkoutSession trong tháng 12
**Steps:** Open `/history`
**Expected:** Lịch tháng 12 hiện ✅ trên 18 ô ngày tương ứng với `WorkoutSession.date`.

---

### TC-HIS-02 — Ngày bỏ lỡ thoả cả 4 điều kiện (BR-05)

**Priority:** P1  |  **US:** US-007  |  **BR:** BR-05  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Plan active có PlanDay dayOfWeek=2 (Thứ 3) không nghỉ. Thứ 3 tuần trước đã qua. User đã có ít nhất 1 buổi tập.
**Steps:** Open `/history` tháng chứa Thứ 3 đó
**Expected:** Ô Thứ 3 đó hiện ❌ (ngày bỏ lỡ). Stat "Ngày bỏ lỡ" trong tháng += 1.

---

### TC-HIS-03 — Ngày trước buổi tập đầu tiên KHÔNG tính bỏ lỡ

**Priority:** P2  |  **US:** US-007  |  **BR:** BR-05  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Buổi tập đầu tiên của user là 01/12
**Steps:** Open `/history` tháng 11
**Expected:** Không có ngày nào ❌ trong tháng 11 — dù plan active có PlanDay vào các ngày đó. BR-05 điều kiện 3.

---

### TC-HIS-04 — Rest day hiện 🛌, không tính bỏ lỡ

**Priority:** P2  |  **US:** US-007  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanDay dayOfWeek=4 (Thứ 5) có restDay=true
**Steps:** Open `/history`
**Expected:** Ô Thứ 5 hiện 🛌. Không tính vào Stat "Ngày bỏ lỡ".

---

### TC-HIS-05 — Chuyển tháng hoạt động

**Priority:** P3  |  **US:** US-007  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có buổi tập ở nhiều tháng
**Steps:** Tap ◀ tới tháng trước, ▶ tới tháng sau
**Expected:** Lịch cập nhật. Thống kê tháng cập nhật theo.

---

### TC-HIS-06 — KHÔNG hiện tổng khối lượng tạ

**Priority:** P2  |  **US:** US-007  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/history` tháng có buổi
**Steps:** Scroll + xem block "Thống kê tháng"
**Expected:** Thống kê chỉ hiện: Số buổi · Số set · Ngày bỏ lỡ. **KHÔNG** có "Tổng khối lượng tạ" (đã gỡ theo yêu cầu — ADR hiển thị trong decision log).
