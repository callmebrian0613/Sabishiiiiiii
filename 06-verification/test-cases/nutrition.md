# Test Cases — Nutrition + AI Photo (SCR-15, 16)

> **Ghi chú:** TC thủ công. AI photo (TC-AI-*) chưa chạy thật trong production — ANTHROPIC_API_KEY chưa nạp credit.

## Nutrition — TC-NUT-01..11

---

### TC-NUT-01 — Daily total cộng đúng mọi FoodLog của ngày

**Priority:** P1  |  **US:** US-013  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** 3 log hôm nay: 500 + 300 + 200 kcal
**Steps:** Open `/nutrition` hôm nay
**Expected:** Tổng ngày = 1000 kcal. Macros P, C, F cộng tương tự.

---

### TC-NUT-02 — Search tìm món không dấu (BR-22 tangential)

**Priority:** P1  |  **US:** US-013  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Food library có 'Phở bò'
**Steps:** Bottom sheet 'Thêm món' → gõ 'pho bo'
**Expected:** 'Phở bò' xuất hiện (match qua `nameViAscii`).

---

### TC-NUT-03 — Log món chụp lại kcal + macros tại thời điểm log (BR-21)

**Priority:** P1  |  **US:** US-013  |  **BR:** BR-21  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Food A: 300 kcal, 20g P, 40g C, 10g F
**Steps:**
1. Log 1 khẩu phần Food A
2. Admin sửa Food A thành 400 kcal
3. Check FoodLog cũ

**Expected:** FoodLog cũ vẫn hiện 300 kcal (chụp lại — BR-21). Log mới sử dụng giá trị mới.

---

### TC-NUT-04 — Quantity multiplier áp dụng vào total

**Priority:** P1  |  **US:** US-013  |  **BR:** BR-21  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Food: 200 kcal/khẩu phần
**Steps:** Log với quantity=2.5
**Expected:** Total hiện +500 kcal (200 × 2.5). FoodLog.kcal=200 (per serving), quantity=2.5.

---

### TC-NUT-05 — Tự nhập món tạo Food của user

**Priority:** P1  |  **US:** US-013  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Bottom sheet 'Thêm món' → 'Tự nhập'
**Steps:** Nhập 'Cơm chiên mẹ nấu' 450 kcal → Save → Log
**Expected:** Food row mới: userId=me, source=USER. FoodLog dùng id của Food này.

---

### TC-NUT-06 — Food của user A không hiện cho user B (RLS)

**Priority:** P2  |  **US:** US-013  |  **BR:** BR-22  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User A đã tạo Food X
**Steps:** Login user B → search library
**Expected:** Food X không xuất hiện. Chỉ hiện seed foods (userId=null) + foods của user B.

---

### TC-NUT-07 — Sửa shared food tạo bản sao riêng của user (BR-22)

**Priority:** P2  |  **US:** US-013  |  **BR:** BR-22  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Seed Food Y (userId=null)
**Steps:** Edit macros của Y → Save
**Expected:** Food Y gốc không đổi (userId=null). New Food với userId=me, source=USER, giá trị đã sửa (BR-22).

---

### TC-NUT-08 — Water log vào FoodLog với waterMl

**Priority:** P2  |  **US:** US-013  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/nutrition`
**Steps:** Tap '+500 ml' water
**Expected:** `DailyCalorie.waterMl` cộng thêm 500. Progress bar nước cập nhật. Đích tham khảo 2000 ml (BR-32).

---

### TC-NUT-09 — Daily target hiện BMR + goal adjustment

**Priority:** P2  |  **US:** US-013  |  **BR:** BR-06, BR-07, BR-33  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** User male, 70kg, 175cm, 30 tuổi, activityFactor=1.35, goal=LOSE_FAT
**Steps:** Observe daily target
**Expected:** Target = BMR × 1.35 − 400 (LOSE_FAT reduce ~400). Hiện số + progress ring. Nếu thiếu field → nêu đúng field cần điền (BR-33).

---

### TC-NUT-10 — Date picker chặn ngày tương lai, max -3 năm (BR-18)

**Priority:** P3  |  **US:** US-013  |  **BR:** BR-18  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên `/nutrition`
**Steps:** Mở date picker
**Expected:** Ngày tương lai disabled. Ngày > 3 năm trước disabled (BR-18).

---

### TC-NUT-11 — Delete FoodLog update total ngay

**Priority:** P3  |  **US:** US-013  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** 3 món đã log hôm nay
**Steps:** Tap delete trên 1 log → confirm
**Expected:** Row removed khỏi DB. Daily total cập nhật không reload page.

---

## AI Photo — TC-AI-01..06

> **Trạng thái:** 🟡 Partial — chưa chạy thật trên production (ANTHROPIC_API_KEY chưa nạp credit). Pipeline đã test với mock response.

---

### TC-AI-01 — Không có ANTHROPIC_API_KEY ẩn nút photo

**Priority:** P1  |  **US:** US-017  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Prod env không có API key
**Steps:** Open Add food sheet
**Expected:** Nút chụp ảnh không render. Chỉ có Search + Manual.

---

### TC-AI-02 — Photo + mô tả trả list món

**Priority:** P1  |  **US:** US-017  |  **BR:** BR-23  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** API key set
**Steps:**
1. Chụp photo món Việt
2. Gõ 'Cơm tấm sườn'
3. Send

**Expected:** AI trả list món với servings + macros. Form sửa mở với các row editable. **Chưa lưu gì** (BR-23).

---

### TC-AI-03 — User PHẢI confirm; AI không tự lưu

**Priority:** P2  |  **US:** US-017  |  **BR:** BR-23  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên form kết quả AI
**Steps:** Đóng sheet không tap Confirm
**Expected:** Không có FoodLog row tạo. DB không thay đổi.

---

### TC-AI-04 — Confirmed AI items lưu với source=AI + nhãn cam

**Priority:** P2  |  **US:** US-017  |  **BR:** BR-23  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Trên form kết quả AI
**Steps:** Edit 1 quantity → Confirm
**Expected:** FoodLog rows insert. Mỗi row source=AI, foodId=NULL. UI hiện nhãn 'AI' cam.

---

### TC-AI-05 — Description thắng ảnh (BR-24)

**Priority:** P2  |  **US:** US-017  |  **BR:** BR-24  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Photo món hỗn hợp
**Steps:** Gõ 'Không có cơm, chỉ thịt và rau' → Send
**Expected:** AI result tôn trọng description — loại bỏ cơm dù có trong ảnh (BR-24).

---

### TC-AI-06 — AI timeout/error hiện VI message, không lưu gì

**Priority:** P3  |  **US:** US-017  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** API trả 500 hoặc timeout
**Steps:** Trigger error
**Expected:** Lỗi VI 'Không nhận dạng được, vui lòng thử lại hoặc nhập thủ công'. Không có FoodLog tạo.
