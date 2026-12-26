# Test Cases — Session + Rest Timer (SCR-11)

> **Ghi chú:** TC thủ công, chạy trên browser thật. Màn phức tạp nhất — cần test kỹ cả strength lẫn cardio.

## Workout — TC-WRK-01..15

---

### TC-WRK-01 — Start session hôm nay tạo WorkoutSession

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên Home, hôm nay là ngày tập (không phải rest day)
**Steps:** Tap 'Bắt đầu buổi' → observe redirect
**Expected:** DB có WorkoutSession mới: date=today, startedAt=now, endedAt=NULL. Redirect về `/session/{id}`.

---

### TC-WRK-02 — Resume in-progress session thay vì tạo mới

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** WorkoutSession với endedAt=NULL đã có cho hôm nay
**Steps:** Về Home → tap 'Tiếp tục'
**Expected:** Không tạo session mới. Navigate về `/session/{existingId}`. Count session cho today = 1.

---

### TC-WRK-03 — Log strength set với weight + reps + RPE

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trong `/session/{id}`, bài đầu là Bench Press
**Steps:** Nhập 60 kg, 10 reps, RPE 7 → tap 'Save set'
**Expected:** SessionSet row: weightKg=60, reps=10, rpe=7, setNumber=1. UI hiện set trong cột history.

---

### TC-WRK-04 — Validate chặn weightKg > 500

**Priority:** P2  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên set form
**Steps:** Nhập 999 kg → tap Save
**Expected:** Lỗi VI 'Khối lượng không hợp lệ (0-500 kg)'. Không có DB write.

---

### TC-WRK-05 — Decimal comma cho weight (4,5 → 4.5)

**Priority:** P2  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên set form
**Steps:** Nhập '4,5' trong weight → Save
**Expected:** SessionSet.weightKg = 4.5 trong DB.

---

### TC-WRK-06 — Log cardio với duration + distance + HR

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên bài cardio (Treadmill run)
**Steps:** Nhập 20 min, 3.5 km, HR 145, incline 2% → Save
**Expected:** SessionSet: durationSec=1200, distanceM=3500, avgHeartRate=145, incline=2.0. weightKg + reps NULL.

---

### TC-WRK-07 — Incline bị ignore cho bike (BR-13)

**Priority:** P2  |  **US:** US-003  |  **BR:** BR-13  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Bài bike (equipment=STATIONARY_BIKE)
**Steps:** Nhập duration + resistance + incline=5 → Save
**Expected:** SessionSet.incline = NULL (server ignore — BR-13). Resistance saved.

---

### TC-WRK-08 — Cardio pace hiện khi distance > 0 (BR-14)

**Priority:** P2  |  **US:** US-003  |  **BR:** BR-14  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Logging Rower set
**Steps:**
1a. Log 15 min, 0 km
1b. Log 15 min, 2 km

**Expected:** 1a: không hiện pace (distance = 0). 1b: pace 7:30 /km hiện.

---

### TC-WRK-09 — Buổi đầu tiên của bài KHÔNG phải PR (BR-04)

**Priority:** P1  |  **US:** US-009  |  **BR:** BR-04  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User chưa từng log Deadlift
**Steps:** Log Deadlift 80 kg × 5
**Expected:** Không có toast PR. SessionSet saved nhưng không có PR badge. (BR-04 — buổi đầu không tính PR).

---

### TC-WRK-10 — Weight > mọi buổi trước trigger PR toast

**Priority:** P1  |  **US:** US-009  |  **BR:** BR-04  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PR Bench trước = 60 kg
**Steps:** Log Bench 65 kg × 6
**Expected:** Toast 'New PR! Bench Press 65 kg' xuất hiện. SessionSet saved. PR badge hiện trên summary.

---

### TC-WRK-11 — Equal weight KHÔNG phải PR

**Priority:** P3  |  **US:** US-009  |  **BR:** BR-04  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PR Bench trước = 60 kg
**Steps:** Log Bench 60 kg × 8
**Expected:** Không có toast — BR-04 nói "strictly greater".

