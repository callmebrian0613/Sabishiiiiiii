# Test Cases — Plan (SCR-08, 09, 10, 10a, 10b)

> **Ghi chú:** TC thủ công, chạy trên browser thật.

---

### TC-PLN-01 — List plan hiện active + archived, active trên

**Priority:** P1  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có 1 active + 2 archived plan
**Steps:** Open `/plan`
**Expected:** Plan active có badge xanh ở trên. Plan archived xếp dưới.

---

### TC-PLN-02 — Activate plan deactivate cũ + activate mới

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-10  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có Plan A active, Plan B archived
**Steps:** Trên `/plan` tap Activate Plan B → confirm modal
**Expected:** DB: Plan A active=false, Plan B active=true. Count active=true per user luôn = 1.

---

### TC-PLN-03 — Edit PlanDay label + muscleGroups lưu

**Priority:** P1  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/plan/day/2` (Thứ 3)
**Steps:** Đổi label 'Push A' → 'Chest + Tris', thêm chip 'TRICEPS', Save
**Expected:** DB PlanDay updated. Card Home phản ánh label + chip mới.

---

### TC-PLN-04 — Add exercise default theo BR-09

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-09  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên plan day editor
**Steps:** Tap 'Thêm bài' → search 'curl' → chọn Barbell Curl → Save
**Expected:** PlanExercise insert với `orderIdx = max + 1`. Target: 3 set × 8-12 reps, nghỉ 75s (isolation, BR-01 + BR-09).

---

### TC-PLN-05 — Reorder PlanExercise persist orderIdx

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanDay có 3 bài thứ tự A, B, C
**Steps:** Drag B lên trên A → confirm thứ tự B, A, C
**Expected:** DB orderIdx: B=0, A=1, C=2.

---

### TC-PLN-06 — Rest day toggle ẩn exercises trên Home

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanDay có 3 PlanExercise
**Steps:** Toggle 'Ngày nghỉ' bật → Save → về Home ngày đó
**Expected:** Home hiện 'Ngày nghỉ'. PlanExercises **vẫn giữ** trong DB (restore được khi tắt nghỉ).

---

### TC-PLN-07 — dayOfWeek Mon=1..Sun=7 (BR-11)

**Priority:** P2  |  **US:** US-005  |  **BR:** BR-11  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Plan có 7 PlanDay
**Steps:** Check dayOfWeek của mỗi ngày
**Expected:** Mon=1, Tue=2, ..., Sun=7. Home đúng theo ngày local (không nhầm với JS `getDay()` trả 0=Sun).

---

### TC-PLN-08 — Custom plan builder tạo từ đầu

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/plan/new`
**Steps:** Nhập tên 'My PPL' → confirm
**Expected:** Tạo WorkoutPlan với `fromTemplateId=NULL` (custom), 7 PlanDay rỗng. Plan cũ tắt active trong transaction.

---

### TC-PLN-09 — Delete archived plan cascade

**Priority:** P3  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Archived plan với PlanDay + PlanExercise
**Steps:** Tap Delete trên archived plan → confirm
**Expected:** WorkoutPlan + PlanDay + PlanExercise DELETED (cascade). WorkoutSession giữ với planDayId=NULL (SetNull).

---

### TC-PLN-10 — Không xoá được active plan

**Priority:** P3  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên plan active
**Steps:** Thử tap Delete trên plan active
**Expected:** Nút Delete disabled hoặc hiện error 'Activate plan khác trước'.

---

### TC-PLN-11 — Templates filter theo level + goal + days

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/templates`
**Steps:** Filter BEGINNER + LOSE_FAT + 3 ngày
**Expected:** List thu hẹp còn templates khớp. Tick 'Đang dùng' trên plan hiện hành nếu match.

---

### TC-PLN-12 — Rename plan save tên mới

**Priority:** P3  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/plan`
**Steps:** Tap icon edit cạnh tên → đổi 'My PPL' → 'My Push Pull Legs' → Save
**Expected:** `WorkoutPlan.name` cập nhật. Hiển thị trên card Home.
