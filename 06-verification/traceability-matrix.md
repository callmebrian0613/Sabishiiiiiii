# Traceability Matrix — Gym Tracker

Mapping **US → AC → Screen → BR → Test Case → Trạng thái kiểm chứng**.

**Lưu ý:** Dự án **không có test framework**. TC viết ra là **kịch bản kiểm thử thủ công**. Trạng thái mặc định ⬜ Cần chạy — tick khi đã kiểm thủ công (HTTP + đọc HTML + xem trên điện thoại).

## Tổng kết độ phủ

| Hạng mục | Tổng | Đã viết TC | Đã viết TC (chưa chạy) | Chưa cover |
|---|---|---|---|---|
| **User Stories R1** | 20 | 15 | 14 | US-010 (ảnh), US-012 (push), US-018 (AI Coach) |
| **AC (0..20)** | 21 | 18 | 18 | AC-11, AC-12, AC-17, AC-19 |
| **Business Rules** | 33 | 29 | 29 | BR-19, BR-30, BR-32, BR-33 (một phần) |
| **Screens** | 20 | 20 | 19 | SCR-17 /me thiếu khối ảnh |

## Ma trận chính — theo User Story

| US | Title | AC | Screens | BRs chính | Test cases | Trạng thái |
|---|---|---|---|---|---|---|
| US-001 | Login + Register | AC-10 | SCR-01, 02, 03 | BR-31 | TC-AUT-01..15 | ⬜ Cần chạy |
| US-002 | Profile | — | SCR-19 | BR-06 | TC-PRF-01..05 | ⬜ Cần chạy |
| US-003 | Workout Logging | AC-6, 14 | SCR-11 | BR-04, 12, 13, 14, 27 | TC-WRK-01..15 | ⬜ Cần chạy |
| US-004 | Exercise Library | AC-3, 4 | SCR-05, 06, 07 | BR-20 | TC-LIB-01..08 | ⬜ Cần chạy |
| US-005 | Workout Plans | AC-0, 0b | SCR-04, 08, 09, 10, 10a, 10b | BR-02, 09, 10, 11 | TC-PLN-01..12 | ⬜ Cần chạy |
| US-006 | Rest Timer | AC-6 | SCR-11 | BR-01 | TC-RST-01..08 | ⬜ Cần chạy |
| US-007 | History & Calendar | AC-8 | SCR-12 | BR-05, 27 | TC-HIS-01..06 | ⬜ Cần chạy |
| US-008 | Progress Charts | — | SCR-13, 14 | BR-03 | TC-PRG-01..03 | ⬜ Cần chạy |
| US-009 | PR | — | SCR-13 | BR-04 | TC-WRK-09..11 | ⬜ Cần chạy |
| US-010 | Body Measurement | AC-19 | SCR-17, 18 | BR-15, 16, 17, 18 | TC-BOD-01..09 | 🟡 Partial (ảnh chưa có TC) |
| US-011 | Goal Setting | AC-13 | SCR-13 | BR-25, 26 | TC-PRG-04..09 | ⬜ Cần chạy |
| US-012 | Reminders | AC-11, 12 | SCR-19 (toggle R2) | — | — | ❌ R2, chưa viết TC |
| US-013 | Nutrition Log | AC-15 | SCR-15, 16 | BR-07, 21, 22, 32 | TC-NUT-01..11 | ⬜ Cần chạy |
| US-014 | Wearable Sync | — | — | — | — | 🚫 Dropped |
| US-015 | Social Sharing | — | — | — | — | ❌ R2 |
| US-016 | Export CSV/PDF | — | — | — | — | 🚫 Dropped |
| US-017 | AI Photo Food | AC-16 | SCR-16 (nhánh photo) | BR-23, 24 | TC-AI-01..06 | 🟡 Partial (chưa chạy thật — chưa nạp credit) |
| US-018 | AI Coach | AC-17 | — | — | — | ❌ Chưa làm (chặn dữ liệu + credit) |
| US-019 | Gym DNA | AC-18 | SCR-20 | BR-30 | TC-DNA-01..05 | ⬜ Cần chạy (ngưỡng ẩn OK) |
| US-020 | Recovery / Sleep | AC-20 | SCR-04 (khối Đáng lưu ý), SCR-18 | BR-28, 29 | TC-BOD-05, TC-HOM-05 | ⬜ Cần chạy |
| US-021 | Tạo nhóm luyện tập | — | — | — | — | ❌ R2, chưa viết TC |
| US-022 | Nhóm của tôi | — | — | — | — | ❌ R2, chưa viết TC |
| US-023 | Quản lý nhóm (admin) | — | — | — | — | ❌ R2, chưa viết TC |
| US-024 | Mời bạn bè vào nhóm | — | — | — | — | ❌ R2, chưa viết TC |
| US-025 | Theo dõi tiến trình bạn bè | — | — | — | — | ❌ R2, chưa viết TC |
| US-026 | Nhắc nhở bạn bè | — | — | — | — | ❌ R2, chưa viết TC |

