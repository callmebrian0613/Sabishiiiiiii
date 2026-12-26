# Test Cases — Progress & Goals + Gym DNA (SCR-13, 14, 20)

> **Ghi chú:** TC thủ công, chạy trên browser thật.

## Progress + Goals — TC-PRG-01..09

---

### TC-PRG-01 — Chart khối lượng theo tuần + 1RM từng bài

**Priority:** P1  |  **US:** US-008  |  **BR:** BR-03  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có ≥ 4 tuần dữ liệu tập
**Steps:** Open `/progress` → chọn khoảng '4 tuần'
**Expected:** Hiện biểu đồ cột volume/tuần. Hiện list 1RM từng bài tính theo Epley (`kg × (1 + reps/30)`, chỉ set ≤ 12 reps — BR-03).

---

### TC-PRG-02 — PR history list

**Priority:** P1  |  **US:** US-009  |  **BR:** BR-04  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có 5 PR trong 30 ngày
**Steps:** Open `/progress` → section 'Kỷ lục mới'
**Expected:** Hiện 5 PR card sorted theo date DESC. Mỗi card: exercise + weight + date.

---

### TC-PRG-03 — Chart 1RM theo thời gian của 1 bài

**Priority:** P2  |  **US:** US-008  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** 10 SessionSet cho Bench Press trong 60 ngày
**Steps:** Open `/progress/bench-press`
**Expected:** Chart đường hiện estimated 1RM theo buổi. Tooltip hover + phím ←→ hoạt động. Bảng dữ liệu phía dưới (accessible).

---

### TC-PRG-04 — Tạo WEIGHT target (DOWN direction)

**Priority:** P1  |  **US:** US-011  |  **BR:** BR-25  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có BodyMetric với cân nặng gần đây = 70kg
**Steps:** Trên `/progress` → tap 'Thêm mục tiêu' → kind=WEIGHT, startValue=70, value=65, deadline=today+90d → Save
**Expected:** Target row tạo. Direction=DOWN tự suy ra từ `startValue > value` (BR-25).

---

### TC-PRG-05 — Status ACHIEVED khi current ≤ target (direction DOWN)

**Priority:** P1  |  **US:** US-011  |  **BR:** BR-25  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** WEIGHT target start=70, value=65. Latest BodyMetric.weightKg = 64.5
**Steps:** Open `/progress`
**Expected:** Target badge = 'Đã đạt' (green). `Target.achievedAt` được set (không NULL).

---

### TC-PRG-06 — Status ON TRACK khi completion ≥ time rate

**Priority:** P2  |  **US:** US-011  |  **BR:** BR-25  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** WEIGHT 70→65, 90 ngày deadline. Ngày 30, current = 68 (40% done, 33% elapsed)
**Steps:** Check status
**Expected:** Status = 'Đúng tiến độ' (blue). Progress bar 40%.

---

### TC-PRG-07 — Status BEHIND khi completion < time rate - 10%

**Priority:** P2  |  **US:** US-011  |  **BR:** BR-25  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Cùng target. Ngày 60, current = 69 (20% done, 67% elapsed)
**Steps:** Check status
**Expected:** Status = 'Chậm tiến độ' (orange).

---

### TC-PRG-08 — Chỉ 1 active target per kind (BR-26)

**Priority:** P2  |  **US:** US-011  |  **BR:** BR-26  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có WEIGHT target đang active
**Steps:** Tạo WEIGHT target khác
**Expected:** Target cũ auto-deactivate OR modal 'Thay target cũ?'. DB có đúng 1 active WEIGHT target (BR-26).

---

### TC-PRG-09 — SESSIONS_PER_WEEK target không có deadline

**Priority:** P3  |  **US:** US-011  |  **BR:** BR-25  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên form tạo target
**Steps:** Chọn kind=SESSIONS_PER_WEEK
**Expected:** Ô deadline ẩn/disabled (BR-25). Save thành công không cần deadline.

---

## Gym DNA — TC-DNA-01..05

---

### TC-DNA-01 — Dưới ngưỡng xu hướng ẩn hẳn (BR-30)

**Priority:** P1  |  **US:** US-019  |  **BR:** BR-30  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User chỉ có 2 tuần dữ liệu tập Bench Press
**Steps:** Open `/progress/dna`
**Expected:** Section 'Xu hướng bài' hiện 'CHƯA ĐỦ DỮ LIỆU — cần ≥ 4 tuần, bạn đang có 2'. **Không** hiện con số vô nghĩa.

---

### TC-DNA-02 — Đủ ngưỡng xu hướng hiện kg/tuần

**Priority:** P1  |  **US:** US-019  |  **BR:** BR-30  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** ≥ 4 tuần dữ liệu Squat với 1RM tăng
**Steps:** Open `/progress/dna`
**Expected:** Hiện '📈 Squat +1.2kg/tuần' + cỡ mẫu + câu 'tương quan, không kết luận được gì'.

---

### TC-DNA-03 — Dưới ngưỡng nghỉ ẩn section

**Priority:** P2  |  **US:** US-019  |  **BR:** BR-30  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có < 20 cặp set liên tiếp cùng bài cùng tạ
**Steps:** Open `/progress/dna`
**Expected:** Section 'Nghỉ lâu có giữ rep?' ẩn hẳn.

---

### TC-DNA-04 — Dưới ngưỡng ngủ ẩn section

**Priority:** P2  |  **US:** US-019  |  **BR:** BR-30  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có < 12 set/nhóm có cả SleepLog đêm trước
**Steps:** Open `/progress/dna`
**Expected:** Section 'Ngủ có ảnh hưởng tạ?' ẩn hẳn.

---

### TC-DNA-05 — Mọi kết quả đều ghi cỡ mẫu + caveat

**Priority:** P2  |  **US:** US-019  |  **BR:** BR-30  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có đủ dữ liệu cho 1 trong 3 section
**Steps:** Open `/progress/dna`
**Expected:** Mỗi section hiện có luôn kèm (1) **cỡ mẫu** (vd 'cỡ mẫu: 48 cặp set') và (2) câu disclaimer kiểu 'tương quan, không kết luận được gì'. Giữ đúng BR-30.
