# Test Cases — Home (SCR-04 `/`)

> **Ghi chú:** TC thủ công, chạy trên browser thật. Không có framework.

---

### TC-HOM-01 — Hôm nay có buổi hiện card đúng

**Priority:** P1  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Plan active, dayOfWeek hôm nay = ngày Push A
**Steps:** Open `/`
**Expected:** Hiện plan.name + label 'Push A' + chip muscleGroups + danh sách bài kèm `targetSets × targetReps` + nút 'Bắt đầu buổi'.

---

### TC-HOM-02 — Ngày nghỉ hiện card 'Rest day'

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanDay hôm nay restDay=true
**Steps:** Open `/`
**Expected:** Hiện 'Ngày nghỉ' thay cho danh sách bài. Không có nút 'Bắt đầu'.

---

### TC-HOM-03 — Buổi đang dở hiện nút Tiếp tục

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** WorkoutSession với endedAt=NULL tồn tại cho hôm nay
**Steps:** Open `/`
**Expected:** Nút đổi thành 'Tiếp tục'. Tap dẫn về `/session/[existingId]`, **không** tạo session mới. DB session count cho today = 1.

---

### TC-HOM-04 — Trạng thái rỗng khi chưa có plan

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User chưa chọn plan (`WorkoutPlan.active = true` không có)
**Steps:** Open `/`
**Expected:** Hiện màn 'Chưa có lịch tập' + 2 nút: 'Bắt đầu với wizard' → `/onboarding` + 'Xem plan mẫu' → `/templates`.

---

### TC-HOM-05 — Khối 'Đáng lưu ý hôm nay' chỉ nêu dữ kiện

**Priority:** P2  |  **US:** US-020  |  **BR:** BR-29  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Hôm qua tập quads (< 48h) VÀ đêm qua SleepLog.minutes=330 (< 6h)
**Steps:** Open `/`
**Expected:** Hiện khối với 2 dòng: 'Đùi trước mới tập hôm qua', 'Đêm qua ngủ 5h30'. **KHÔNG** có câu 'bạn nên nghỉ' hay bất kỳ lời khuyên y tế nào. Giữ đúng BR-29.
