# ADR-006 — Be Vietnam Pro, bỏ Poppins

**Status:** Accepted
**Date:** 2026-12-23
**Người quyết:** Hien Mai

## Context

Design system VizHIS dùng **Poppins**. App được kế thừa thiết kế VizHIS nên code mẫu ban đầu khai báo Poppins trong `next/font`. Sau khi deploy thấy chữ có dấu tiếng Việt bị lẫn font — rõ ràng Poppins đang render một phần, phần còn lại rơi sang font hệ thống.

## Decision

Đổi font toàn app sang **Be Vietnam Pro** (Google Fonts, có subset `vietnamese`). Giữ nguyên scale + weight của VizHIS.

## Alternatives considered

| Font | Subset vietnamese? | Phong cách | Kết quả |
|---|---|---|---|
| **Poppins** | ❌ (chỉ devanagari / latin / latin-ext) | Geometric sans | Rớt chữ có dấu → lẫn 2 font trong 1 từ |
| **Inter** | ❌ | Geometric sans | Cùng vấn đề như Poppins |
| **Be Vietnam Pro** | ✅ | Humanist sans, gần Poppins | Chọn |
| **Noto Sans Vietnamese** | ✅ | Humanist sans | Cũng được, nhưng Be Vietnam Pro có weight range rộng hơn |

## Consequences

**Tích cực:**
- Chữ có dấu render đúng font, không lẫn loại.
- Vẫn gần tinh thần geometric sans của VizHIS.
- Have variable weight (300-900) → dùng được mọi scale design cũ.

**Tiêu cực:**
- Design system VizHIS ghi "font Poppins" — hệ quả là **design-system.md** của repo phải note chỗ này.
- Mẫu UI copy từ VizHIS sẽ cần kiểm lại độ dày + spacing (khác nhau nhẹ).

**Rule đi kèm:**
- Trước khi đổi font tương lai: kiểm `subsets` trong `node_modules/next/dist/compiled/@next/font/dist/google/index.d.ts`.
- Không hardcode font — dùng CSS variable `--font-app` trong `app/globals.css`.

## References

- `app/layout.tsx` — biến `--font-app`
- `CLAUDE.md` mục UI
- `design-system.md` — (cần note đổi từ Poppins)
