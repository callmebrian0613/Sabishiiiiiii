# ADR-010 — Dữ liệu demo chỉ nằm trên database local

**Status:** Accepted
**Date:** 2026-12-23
**Người quyết:** Hien Mai

## Context

Khi làm `seed-demo-history.ts` để có dữ liệu test cho Gym DNA và biểu đồ tiến độ, có 2 cách:

1. Seed vào production database (Supabase Tokyo) để **demo cho người xem**.
2. Seed chỉ vào local Postgres (:8080), production giữ dữ liệu thật.

Trước đây đã có lần nhầm: seed đánh dấu bằng `WorkoutSession.notes = "demo-data"`. Khi test crash giữa chừng → giá trị hỏng nằm lại. Và `notes` là cột ghi chú của user, không phải nhãn hệ thống → bị **đổi sang cột `isDemo` riêng** (BR-19).

## Decision

**Dữ liệu demo chỉ nằm trên database local. Production giữ duy nhất dữ liệu tập thật.**

Cột `WorkoutSession.isDemo` giữ lại trong schema production — nhưng **không bao giờ set true** ở prod.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **Seed demo vào prod cho đẹp biểu đồ** | Trộn dữ liệu giả vào prod làm biểu đồ tiến bộ + PR + Gym DNA **vô nghĩa** cho chủ app. Giá trị của app là dữ liệu THẬT của mình. |
| **Có flag `isDemo` toggle ở UI để ẩn demo** | Vẫn phức tạp — một hôm quên toggle là nhầm. Dễ nhất là **không có demo trong prod**. |
| **Database riêng cho demo** | Chi phí thêm 1 project Supabase. Không cần. |

## Consequences

**Tích cực:**
- Mọi số liệu ở prod đều là thật, có thể tin.
- `seed-demo-history.ts` chạy local không rủi ro.
- Gym DNA ở prod chỉ phân tích data thật của user.

**Tiêu cực:**
- Demo cho người xem phải chạy local hoặc deploy preview riêng.
- User mới không có dữ liệu mẫu để thấy app đẹp trước khi tập.

**Rule đi kèm:**
- `WorkoutSession.isDemo` cột tồn tại ở cả local lẫn prod schema (để `seed-demo-history.ts` dùng được).
- Lệnh `npm run seed:demo` chỉ chạy với `DATABASE_URL` trỏ local (port 8080).
- Lệnh `npm run seed:demo -- --clear` xoá buổi tập có `isDemo = true`.
- Lệnh `npm run seed:demo -- --clear-body` xoá **MỌI** chỉ số cơ thể trong khoảng ngày — kể cả thật. Đã ghi rõ trong `CLAUDE.md`.

**Tuyệt đối không sửa dữ liệu dùng chung trong test** (`Food` có `userId = null`, thư viện bài tập), kể cả khi định trả lại ngay sau đó — test crash giữa chừng là giá trị hỏng nằm lại vĩnh viễn.

## References

- BR-19 — `WorkoutSession.isDemo`
- `seed-demo-history.ts`
- `CLAUDE.md` — Kiểm tra trước khi báo xong