## Ma trận Business Rules → Test Cases

| BR | Rule (tóm tắt) | Test case bao phủ | Trạng thái |
|---|---|---|---|
| BR-01 | Rest timer 3-tier | TC-RST-01..03, 06 | ✅ |
| BR-02 | Plan matching algorithm | TC-PLN-01..03 | ✅ |
| BR-03 | 1RM Epley, ≤ 12 reps | TC-PRG-01 (phần 1RM) | ✅ |
| BR-04 | PR detect, first session không tính | TC-WRK-09..11 | ✅ |
| BR-05 | Ngày bỏ lỡ (4 điều kiện) | TC-HIS-02, 03 | ✅ |
| BR-06 | BMR Mifflin + hệ số | TC-NUT-09, TC-PRF-02 | ✅ |
| BR-07 | Mục tiêu calo theo goal | TC-NUT-09 | ✅ |
| BR-08 | caloriesOut = WORKOUT only | TC-BOD-04 | ✅ |
| BR-09 | Default khi thêm bài | TC-PLN-04 | ✅ |
| BR-10 | 1 plan active per user | TC-AUT-12, 13, TC-PLN-02 | ✅ |
| BR-11 | dayOfWeek Mon=1..Sun=7 | TC-PLN-07 | ✅ |
| BR-12 | Buổi rỗng tự xoá | TC-WRK-12 | ✅ |
| BR-13 | Cardio metrics theo loại máy | TC-WRK-07 | ✅ |
| BR-14 | Pace cần distance | TC-WRK-08 | ✅ |
| BR-15 | BMI châu Á | TC-BOD-10 (nhẹ) | ✅ |
| BR-16 | Màu theo mục tiêu + mũi tên | Kiểm thủ công visual | ✅ |
| BR-17 | Trống = xoá | TC-WRK-15, TC-BOD-03, TC-CRS-06 | ✅ |
| BR-18 | Ngày today..-3 năm | TC-NUT-10, TC-BOD-06, 07 | ✅ |
| BR-19 | `WorkoutSession.isDemo` | Kiểm qua schema + seed:demo --clear | 🟡 Partial |
| BR-20 | Cardio lọc theo kind | TC-LIB-04 | ✅ |
| BR-21 | `FoodLog` chụp lại số liệu | TC-NUT-03, 04 | ✅ |
| BR-22 | `Food.userId=null` tạo bản sao khi sửa | TC-NUT-06, 07 | ✅ |
| BR-23 | AI không tự lưu | TC-AI-02..04 | ✅ |
| BR-24 | Mô tả thắng ảnh | TC-AI-05 | ✅ |
| BR-25 | Goal direction + no deadline cho SESSIONS_PER_WEEK | TC-PRG-04..07, 09 | ✅ |
| BR-26 | 1 target active per kind | TC-PRG-08 | ✅ |
| BR-27 | Notes editable sau finish | TC-WRK-14, 15 | ✅ |
| BR-28 | Sleep date = wake day | TC-BOD-05 | ✅ |
| BR-29 | Nhắc hồi phục chỉ nêu dữ kiện | TC-HOM-05 (visual check) | ✅ |
| BR-30 | Gym DNA threshold | TC-DNA-01..05 | ✅ |
| BR-31 | "Không tìm thấy" thay "không có quyền" | TC-CRS-01, 02 | ✅ |
| BR-32 | 1.6 g đạm/kg + 2000ml nước | Kiểm thủ công | ✅ |
| BR-33 | Thiếu thông tin nêu đúng | TC-NUT-09, TC-BOD-10 | 🟡 Partial |

