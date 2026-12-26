# ADR-005 — Gym DNA bằng thống kê, không gọi AI

**Status:** Accepted
**Date:** 2026-12-24 (AC-18)
**Người quyết:** Hien Mai

## Context

Feature 19 "AI Gym DNA" trong plan ban đầu đặt tên có chữ "AI". Khi code, câu hỏi thật: "nghỉ 2 phút vs 3 phút khoảng nào giữ rep tốt hơn cho tôi?" — là **số học trên nhật ký**, không phải việc cần LLM.

## Decision

**Làm bằng thống kê thuần** — Pearson correlation, mean, so sánh cặp. **Không gọi AI** trong tính toán Gym DNA.

Có thể dùng AI để **diễn giải** kết quả bằng tiếng tự nhiên trong tương lai, nhưng con số và kết luận vẫn là của thống kê.

## Alternatives considered

| Lựa chọn | Lý do bỏ |
|---|---|
| **Gọi Claude/GPT tổng hợp dữ liệu** | Tốn credit mỗi lần xem. Kết quả không tất định — cùng data, 2 lần gọi có thể trả 2 câu khác. |
| **Gọi AI chỉ để diễn giải kết quả thống kê** (hybrid) | Về sau có thể làm, nhưng R1 không cần — câu diễn giải đã viết sẵn template đủ dùng. |
| **Thuê API phân tích chuyên biệt** | Không có API nào vừa phải cho dữ liệu gym nhỏ lẻ như này. |

## Consequences

**Tích cực:**
- Kết quả **tất định**: cùng dữ liệu luôn ra cùng số.
- Không tốn credit → user xem bao nhiêu lần cũng được.
- Chạy nhanh — Postgres query + Node tính, không chờ API ngoài.
- Dễ test — so sánh được với dữ liệu tự dựng biết trước đáp án.

**Tiêu cực:**
- Câu diễn giải cứng nhắc (template). Không "thông minh" như AI.
- Cần viết công thức thống kê tay — risk bug nếu không test kỹ.

**Rule đi kèm (BR-30):**
- Ngưỡng dữ liệu tối thiểu: ≥ 20 cặp set cho nghỉ, ≥ 12 set/nhóm cho ngủ, ≥ 4 tuần cho xu hướng.
- **Dưới ngưỡng → ẩn hẳn phần đó**, không hiện số vô nghĩa.
- Mọi kết quả là **tương quan**, luôn kèm cỡ mẫu + câu "không kết luận được gì".

**Kiểm chứng:**
- Test phần toán bằng **dữ liệu tự dựng biết trước đáp án**.
- Chạy trên dữ liệu demo để xem: (1) bắt được quy luật đã cài, (2) **không** bịa ra quy luật ở chỗ random.

## References

- US-019 (AC-18)
- BR-30
- SCR-20 /progress/dna
