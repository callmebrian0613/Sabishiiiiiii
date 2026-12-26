# Test Cases — Body Entry + Profile (SCR-17, 18, 19)

> **Ghi chú:** TC thủ công, chạy trên browser thật.

## Body Entry — TC-BOD-01..10

---

### TC-BOD-01 — Upsert weight hôm nay tạo BodyMetric

**Priority:** P1  |  **US:** US-010  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Không có BodyMetric cho hôm nay
**Steps:** Trên `/me?log=<today>` → nhập weight 70 → Save
**Expected:** BodyMetric row insert: date=today, weightKg=70. Các cm field NULL.

---

### TC-BOD-02 — Upsert cùng ngày UPDATE không INSERT

**Priority:** P1  |  **US:** US-010  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** BodyMetric tồn tại cho ngày D với weight=70
**Steps:** Chọn ngày D → đổi weight thành 71 → Save
**Expected:** Cùng row updated: weightKg=71. Không duplicate (UNIQUE userId+date).

---

### TC-BOD-03 — Blank tất cả field DELETE BodyMetric

**Priority:** P1  |  **US:** US-010  |  **BR:** BR-17  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** BodyMetric tồn tại cho hôm nay
**Steps:** Xoá mọi field → Save
**Expected:** Row DELETE (BR-17). DB count cho today = 0.

---

### TC-BOD-04 — Save với watch kcal tạo DailyCalorie

**Priority:** P1  |  **US:** US-010  |  **BR:** BR-08  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên body entry form
**Steps:** Nhập caloriesOut=400 → Save
**Expected:** DailyCalorie row: caloriesOut=400, date=today. Daily calorie math dùng giá trị này thay cho app ước tính (BR-08).

---

### TC-BOD-05 — Save sleep tạo SleepLog với ngày WAKE đúng (BR-28)

**Priority:** P2  |  **US:** US-020  |  **BR:** BR-28  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Đi ngủ 23:00 hôm qua, dậy 07:00 hôm nay
**Steps:** Chọn ngày hôm nay → nhập bedTime=23:00, wakeTime=07:00 → Save
**Expected:** SleepLog.date = today (wake day — BR-28). minutes=480 (xử lý qua nửa đêm).

---

### TC-BOD-06 — Ngày tương lai bị chặn (BR-18)

**Priority:** P2  |  **US:** US-010  |  **BR:** BR-18  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/me`
**Steps:** Thử chọn ngày tương lai
**Expected:** Option tương lai disabled HOẶC server trả lỗi VI 'Không được chọn ngày tương lai' (BR-18).

---

### TC-BOD-07 — Ngày > 3 năm trước bị chặn (BR-18)

**Priority:** P3  |  **US:** US-010  |  **BR:** BR-18  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/me`
**Steps:** Thử date = today - 4 năm
**Expected:** Disabled HOẶC lỗi VI (BR-18).

---

### TC-BOD-08 — Dấu phẩy thập phân cho cm field (85,5 → 85.5)

**Priority:** P2  |  **US:** US-010  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên form
**Steps:** Nhập chest '85,5' → Save
**Expected:** BodyMetric.chestCm = 85.5.

---

### TC-BOD-09 — 3 bảng upsert trong 1 transaction atomic

**Priority:** P3  |  **US:** US-010  |  **BR:** BR-17  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Entry có weight + sleep + watch kcal
**Steps:** Simulate DB error giữa chừng → observe partial state
**Expected:** Hoặc cả 3 rows ghi HOẶC không có cái nào. Không partial write.

---

### TC-BOD-10 — Thẻ 'Năng lượng' nêu đúng field thiếu (BR-33)

**Priority:** P2  |  **US:** US-010  |  **BR:** BR-33, BR-06  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User chưa điền chiều cao
**Steps:** Open `/me`
**Expected:** Thẻ 'Năng lượng' hiện 'Thiếu: chiều cao' + nút dẫn thẳng tới ô chiều cao ở `/me/profile`. **Không** gộp thành câu chung "chưa đủ hồ sơ" (BR-33).

---

## Profile — TC-PRF-01..05

---

### TC-PRF-01 — Save profile cập nhật User row

**Priority:** P1  |  **US:** US-002  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/me/profile`
**Steps:** Đổi heightCm=172, activityFactor=1.35 → Save
**Expected:** User row updated. Thẻ 'Năng lượng' ở `/me` cập nhật BMR.

---

### TC-PRF-02 — Validate chiều cao 100-250

**Priority:** P2  |  **US:** US-002  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên profile form
**Steps:** Nhập heightCm=300 → Save
**Expected:** Lỗi VI 'Chiều cao không hợp lệ (100-250 cm)'. Không có DB write.

---

### TC-PRF-03 — defaultRestSec 15-600

**Priority:** P2  |  **US:** US-002  |  **BR:** BR-01  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên profile form
**Steps:** Nhập defaultRestSec=5 → Save
**Expected:** Lỗi VI 'Nghỉ mặc định phải 15-600 giây'. Không có DB write.

---

### TC-PRF-04 — Sign out clear session

**Priority:** P2  |  **US:** US-002  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/me/profile`
**Steps:** Tap 'Đăng xuất'
**Expected:** Redirect về `/login`. Supabase session cleared.

---

### TC-PRF-05 — Push toggle KHÔNG hiện (R2)

**Priority:** P3  |  **US:** US-012  |  **Trạng thái:** ❌ Not applicable
**Preconditions:** Trên `/me/profile`
**Steps:** Scroll
**Expected:** Khối 'Nhắc nhở' hiện placeholder 'R2 — chưa làm' hoặc không hiện (đã đẩy sang R2 — ADR-009).
