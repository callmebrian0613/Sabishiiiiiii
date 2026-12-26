# ADR-002 — Database Tokyo + Session Pooler

**Status:** Accepted
**Date:** 2026-12-24
**Người quyết:** Hien Mai

## Context

Sau khi deploy Vercel + Supabase, chủ app báo app chậm ~1 giây mỗi lần click. Giả thuyết đầu tiên: "Database ở xa (Ireland), chuyển về gần VN".

Nhưng tài liệu Supabase khuyên dùng **transaction pooler** cho serverless, và app của ta chạy trên Vercel (serverless). Đâu là nguyên nhân thật?

## Decision

Quyết định dựa trên **số đo thật**, không phải tài liệu:

1. **Database region = Tokyo** (chuyển từ Ireland).
2. **Dùng session pooler cổng 5432**, KHÔNG dùng transaction pooler cổng 6543.

## Alternatives considered — ép đo trước khi tối ưu

Đo 3 lớp từ VN tới Supabase:

| Metric | Ireland + transaction pooler | Ireland + session pooler | Tokyo + session pooler |
|---|---|---|---|
| Ping mạng thuần | 216ms | 216ms | **109ms** |
| 1 query SELECT | 1139ms | 225ms | **~140ms** |
| Server Action end-to-end | ~1200ms | ~260ms | **~180ms** |

**Phát hiện gây ngạc nhiên:**
- Transaction pooler cộng thêm **~923ms mỗi query** — nhiều hơn độ trễ địa lý.
- Session pooler chỉ cộng ~10ms so với mạng thuần.
- Chuyển region giảm thêm ~100ms.

## Consequences

**Tích cực:**
- Server Action latency từ ~1200ms → ~180ms. Người dùng không còn kêu chậm.
- Vercel sin1 + Supabase Tokyo: cùng khu vực Asia, round trip ~109ms.

**Tiêu cực:**
- Session pooler **không tối ưu cho serverless bursts lớn** — nếu sau này có 1000 user đồng thời có thể cạn kết nối. App cá nhân 5-10 người thì chưa chạm giới hạn.
- **Transaction pooler tắt prepared statements** → Prisma không chạy được `migrate`. Vẫn phải giữ `directUrl` riêng cổng 5432 trực tiếp (không qua pooler nào) cho migration.

**Bài học:**
> Khuyến nghị "dùng transaction pooler cho serverless" của Supabase ngầm hiểu **lưu lượng lớn**. Không áp dụng cho app cá nhân 5 người. **Đo trước khi tối ưu** — "chậm" không phải một chẩn đoán.

## References

- `tech-plan.md` — Ràng buộc kỹ thuật
- `schema.prisma` — comment về `directUrl`
