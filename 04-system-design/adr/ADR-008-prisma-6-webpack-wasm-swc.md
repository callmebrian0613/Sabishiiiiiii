# ADR-008 — Prisma 6 ghim + Webpack + WASM SWC

**Status:** Accepted
**Date:** 2026-12-16 (bước 2 — dò môi trường)
**Người quyết:** Hien Mai

## Context

Máy dev là **Windows** cá nhân, có vài ràng buộc không cấu hình được:
- **Smart App Control** bật ở chế độ bảo vệ cao → chặn SWC native của Next.js.
- **Không có WSL** → Docker Desktop không chạy được.
- **PostgreSQL 19 đã cài** sẵn ở cổng 8080 (không phải 5432 mặc định).

Mặt khác, **`npm latest` của Prisma hiện là 8.x RC** (release candidate) — chưa ổn định.

Nếu chạy `create-next-app` mặc định rồi `npm install prisma@latest` thì:
- Next build fail vì SWC bị chặn.
- `prisma generate` chạy trên bản RC có bug khó dò.

## Decision

Ba quyết định đi kèm, hợp thành 1 ADR vì chúng cùng một nguồn (môi trường Windows):

1. **Ghim Prisma ở v6** — `"prisma": "^6"`, `"@prisma/client": "^6"`.
2. **Build qua webpack + `@next/swc-wasm-nodejs`** — thay vì SWC native. Cấu hình trong `next.config.ts`.
3. **Dùng PostgreSQL native cổng 8080 cho dev**, không dùng Docker.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **Tắt Smart App Control** | Giảm bảo mật OS cá nhân. Không đáng cho 1 project. |
| **Bật WSL để chạy Docker** | Cài WSL + Docker Desktop trên máy cá nhân — tốn disk, chậm boot. |
| **Dùng Prisma 8.x RC** | RC có bug không ai biết trước, nguy cơ phải downgrade giữa chừng. |
| **Supabase cho DB dev** | Mạng tới cloud chậm khi code — mỗi query mất ~200ms, dev experience tệ. |
| **Chuyển sang Drizzle ORM** | Đã học Prisma, không muốn đổi giữa chừng. |

## Consequences

**Tích cực:**
- Build + dev chạy ổn định trên Windows không cần sudo / admin.
- Prisma v6 ổn định, có tài liệu đầy đủ.
- DB dev nhanh (local), không cần mạng.

**Tiêu cực:**
- Build chậm hơn SWC native (~30% thời gian). Trên Vercel vẫn dùng SWC native bình thường nên không ảnh hưởng prod.
- Khi Prisma 8 stable release thì phải xem xét lại ADR này.

**Rule đi kèm (vào `CLAUDE.md`):**
- `prisma generate` lỗi **EPERM** khi dev server đang chạy (Windows khoá query engine DLL) → dừng dev server trước.
- Seed trên Windows: `prisma.seed` không qua shell → `&&` không chạy; dùng npm script.
- Dừng dev server **không dùng** `TaskStop` — chỉ giết wrapper npm, server Next bên trong vẫn sống. Luôn dừng theo cổng.

## References

- `next.config.ts` — webpack config
- `package.json` — ghim versions
- `CLAUDE.md` — mục Môi trường
