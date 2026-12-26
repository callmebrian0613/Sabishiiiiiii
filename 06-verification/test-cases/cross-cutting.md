# Test Cases — Cross-Cutting

> **Ghi chú:** TC không gắn 1 màn cụ thể — kiểm tính chất xuyên suốt: RLS, VI localization, timezone, decimal comma, error handling.

---

### TC-CRS-01 — User A không đọc được SessionSet của User B (RLS)

**Priority:** P1  |  **BR:** BR-31  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Session tồn tại cho cả A và B
**Steps:**
1. Đăng nhập user A
2. Gọi `getSessionData(B's sessionId)` trực tiếp qua Server Action

**Expected:** Trả empty hoặc 'Không tìm thấy' (BR-31). **Không** trả 'không có quyền' — tránh tiết lộ dữ liệu B tồn tại.

---

### TC-CRS-02 — User A không xoá được Food của User B

**Priority:** P1  |  **BR:** BR-31  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Food row Y thuộc B
**Steps:** Đăng nhập A → gọi `deleteFood(Y)` trực tiếp
**Expected:** Trả 'Không tìm thấy'. Food của B không đổi.

---

### TC-CRS-03 — VN+7 edge: log 23:55 lưu đúng today, không phải ngày mai

**Priority:** P1  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Device clock = 2026-12-26 23:55 VN+7
**Steps:** Log 1 set
**Expected:** `SessionSet.session.date = 2026-12-26`, **NOT** 2026-12-27. Dựng ngày bằng `Date.UTC(y, m, d)` từ local date (`todayDateOnly` trong `lib/plan.ts`).

---

### TC-CRS-04 — Mọi error message hiển thị tiếng Việt

**Priority:** P1  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Mọi validation error
**Steps:** Trigger từng loại error (email trùng, mật khẩu sai, weight quá, ngày tương lai...)
**Expected:** Mọi message tới user là tiếng Việt. Ví dụ: 'Email này đã được đăng ký', 'Khối lượng không hợp lệ', 'Không được chọn ngày tương lai'.

---

### TC-CRS-05 — VN decimal comma chấp nhận site-wide

**Priority:** P2  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Bất kỳ ô numeric
**Steps:** Nhập '2,5' vào weight / cm / kg trên 4 form khác nhau
**Expected:** Parse về 2.5. Lưu đúng. Hoạt động trên form body, workout, food, goals.

---

### TC-CRS-06 — Blank field = delete site-wide (BR-17)

**Priority:** P2  |  **BR:** BR-17  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Bất kỳ ô ghi chú / label / số đo
**Steps:** Nhập giá trị → clear → Save
**Expected:** Field = NULL trong DB (BR-17). Đọc lại hiện trống. Không lưu empty string.

---

### TC-CRS-07 — Server Action throw khi userId missing

**Priority:** P2  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** Mock Supabase `getClaims()` trả null (dev local)
**Steps:** Gọi bất kỳ Server Action
**Expected:** Throw 'Unauthorized', không fall through tới query. Không data leak. `getCurrentUserId()` ném lỗi ở prod nếu null (theo `CLAUDE.md`).

---

### TC-CRS-08 — Supabase Auth JWT refresh mid-session

**Priority:** P3  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** JWT sắp hết hạn trong long session
**Steps:** Dùng app 60+ phút
**Expected:** Token refresh ở background (@supabase/ssr). Không bị sign-out. Không error.

---

### TC-CRS-09 — Prisma migration match schema sau deploy

**Priority:** P3  |  **Trạng thái:** ⬜ Chưa chạy
**Preconditions:** DB Postgres rỗng
**Steps:**
1. Chạy `npx prisma migrate deploy`
2. So sánh `schema.prisma` vs DB

**Expected:** 16 bảng tạo đủ. Enum đúng. Index đúng. Không drift.