---

### TC-WRK-12 — Finish với 0 set xoá session (BR-12)

**Priority:** P1  |  **US:** US-003  |  **BR:** BR-12  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trong `/session/{id}`, chưa log set nào
**Steps:** Tap Finish → confirm
**Expected:** Session row **DELETED** khỏi DB (BR-12). Toast 'Session dropped — no sets logged'. Redirect về Home.

---

### TC-WRK-13 — Finish với set set endedAt + hiện summary

**Priority:** P1  |  **US:** US-003  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Session có ≥ 1 SessionSet
**Steps:** Tap Finish → confirm
**Expected:** endedAt = now. Redirect về `/session/{id}` chế độ xem lại. Hiện duration, total sets, volume, PR nếu có.

---

### TC-WRK-14 — Sau finish, set values read-only

**Priority:** P2  |  **US:** US-003  |  **BR:** BR-27  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên trang xem lại session đã finish
**Steps:** Thử tap vào set để edit
**Expected:** Set read-only. Chỉ notes field editable (BR-27).

---

### TC-WRK-15 — Sau finish, session.notes vẫn editable

**Priority:** P2  |  **US:** US-003  |  **BR:** BR-27, BR-17  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên summary của session đã finish
**Steps:** Edit notes textarea → tap ra hoặc save
**Expected:** WorkoutSession.notes updated trong DB. Để trống = xoá (BR-17).

---

## Rest Timer — TC-RST-01..08

---

### TC-RST-01 — Tier 1: PlanExercise.targetRestSec override library default

**Priority:** P1  |  **US:** US-006  |  **BR:** BR-01  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanExercise có targetRestSec=120, Library có defaultRestSec=75
**Steps:** Log 1 set của bài đó → observe timer start value
**Expected:** Countdown bắt đầu tại 120s (tier 1 thắng tier 2).

---

### TC-RST-02 — Tier 2: Library default khi plan override NULL

**Priority:** P1  |  **US:** US-006  |  **BR:** BR-01  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** PlanExercise.targetRestSec=NULL, Library.defaultRestSec=150
**Steps:** Log 1 set
**Expected:** Countdown bắt đầu tại 150s.

---

### TC-RST-03 — Tier 3: User.defaultRestSec khi cả hai NULL

**Priority:** P1  |  **US:** US-006  |  **BR:** BR-01  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Plan + Library đều NULL, User.defaultRestSec=90
**Steps:** Log 1 set
**Expected:** Countdown bắt đầu tại 90s.

---

### TC-RST-04 — +15s thêm 15 giây

**Priority:** P2  |  **US:** US-006  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Timer chạy, còn 60s
**Steps:** Tap '+15s'
**Expected:** Còn 75s. Visual bar dãn ra.

---

### TC-RST-05 — -15s trừ; không < 5s

**Priority:** P2  |  **US:** US-006  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Timer chạy, còn 10s
**Steps:** Tap '-15s'
**Expected:** Clamp xuống 5s tối thiểu (không về âm).

---

### TC-RST-06 — Skip end timer + record actual elapsed

**Priority:** P1  |  **US:** US-006  |  **BR:** BR-01  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Timer chạy, đã qua 30s của 90s
**Steps:** Tap 'Skip'
**Expected:** Timer end ngay. SessionSet.restSec = 30 (**actual elapsed**, không phải 90 planned).

---

### TC-RST-07 — Wake Lock giữ màn hình sáng

**Priority:** P2  |  **US:** US-006  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Mobile browser, auto-sleep enabled
**Steps:** Start timer → đợi 1 phút không chạm
**Expected:** Màn hình không tự tắt. Wake Lock active. Sau khi timer hết, màn hình có thể sleep lại.

---

### TC-RST-08 — Countdown hết beep + notification nếu được cấp

**Priority:** P3  |  **US:** US-006  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Notification permission đã grant
**Steps:** Start timer với rest ngắn 10s → chuyển sang tab khác → đợi
**Expected:** Hết giờ: beep, rung (mobile), notification xuất hiện.
