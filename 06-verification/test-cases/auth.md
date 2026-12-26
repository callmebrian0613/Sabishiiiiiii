# Test Cases — Auth (SCR-01, 02, 03)

> **Ghi chú:** dự án **không có test framework**. TC dưới đây là **kịch bản kiểm thử thủ công** — chạy trên browser thật (Safari iOS 16+ / Chrome Android), hoặc gọi Server Action qua HTTP với `fetch({ redirect: "manual" })` theo mẫu trong `CLAUDE.md`. Trạng thái mặc định ⬜ Chưa chạy — tick ✅ Pass khi chạy xong trên máy thật.

---

### TC-AUT-01 — Đăng ký email mới tạo bản ghi User

**Priority:** P1  |  **US:** US-001  |  **BR:** —  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/login` tab Đăng ký, email 'test1@x.com' chưa tồn tại
**Steps:**
1. Nhập email 'test1@x.com'
2. Nhập mật khẩu 'abc123'
3. Tap 'Đăng ký'

**Expected:** Tài khoản tạo. Redirect về `/onboarding`. `User` row tồn tại với email tương ứng + `defaultRestSec=90`.

---

### TC-AUT-02 — Đăng ký email trùng trả lỗi VI

**Priority:** P1  |  **US:** US-001  |  **BR:** —  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Email 'dup@x.com' đã có tài khoản
**Steps:** Nhập 'dup@x.com' + 'abc123' → tap 'Đăng ký'
**Expected:** Lỗi VI 'Email này đã được đăng ký' inline. Không có DB write. Vẫn ở `/login`.

---

### TC-AUT-03 — Mật khẩu < 6 ký tự bị chặn client

**Priority:** P2  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/login`
**Steps:** Nhập email hợp lệ + mật khẩu 'ab'
**Expected:** Nút submit disabled HOẶC lỗi VI 'Mật khẩu tối thiểu 6 ký tự'. Không gửi request.

---

### TC-AUT-04 — Đăng nhập đúng dẫn về Home

**Priority:** P1  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User đã đăng ký + hoàn tất onboarding
**Steps:** Nhập email + mật khẩu đúng → tap 'Đăng nhập'
**Expected:** Redirect về `/`. Hiện card PlanDay hôm nay.

---

### TC-AUT-05 — Mật khẩu sai trả lỗi VI

**Priority:** P1  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User tồn tại
**Steps:** Nhập email đúng + mật khẩu sai → tap 'Đăng nhập'
**Expected:** Lỗi VI 'Email hoặc mật khẩu không đúng' (không tiết lộ email có tồn tại không). Vẫn ở `/login`.

---

### TC-AUT-06 — Chưa onboarding redirect về /onboarding

**Priority:** P1  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Tài khoản mới, `User.onboardingDone = false`
**Steps:** Đăng nhập
**Expected:** Redirect về `/onboarding/step-1` thay vì Home.

---

### TC-AUT-07 — Hoàn tất 4 bước wizard lưu profile + mở picker

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-02  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/onboarding/step-1` của user mới
**Steps:**
1. Chọn BEGINNER bước 1
2. Chọn BUILD_MUSCLE bước 2
3. Chọn FULL_GYM bước 3
4. Chọn 3 ngày / 60 phút bước 4
5. Tap Continue

**Expected:** `User` row updated với goal=BUILD_MUSCLE, activityFactor, daysPerWeek=3, sessionMinutes=60. Hiện top-3 template matching.

---

### TC-AUT-08 — Skip bước bị chặn

**Priority:** P2  |  **US:** US-005  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/onboarding/step-1`
**Steps:** Nhập URL `/onboarding/step-3` trực tiếp
**Expected:** Redirect về step-1 hoặc disable nội dung step-3. Không skip được.

---

### TC-AUT-09 — Plan match trả 3 template theo score

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-02  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Hoàn tất onboarding BEGINNER + BUILD_MUSCLE + FULL_GYM + 3 ngày / 60 phút
**Steps:** Quan sát list template
**Expected:** Đúng 3 template. Full Body 3d điểm cao nhất (goal +40, equip +15). Mỗi card có lý do.

---

### TC-AUT-10 — Plan match loại ADVANCED cho BEGINNER

**Priority:** P2  |  **US:** US-005  |  **BR:** BR-02  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User level=BEGINNER
**Steps:** Check list recommended
**Expected:** Không có plan level=ADVANCED. Full Body (BEGINNER) xếp trên U/L (INTERMEDIATE).

---

### TC-AUT-11 — Plan match hard-filter BODYWEIGHT khỏi plan GYM

**Priority:** P2  |  **US:** US-005  |  **BR:** BR-02  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User equipmentAccess=BODYWEIGHT_ONLY
**Steps:** Check list recommended
**Expected:** Không có plan equipmentAccess=FULL_GYM hoặc HOME_WITH_WEIGHTS. Chỉ Bodyweight 3d đứng đầu.

---

### TC-AUT-12 — Clone template tạo WorkoutPlan + PlanDay + PlanExercise

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-10  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên template picker sau onboarding
**Steps:** Tap card 'Full Body 3d' → tap 'Dùng plan này'
**Expected:** Redirect về Home. DB có WorkoutPlan mới active=true, 7 PlanDay (Mon-Sun), PlanExercise clone từ template. Plan cũ (nếu có) active=false.

---

### TC-AUT-13 — Chỉ 1 WorkoutPlan active=true per user

**Priority:** P1  |  **US:** US-005  |  **BR:** BR-10  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User có plan A active + plan B archived
**Steps:** Trên `/plan` tap Activate plan B → query DB
**Expected:** `SELECT COUNT(*) FROM WorkoutPlan WHERE userId=me AND active=true` = 1. Plan A active=false.

---

### TC-AUT-14 — Đăng xuất clear session + redirect `/login`

**Priority:** P2  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User đã đăng nhập, ở `/me/profile`
**Steps:** Tap 'Đăng xuất'
**Expected:** Redirect về `/login`. Supabase session cleared. Vào `/` sẽ redirect về `/login`.

---

### TC-AUT-15 — JWT hết hạn redirect `/login` sạch

**Priority:** P3  |  **US:** US-001  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Session với JWT sắp hết hạn
**Steps:** Đợi expire → navigate về Home
**Expected:** Redirect về `/login` không có error page. Không có infinite loop.
