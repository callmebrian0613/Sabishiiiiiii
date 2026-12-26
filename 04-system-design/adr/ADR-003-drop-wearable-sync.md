# ADR-003 — Bỏ đồng bộ Apple Health / Google Fit

**Status:** Accepted
**Date:** 2026-12-23
**Người quyết:** Hien Mai

## Context

Feature 14 (US-014) trong plan ban đầu: đồng bộ dữ liệu từ Apple Health + Google Fit để khỏi nhập tay giấc ngủ và cân nặng. Trước khi code, phải xác minh kỹ thuật có làm được không.

## Decision

**Bỏ hoàn toàn feature này khỏi R1.** Người dùng nhập tay giấc ngủ (US-020, BR-28). Cân nặng vẫn nhập tay.

## Alternatives considered

| Hướng | Kết quả xác minh |
|---|---|
| **Apple HealthKit từ web** | HealthKit chỉ truy cập được từ **app native iOS**. Không có API web, không có API server. Muốn đọc thì phải có app iOS nhỏ làm cầu nối. |
| **Google Fit REST API** | Đã khoá đăng ký mới từ 05/2024, đang bị khai tử. Bản thay thế **Health Connect** chỉ chạy trên Android native. **Không có API dạng REST** thay thế. |
| **Strava / Garmin API** | Có API web công khai, phù hợp cho chạy bộ / đạp xe. Nhưng chủ app chủ yếu tập gym, không phải chạy. |
| **Dịch vụ trung gian (Terra / Rook / Vital)** | Có API tổng hợp từ nhiều wearable, nhưng **trả phí**. Không phù hợp project cá nhân. |

## Consequences

**Tích cực:**
- Không phải viết native iOS app đi kèm.
- Không phụ thuộc API của bên thứ 3 đang bị khai tử.
- AC-20 (Recovery / Sleep) làm bằng nhập tay — đơn giản, chạy ngay được.

**Tiêu cực:**
- User phải tự nhập giờ ngủ hằng đêm. Đổi lại bằng UX: bottom sheet mở nhanh, xử lý qua nửa đêm (BR-28).
- Dữ liệu cân nặng không tự đồng bộ từ cân thông minh — nhập tay luôn.

**Mở cho tương lai:**
- Nếu chủ app chuyển sang chạy bộ nhiều hơn → cân nhắc nối Strava (API tốt).
- Nếu có app iOS native → HealthKit sẵn sàng.

## References

- US-014 (dropped)
- US-020 (bù trừ bằng nhập tay)
- BR-28 (sleep date = wake day)
