# Screen Inventory — Gym Tracker

20 màn hình ở R1, ánh xạ sang 20 user story. Mỗi màn có 1 mô tả chi tiết trong `screens/`.

## Điều hướng tổng quan

**Bottom nav 5 tab** (hiện ở mọi màn sau khi đăng nhập): Hôm nay · Thư viện · Ăn uống · Lịch sử · Tôi.
Nav **ẩn** ở `/login` và `/auth/*`.

```mermaid
flowchart TD
    Login([SCR-01 /login]) --> Onb{onboardingDone?}
    Onb -- Không --> Onboarding[SCR-07 /onboarding]
    Onb -- Có --> Home[SCR-04 /]

    Onboarding --> Templates[SCR-08 /templates]
    Templates --> Home

    Home --> Session[SCR-11 /session/:id]
    Home --> Plan[SCR-09 /plan]

    Plan --> PlanDay[SCR-10a /plan/day/:dow]
    Plan --> PlanNew[SCR-10b /plan/new]

    Nav[Bottom nav] --> Home
    Nav --> Library[SCR-05 /library]
    Nav --> Nutrition[SCR-15 /nutrition]
    Nav --> History[SCR-12 /history]
    Nav --> Me[SCR-17 /me]

    Library --> BodyPicker[SCR-06 /library/body]
    Library --> ExerciseDetail[SCR-07x /exercise/:slug]
    BodyPicker --> Library

    History --> Session

    Progress[SCR-13 /progress] --> ProgressDetail[SCR-14 /progress/:slug]
    Progress --> DNA[SCR-20 /progress/dna]
    Home -.-> Progress
    Me -.-> Progress

    Nutrition --> FoodSheet[SCR-16 Bottom sheet thêm món]

    Me --> BodySheet[SCR-18 Bottom sheet ghi chỉ số]
    Me --> Profile[SCR-19 /me/profile]
```

Đường đứt nét = truy cập gián tiếp qua link trên card/widget, không có nav tab riêng.

## Danh sách màn hình

| # | Route | Tên | Nhóm | US | Vai | File |
|---|---|---|---|---|---|---|
| SCR-01 | `/login` | Đăng nhập / Đăng ký | Auth | US-001 | Khách | `screens/auth.md` |
| SCR-02 | `/auth/callback` | OAuth callback | Auth | US-001 | Khách | `screens/auth.md` |
| SCR-03 | `/auth/auth-code-error` | OAuth error | Auth | US-001 | Khách | `screens/auth.md` |
| SCR-04 | `/` | Hôm nay tập gì | Hôm nay | US-005, 020 | Người tập | `screens/home.md` |
| SCR-05 | `/library` | Thư viện 907 bài | Thư viện | US-004 | Người tập | `screens/library.md` |
| SCR-06 | `/library/body` | Chọn theo hình cơ thể | Thư viện | US-004 | Người tập | `screens/library.md` |
| SCR-07 | `/exercise/[slug]` | Chi tiết 1 bài | Thư viện | US-004 | Người tập | `screens/library.md` |
| SCR-08 | `/onboarding` | Wizard 4 bước | Kế hoạch | US-005 | Người tập mới | `screens/plan.md` |
| SCR-09 | `/templates` | 9 plan mẫu | Kế hoạch | US-005 | Người tập | `screens/plan.md` |
| SCR-10 | `/plan` | Plan của tôi | Kế hoạch | US-005 | Người tập | `screens/plan.md` |
| SCR-10a | `/plan/day/[dow]` | Sửa 1 ngày | Kế hoạch | US-005 | Người tập | `screens/plan.md` |
| SCR-10b | `/plan/new` | Tự tạo plan | Kế hoạch | US-005 | Người tập | `screens/plan.md` |
| SCR-11 | `/session/[id]` | Ghi buổi tập | Buổi tập | US-003, 006 | Người tập | `screens/session.md` |
| SCR-12 | `/history` | Lịch sử theo tháng | Lịch sử | US-007 | Người tập | `screens/history.md` |
| SCR-13 | `/progress` | Tiến độ | Tiến độ | US-008, 009, 011 | Người tập | `screens/progress.md` |
| SCR-14 | `/progress/[slug]` | Tiến độ 1 bài | Tiến độ | US-008 | Người tập | `screens/progress.md` |
| SCR-20 | `/progress/dna` | Gym DNA | Tiến độ | US-019 | Người tập | `screens/progress.md` |
| SCR-15 | `/nutrition` | Nhật ký ăn uống | Ăn uống | US-013 | Người tập | `screens/nutrition.md` |
| SCR-16 | — | Bottom sheet thêm món | Ăn uống | US-013, 017 | Người tập | `screens/nutrition.md` |
| SCR-17 | `/me` | Chỉ số cơ thể | Tôi | US-010, 020 | Người tập | `screens/me.md` |
| SCR-18 | — | Bottom sheet ghi chỉ số | Tôi | US-010, 020 | Người tập | `screens/me.md` |
| SCR-19 | `/me/profile` | Hồ sơ | Tôi | US-002 | Người tập | `screens/me.md` |

## Trạng thái

| Trạng thái | Số lượng | Màn hình |
|---|---|---|
| ✅ Đang chạy trong production | 19 | tất cả trừ các màn R2 |
| 🟡 Thiếu phần | 1 | SCR-17 `/me` — thiếu khối ảnh tiến độ (US-010 WIP) |
| ❌ Chưa làm — R2 | — | PWA install prompt (AC-11), notification toggle (AC-12), nhóm luyện tập (US-021+) |

Chi tiết từng màn ở `screens/`.