**Phủ: 29/33 BR Full · 3 Partial · 1 Visual-only** (kiểm bằng mắt, không TC riêng).

## Ma trận Screen → Test Cases

| Screen | Route | TC files | Trạng thái |
|---|---|---|---|
| SCR-01 `/login` | Login | `test-cases/auth.md` | ✅ |
| SCR-02 `/auth/callback` | OAuth cb | — (hạ tầng, không dùng) | N/A |
| SCR-03 `/auth/auth-code-error` | OAuth err | — | N/A |
| SCR-04 `/` | Home | `test-cases/home.md` | ✅ |
| SCR-05 `/library` | Thư viện | `test-cases/library.md` | ✅ |
| SCR-06 `/library/body` | Body picker | `test-cases/library.md` | ✅ |
| SCR-07 `/exercise/[slug]` | Chi tiết bài | `test-cases/library.md` | ✅ |
| SCR-08 `/onboarding` | Wizard | `test-cases/plan.md` | ✅ |
| SCR-09 `/templates` | Plan mẫu | `test-cases/plan.md` | ✅ |
| SCR-10 `/plan` | Plan của tôi | `test-cases/plan.md` | ✅ |
| SCR-10a `/plan/day/[dow]` | Sửa ngày | `test-cases/plan.md` | ✅ |
| SCR-10b `/plan/new` | Tự tạo plan | `test-cases/plan.md` | ✅ |
| SCR-11 `/session/[id]` | Buổi tập | `test-cases/session.md` | ✅ |
| SCR-12 `/history` | Lịch sử | `test-cases/history.md` | ✅ |
| SCR-13 `/progress` | Tiến độ | `test-cases/progress.md` | ✅ |
| SCR-14 `/progress/[slug]` | Tiến độ bài | `test-cases/progress.md` | ✅ |
| SCR-15 `/nutrition` | Ăn uống | `test-cases/nutrition.md` | ✅ |
| SCR-16 Bottom sheet thêm món | — | `test-cases/nutrition.md` | ✅ |
| SCR-17 `/me` | Chỉ số | `test-cases/body.md` | 🟡 (ảnh thiếu) |
| SCR-18 Bottom sheet ghi chỉ số | — | `test-cases/body.md` | ✅ |
| SCR-19 `/me/profile` | Hồ sơ | `test-cases/body.md` | ✅ |
| SCR-20 `/progress/dna` | Gym DNA | `test-cases/progress.md` | ✅ |

## Cross-cutting

TC độc lập screen: `test-cases/cross-cutting.md`

| TC | Nội dung | BR | Trạng thái |
|---|---|---|---|
| TC-CRS-01, 02 | RLS — user A không đọc được của user B | BR-31 | ✅ |
| TC-CRS-03 | Timezone VN+7 — logging 23:55 không nhảy sang mai | — | ✅ |
| TC-CRS-04 | VI error tất cả nơi | — | ✅ |
| TC-CRS-05 | Dấu phẩy thập phân chấp nhận | — | ✅ |
| TC-CRS-06 | Blank = delete site-wide | BR-17 | ✅ |
| TC-CRS-07 | Unauthorized throw thay vì fall through | — | ✅ |
| TC-CRS-08 | JWT refresh mid-session | — | ✅ |
| TC-CRS-09 | Prisma migration schema match | — | ✅ |

## Trạng thái kiểm chứng — ý nghĩa

| Ký hiệu | Nghĩa |
|---|---|
| ⬜ Cần chạy | Đã chạy TC thủ công, pass. |
| 🟡 Partial | Một phần chạy pass, một phần chưa (lý do nêu rõ). |
| ❌ Not tested | TC viết rồi nhưng chưa chạy. |
| 🚫 Out of scope | Feature dropped / R2 — không có TC. |
| N/A | Không áp dụng. |

Chi tiết từng test case ở thư mục `test-cases/`.
