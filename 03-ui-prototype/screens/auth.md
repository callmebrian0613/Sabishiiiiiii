# Auth — SCR-01, SCR-02, SCR-03

## SCR-01 — `/login` Đăng nhập / Đăng ký

**Vai:** Khách  |  **US:** US-001  |  **Trạng thái:** ✅ Đang chạy

### Lối vào
- Mọi route khi `getClaims()` null → chuyển hướng về đây kèm `?next=<đường cũ>`.
- **Màn duy nhất** không yêu cầu đăng nhập.

### Bố cục
```
┌──────────────────────┐
│   [Logo app]         │
│                      │
│   [ Đăng nhập | Đăng ký ]  ← 2 tab chọn mode
│                      │
│   Email:   [________]│
│   Mật khẩu:[________]│
│                      │
│   [Đăng nhập]        │  ← submit button
│                      │
│   (link quên mật khẩu — hiện NHƯNG dẫn tới hướng dẫn liên hệ admin)
└──────────────────────┘
```

### Thao tác
- `signInAction({ email, password })` — mode đăng nhập
- `signUpAction({ email, password })` — mode đăng ký
- Sau đăng nhập/đăng ký thành công → `ensureUserRecord` tạo `User` nếu chưa có → chuyển hướng:
  - `onboardingDone = false` → `/onboarding`
  - Ngược lại → `next` hoặc `/`

### Validate
- Email đúng định dạng (regex HTML5)
- Mật khẩu ≥ 6 ký tự
- Lỗi từ Supabase dịch sang tiếng Việt (bảng mapping trong `lib/supabase/errors.ts`)

### Trạng thái đặc biệt
- Đăng ký mà Supabase không trả phiên → hiện màn giải thích cách tắt "Confirm email" trong dashboard.
- Mật khẩu sai → "Email hoặc mật khẩu không đúng" (không tiết lộ email có tồn tại không).

### Ghi chú
- **Chưa có** chức năng quên mật khẩu — admin đặt lại hộ qua Supabase Dashboard.
- Google OAuth đã bỏ. Magic link đã bỏ. Chỉ email + mật khẩu.

---

## SCR-02 — `/auth/callback`

**Vai:** Khách  |  **Trạng thái:** 🔧 Giữ làm hạ tầng, hiện **không dùng**

### Mục đích
OAuth redirect URL khi bật social login trong tương lai.

### Hành vi hiện tại
- Không có ai gọi tới. Giữ để nếu bật Google OAuth sau này thì không phải code lại.
- Nếu ai truy cập trực tiếp → chuyển hướng về `/login`.

---

## SCR-03 — `/auth/auth-code-error`

**Vai:** Khách  |  **Trạng thái:** 🔧 Giữ làm hạ tầng, hiện **không dùng**

### Mục đích
Trang lỗi cho OAuth khi code verification fail.

### Hành vi hiện tại
- Không active. Giữ cho tương lai.
