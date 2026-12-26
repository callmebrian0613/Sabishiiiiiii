# Product Backlog — Gym Tracker

26 feature, chia 2 release. Trạng thái **thật** tại thời điểm chốt backlog (26/12/2026).

## Thống kê

| Trạng thái | Số lượng | Feature # |
|---|---|---|
| ✅ Done — chạy production | 14 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 17, 19, 20 |
| 🟡 In progress — dở dang | 2 | 10 (thiếu ảnh tiến độ), 12 (chỉ có báo hết giờ nghỉ) |
| ❌ R1 chưa làm | 1 | 18 (AI Coach) — chặn bởi dữ liệu + credit API |
| ⏭️ Đẩy sang R2 | 7 | 15 (social), 21–26 (nhóm). Phần nhắc nhở của 12 cũng đẩy R2, nhưng 12 đã tính ở hàng 🟡 |
| 🚫 Bỏ khỏi R1 | 2 | 14 (Apple Health / Google Fit), 16 (CSV / PDF export) |

**R1 tổng: 17 feature → 14 done + 2 in progress + 1 chưa làm.**

## Backlog

| # | US | Feature | Priority | Release | Trạng thái | AC |
|---|---|---|---|---|---|---|
| 1 | US-001 | User Registration & Login | P1 | R1 | ✅ Done | AC-10 |
| 2 | US-002 | User Profile | P1 | R1 | ✅ Done | — |
| 3 | US-003 | Workout Logging | P1 | R1 | ✅ Done | AC-6, AC-14 |
| 4 | US-004 | Exercise Library | P1 | R1 | ✅ Done | AC-3, AC-4 |
| 5 | US-005 | Workout Plans / Templates | P1 | R1 | ✅ Done | AC-0, AC-0b |
| 6 | US-006 | Rest Timer | P1 | R1 | ✅ Done | AC-6 |
| 7 | US-007 | Workout History & Calendar | P1 | R1 | ✅ Done | AC-8 |
| 8 | US-008 | Progress Charts | P1 | R1 | ✅ Done | — |
| 9 | US-009 | Personal Records (PR) | P2 | R1 | ✅ Done | — |
| 10 | US-010 | Body Measurement | P1 | R1 | 🟡 WIP | AC-19 |
| 11 | US-011 | Goal Setting | P1 | R1 | ✅ Done | AC-13 |
| 12 | US-012 | Reminders & Notifications | P2 | R2 | 🟡 WIP | AC-11, AC-12 |
| 13 | US-013 | Nutrition / Calorie Log | P1 | R1 | ✅ Done | AC-15 |
| 14 | US-014 | Wearable & Health App Sync | P3 | — | 🚫 Dropped | — |
| 15 | US-015 | Social Sharing | P3 | R2 | ❌ R2 | — |
| 16 | US-016 | Data Export (CSV / PDF) | P3 | — | 🚫 Dropped | — |
| 17 | US-017 | AI Photo Food Recognition | P1 | R1 | ✅ Done | AC-16 |
| 18 | US-018 | AI Coach | P2 | R1 | ❌ Chưa | AC-17 |
| 19 | US-019 | AI Gym DNA | P2 | R1 | ✅ Done | AC-18 |
| 20 | US-020 | Recovery (Sleep tracking) | P1 | R1 | ✅ Done | AC-20 |
| 21 | US-021 | Tạo nhóm luyện tập | P2 | R2 | ❌ R2 | — |
| 22 | US-022 | Nhóm của tôi | P2 | R2 | ❌ R2 | — |
| 23 | US-023 | Quản lý nhóm (admin) | P2 | R2 | ❌ R2 | — |
| 24 | US-024 | Mời bạn bè vào nhóm | P2 | R2 | ❌ R2 | — |
| 25 | US-025 | Theo dõi tiến trình bạn bè | P2 | R2 | ❌ R2 | — |
| 26 | US-026 | Nhắc nhở bạn bè | P3 | R2 | ❌ R2 | — |

## Epic

| Epic | US | Trạng thái |
|---|---|---|
| **Account & Profile** | US-001, 002 | 2/2 Done |
| **Workout Core** | US-003, 004, 005, 006, 007 | 5/5 Done |
| **Progress & Goals** | US-008, 009, 010, 011, 019 | 4/5 Done, 1 WIP |
| **Nutrition** | US-013, 017 | 2/2 Done |
| **Recovery** | US-020 | 1/1 Done |
| **Notifications** | US-012 | 0/1 Done (WIP → R2) |
| **AI Coach** | US-018 | 0/1 Done (chặn) |
| **Social & Groups** | US-015, 021, 022, 023, 024, 025, 026 | 0/7 Done (R2) |
| **Integration (dropped)** | US-014, 016 | — |

## Chặn / điều kiện tiên quyết

| US | Chặn bởi |
|---|---|
| US-010 (Ảnh tiến độ) | Cần quyết object storage: Supabase Storage vs Vercel Blob. Ảnh thân thể = nhạy cảm → cần chính sách bảo mật |
| US-012 (Reminders) | Cần US-011 PWA (AC-11) trước — iOS Web Push chỉ chạy khi "Thêm vào màn hình chính" |
| US-018 (AI Coach) | (1) Chưa có dữ liệu tập thật — mới deploy, chưa ai tập đủ lâu · (2) Chưa nạp credit API |
| US-021..026 | Cần thêm bảng `Group`, `GroupMember`, `Invite`, phân quyền admin, push, chính sách chia sẻ |

## Đẩy / bỏ

**Đẩy sang R2 (có lý do):**
- US-012 (Reminders) → cần PWA (AC-11) và đã test được khi deploy, nhưng là tiện lợi chứ không phải chức năng cốt lõi.
- US-015, 021–026 (Social + Groups) → khối lượng tương đương toàn bộ R1 đã làm.

**Bỏ hẳn:**
- US-014 (Apple Health / Google Fit): đã xác minh — HealthKit chỉ truy cập từ app native iOS; Google Fit REST API đang bị khai tử.
- US-016 (CSV / PDF Export): không cần cho use case cá nhân.

## Chi tiết

Mỗi feature có 1 file `user-stories/US-xxx.md` với format đồng nhất: Role · Story · Acceptance Criteria · Business Rules liên quan · Màn hình · Test case liên quan.
