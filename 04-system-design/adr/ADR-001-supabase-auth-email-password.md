# ADR-001 — Supabase Auth với email + mật khẩu

**Status:** Accepted
**Date:** 2026-12-23 (AC-10)
**Người quyết:** Hien Mai (owner + dev)

## Context

Cần nhiều tài khoản cho gia đình + bạn bè, mỗi người chỉ thấy dữ liệu của mình. Ban đầu plan ghi "Google OAuth", nhưng khi bắt đầu làm AC-10 thì phải chọn lại cụ thể cách đăng nhập.

Ứng viên:
- **Google OAuth** — 1-tap, không cần password
- **Magic link** — không cần password, user chỉ click link trong email
- **Email + password** — truyền thống
- **Social providers khác** (Apple, GitHub) — không phù hợp đối tượng

## Decision

**Dùng Supabase Auth với email + mật khẩu.** Có thể bật thêm Google OAuth sau — chỉ là thêm 1 nút + bật provider trong Supabase dashboard, phần còn lại không đổi.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **Google OAuth** | Phải tạo Client ID ở Google Cloud Console, nhiều bước setup. Có thể thêm sau nếu cần. |
| **Magic link** | Mailer có sẵn của Supabase **chỉ gửi 2 email/giờ** (tài liệu ghi rõ, áp dụng trên MỌI gói). Nâng phải nối SMTP riêng (SendGrid, Resend...). Người nhà sẽ không nhận được email → không dùng được. |
| **Social provider khác (Apple, GitHub)** | Đối tượng (gia đình, bạn bè) không nhất thiết có tài khoản — không phù hợp. |

## Consequences

**Tích cực:**
- Setup nhanh, không phụ thuộc Google Cloud.
- Supabase xử lý JWT + cookie refresh sẵn.
- Đổi sang OAuth sau dễ — không phải refactor auth layer.

**Tiêu cực:**
- Phải nhớ mật khẩu (nhưng đối tượng là người nhà, chấp nhận được).
- **Chưa có chức năng quên mật khẩu tự phục vụ** — admin đặt lại hộ qua Supabase Dashboard (giới hạn 2 email/giờ). Nếu user base lớn hơn thì cần nối SMTP riêng.
- Confirm email phải **tắt** trong Supabase (vì cùng lý do mailer).

**Rule đi kèm:**
- Luôn dùng `supabase.auth.getClaims()`, **không dùng `getSession()`** — cookie phiên có thể forge.
- Không chèn code nào giữa `createServerClient` và `getClaims()` — sai chỗ này làm user bị đăng xuất ngẫu nhiên.
- `proxy.ts` ở gốc project (Next 16) chứ không phải `middleware.ts`. Đặt sai tên **không báo lỗi**, chỉ im lặng không bảo vệ route.

## References

- US-001 — Login
- BR-31 — Trả "Không tìm thấy" thay vì "không có quyền"
- `CLAUDE.md` mục Auth
