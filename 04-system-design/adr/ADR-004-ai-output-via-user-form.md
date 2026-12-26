# ADR-004 — AI output luôn qua form cho user sửa

**Status:** Accepted
**Date:** 2026-12-23 (AC-16)
**Người quyết:** Hien Mai

## Context

AC-16: chụp ảnh món ăn → AI (Claude Opus Vision / OpenAI GPT-4V / Gemini) nhận dạng → ghi kcal + macros.

Vấn đề: ảnh **không** nói được:
- Lượng dầu mỡ đã dùng (phở có thể chan hoặc không chan dầu).
- Lượng đường (món Việt nhiều món ngọt ẩn).
- Khối lượng chính xác (1 tô vs 1 bát to, phân biệt khó).
- Nguyên liệu khuất phía dưới.

AI chụp ảnh **chồng ước tính**: nhận dạng ảnh có sai + ước tính dinh dưỡng có sai → tổng sai cộng dồn.

## Decision

**AI không bao giờ tự lưu `FoodLog`.** Pipeline:

1. User chụp ảnh + gõ mô tả ("Món gì?" + "Nấu/gọi thế nào?").
2. Resize client 1024px JPEG (< 1 MB — giới hạn Server Action body).
3. Gọi AI với prompt dặn **tin mô tả hơn ảnh** cho nguyên liệu và cách chế biến (BR-24).
4. AI trả list món với `confidence` + ghi chú.
5. Mở **form sửa** — user chỉnh được tất cả.
6. User tap "Ghi vào nhật ký" → ghi với `FoodLog.source = AI`.

Đóng sheet trước khi confirm → **không lưu gì**.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **AI tự lưu luôn** | Chồng ước tính → số sai không ai phát hiện. User mất tin vào app sau 1 tuần. |
| **AI gợi ý + 1 nút "Chấp nhận tất cả"** | Nhanh hơn nhưng user sẽ tap cho xong, không đọc. Không khắc phục được chồng ước tính. |
| **User tap sửa từng món** (hiện tại) | Chậm hơn 5s nhưng user thấy được số máy đoán vs tự nhập. |

## Consequences

**Tích cực:**
- Người dùng biết chính xác số nào máy đoán vs số nào mình nhập.
- Nhãn **AI** cam trên `FoodLog` cho phép sau này review độ chính xác AI.
- AI đoán sai thì không ghi gì — không làm bẩn lịch sử.

**Tiêu cực:**
- Thêm 1 bước chạm so với "tự động hoàn toàn". Đổi lại bằng UX: form pre-filled, chỉ tap nếu cần sửa.

**Rule đi kèm:**
- Món AI đoán **không tạo `Food` row** (BR-23) — tránh rác thư viện khi user chụp cùng món nhiều lần.
- Khẩu phần ghép vào tên: "Cơm tấm sườn (1 đĩa)".
- Mô tả thắng ảnh về nguyên liệu/chế biến (BR-24).

## References

- US-017 (AC-16)
- BR-23, BR-24
- SCR-16 bottom sheet thêm món — nhánh photo
