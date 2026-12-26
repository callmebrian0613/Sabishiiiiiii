# ADR-009 — Đẩy PWA + Reminders + Groups + Social sang R2

**Status:** Accepted
**Date:** 2026-12-24 (sau khi deploy)
**Người quyết:** Hien Mai

## Context

Plan ban đầu có:
- AC-11 PWA (cài ra màn hình chính iPhone)
- AC-12 Reminders + Web Push
- US-015 Social Sharing
- US-021–026 Nhóm luyện tập

Sau khi deploy xong 14 feature chính, cần quyết: làm tiếp cái nào trong R1?

## Decision

**Đẩy hẳn những feature sau sang R2:**
- AC-11 PWA — chưa làm.
- AC-12 Reminders + Web Push — chưa làm.
- US-015 Social Sharing — chưa làm.
- US-021–026 Nhóm luyện tập — chưa làm.

**Giữ trong R1:** US-018 AI Coach (chưa làm, chặn bởi dữ liệu + credit).

## Alternatives considered

| Hướng | Phân tích |
|---|---|
| **Làm PWA + Push trong R1** | Giá trị thấp — chủ app vẫn mở app trong Safari. Web Push trên iOS **đòi hỏi PWA đã cài** (iOS 16.4+); vòng cài đặt phức tạp (Share → Add to Home Screen → cho phép Notification). Hiệu quả đẩy nhắc nhở lên nền user base nhỏ không cao. |
| **Làm Groups trong R1** | Cần thêm 3 bảng (`Group`, `GroupMember`, `Invite`), phân quyền admin, bảng tin, push cho người khác, chính sách chia sẻ mặc định. Khối lượng ngang **tất cả** những gì đã làm. |
| **Để tất cả trong R1 và deploy không hoàn thiện** | Mất focus. R1 kết thúc "lửng lơ" không rõ ràng. |
| **Đẩy R2** (chọn) | Cho phép đóng R1 sạch, chuyển trọng tâm sang **AI Coach** (US-018) — đang cần dữ liệu tập thật để làm. |

## Consequences

**Tích cực:**
- R1 đóng gọn với 14 feature đã deploy + 2 WIP + 1 chặn chờ dữ liệu.
- Có không gian cho AI Coach khi có dữ liệu.
- Phần giá trị nhất của PWA **đã có sẵn**: `appleWebApp.capable` + `viewportFit: cover` trong `app/layout.tsx` → "Thêm vào Màn hình chính" chạy toàn màn hình ngay từ bây giờ.

**Tiêu cực:**
- Không có nút cài đặt tự động trên iOS — user phải tự Share → Add to Home Screen.
- Không có nhắc nhở tự động — user phải tự nhớ.
- Service worker + cache sau này dễ sinh lỗi "sửa code rồi app vẫn hiện bản cũ" — cần cẩn thận khi làm R2.

**Lý do ban đầu xếp PWA/Push xuống cuối:** cả service worker và Web Push bắt buộc HTTPS, không làm được khi app còn chạy ở `http://<IP nội bộ>:3000`. Deploy mở khoá rồi vẫn quyết đẩy — vì chúng là **tiện lợi**, không phải chức năng cốt lõi.

## References

- US-012, US-015, US-021..026 (đẩy R2)
- `tech-plan.md` — roadmap R1 còn lại
- `app/layout.tsx` — `appleWebApp.capable`
