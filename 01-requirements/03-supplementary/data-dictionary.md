# Data Dictionary — Gym Tracker

## Quy ước chung

- **ID** dùng `cuid()` cho mọi bảng trừ `User.id` (= UUID của Supabase Auth sau AC-10).
- **`@db.Date`** dựng bằng `Date.UTC(y, m, d)` từ ngày local (`lib/plan.ts: todayDateOnly`) — không dùng `new Date()` để tránh lệch múi giờ +7.
- **`dayOfWeek`**: 1 = Thứ 2 … 7 = Chủ nhật (không giống `Date.getDay()` của JS).
- **Dấu phẩy thập phân** chấp nhận (`4,5` = `4.5`).
- **Nhập sai** → báo lỗi tiếng Việt ngay dưới ô, dữ liệu cũ giữ nguyên.

---

## User

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `id` | String (UUID/cuid) | — | — | — | = id Supabase Auth sau AC-10 |
| `email` | String | ✓ | — | email RFC 5322 | Dùng để đăng nhập |
| `name` | String | — | — | ≤ 100 ký tự | Hiển thị trong UI |
| `heightCm` | Float | ✓ | cm | 100–250 | Dùng tính BMR (BR-06) |
| `startWeightKg` | Float | ✓ | kg | 20–300 | Cân nặng ban đầu, tham chiếu cho Target |
| `sex` | Enum `Sex` | ✓ | — | MALE / FEMALE | Dùng công thức BMR |
| `birthYear` | Int | ✓ | năm | năm hiện tại − 100 … − 10 (2026: 1926–2016) | Tính tuổi cho BMR |
| `activityFactor` | Float | — | — | 1.2 / 1.35 / 1.5 | Hệ số vận động, mặc định 1.2 (BR-06) |
| `level` | Enum `Level` | ✓ | — | BEGINNER / INTERMEDIATE / ADVANCED | Onboarding — lọc plan mẫu (BR-02) |
| `goal` | Enum `Goal` | ✓ | — | 5 giá trị | Mục tiêu tập — khác hẳn `Target.kind` |
| `equipmentAccess` | Enum `EquipmentAccess` | ✓ | — | 3 giá trị | Hard-filter plan mẫu |
| `daysPerWeek` | Int | ✓ | ngày | 3–6 | Hard-filter plan mẫu |
| `sessionMinutes` | Int | ✓ | phút | 30 / 45 / 60 / 90 | Dùng chấm điểm plan mẫu |
| `onboardingDone` | Boolean | — | — | — | Mặc định false; true = cho vào `/` |
| `defaultRestSec` | Int | — | giây | 15–600, mặc định 90 | Tầng 3 của BR-01 |

---

## ExerciseLibrary

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `id` | String (cuid) | — | — | — | PK |
| `slug` | String | — | — | unique, URL-safe | Dùng trong URL `/exercise/[slug]` |
| `name` | String | — | — | ≤ 200 ký tự | Tên tiếng Anh |
| `nameVi` | String | ✓ | — | ≤ 200 ký tự | Tên tiếng Việt (nếu đã dịch) |
| `kind` | Enum `ExerciseKind` | — | — | 5 giá trị | Quyết định UI logger |
| `primaryMuscle` | Enum `MuscleGroup` | — | — | 14 giá trị | Lọc theo nhóm cơ |
| `secondaryMuscles` | `MuscleGroup[]` | — | — | — | Hiện trên trang chi tiết |
| `level` | Enum `Level` | — | — | 3 giá trị | Hard-filter BR-02 |
| `equipment` | Enum `Equipment` | — | — | 15 giá trị | Hard-filter theo dụng cụ |
| `mechanic` | Enum `Mechanic` | ✓ | — | COMPOUND / ISOLATION | Dùng cho defaultRest |
| `force` | Enum `Force` | ✓ | — | PUSH / PULL / STATIC | STATIC dùng giây thay reps |
| `instructions` | `String[]` | — | — | — | Hướng dẫn tiếng Anh, 907 bài đang là EN |
| `instructionsVi` | `String[]` | — | — | — | Dịch tuỳ chọn |
| `defaultRestSec` | Int | ✓ | giây | 15–600 | Tầng 2 của BR-01 |
| `defaultDurationSec` | Int | ✓ | giây | 1–7200 | Mặc định cho cardio/stretch |

Khởi tạo: 907 bài từ free-exercise-db (jsdelivr CDN) + 10 cardio custom + 1 pike push-up. `isCustom = true` chỉ dùng cho bài do người dùng thêm.

---

## WorkoutPlanTemplate (+ TemplatePlanDay + TemplateExercise)

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `slug` | String | — | — | unique | Đã seed 9 plan; URL /templates/[slug] |
| `level` | Enum `Level` | — | — | 3 giá trị | Hard-filter onboarding |
| `goal` | Enum `Goal` | — | — | 5 giá trị | +40 điểm nếu đúng mục tiêu |
| `equipmentAccess` | Enum `EquipmentAccess` | — | — | 3 giá trị | Hard-filter |
| `daysPerWeek` | Int | — | ngày | 3–6 | Hard-filter + chấm điểm |
| `sessionMinutes` | Int | — | phút | 30 / 45 / 60 / 90 | Chấm điểm |
| `popularity` | Int | — | — | 0–100 | Tie-breaker khi điểm bằng |

`TemplatePlanDay.dayOfWeek` 1..7 (BR-11). `TemplateExercise.targetReps` lưu dưới dạng chuỗi (vd `"8-12"`, `"AMRAP"`).

---

## WorkoutPlan (+ PlanDay + PlanExercise)

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `userId` | String | — | — | → User | Chủ sở hữu (BR-31) |
| `name` | String | — | — | ≤ 100 ký tự | Tên user đặt |
| `weekStart` | `@db.Date` | — | ngày | Mon = 1 (BR-11) | Tuần bắt đầu (`mondayOfThisWeek`) |
| `active` | Boolean | — | — | — | **Đúng 1 active mỗi user** (BR-10) |
| `fromTemplateId` | String | ✓ | — | slug của template | Null = plan tự tạo |

`PlanExercise`: `targetSets` 1–20, `targetReps` chuỗi, `targetRestSec` 0–600, `targetDurationSec` 1–7200, `targetDistanceM` > 0, `targetHeartRate` 30–230. Tất cả nullable — mặc định khi thêm bài theo BR-09.

---

## WorkoutSession (+ SessionSet)

### WorkoutSession

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `userId` | String | — | — | → User | Chủ sở hữu |
| `date` | `@db.Date` | — | ngày | today..-3 năm (BR-18) | Ngày tập |
| `planDayId` | String | ✓ | — | → PlanDay | Null = buổi ad-hoc |
| `notes` | String | ✓ | — | ≤ 1000 ký tự (BR-27) | Ghi chú buổi. **Sửa được sau khi kết thúc** (BR-27) |
| `isDemo` | Boolean | — | — | — | Dữ liệu seed demo (BR-19) — **không dùng `notes` cho việc này** |
| `startedAt` | DateTime? | ✓ | — | — | Đặt khi tap "Bắt đầu buổi" |
| `endedAt` | DateTime? | ✓ | — | — | Đặt khi finishSession. Null = đang dở |

Kết thúc mà không có set nào → **xoá luôn** (BR-12).

### SessionSet

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `sessionId` | String | — | — | → Session | Cascade delete |
| `libraryId` | String | — | — | → ExerciseLibrary | Bài tập |
| `setNumber` | Int | — | — | 1..n | Thứ tự set trong 1 bài |
| `weightKg` | Float | ✓ | kg | 0–500 | STRENGTH |
| `reps` | Int | ✓ | reps | 0–200, số nguyên | STRENGTH |
| `rpe` | Int | ✓ | điểm | 1–10 | Rate of Perceived Exertion |
| `durationSec` | Int | ✓ | giây | 1–7200 | Cardio / STATIC strength |
| `distanceM` | Float | ✓ | mét | 10–300000 | Cardio có quãng đường (BR-14) |
| `avgHeartRate` | Int | ✓ | bpm | 30–230 | Cardio |
| `maxHeartRate` | Int | ✓ | bpm | 30–230 | Cardio |
| `caloriesBurned` | Int | ✓ | kcal | 0–5000 | Lấy từ đồng hồ |
| `incline` | Float | ✓ | % | 0–30 | **Chỉ treadmill** (BR-13) |
| `resistanceLevel` | Int | ✓ | — | 1–30 | **Chỉ bike/elliptical/rower/stair** (BR-13) |
| `avgPaceSecPerKm` | Int | ✓ | giây/km | — | Tính lại khi có distance (BR-14) |
| `restSec` | Int | ✓ | giây | 0–1800 | Nghỉ **thực tế** sau set này |
| `notes` | String | ✓ | — | ≤ 300 ký tự (BR-27) | **Khoá sau khi buổi kết thúc** (BR-27) |

---

## BodyMetric

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `date` | `@db.Date` | — | ngày | today..-3 năm (BR-18) | 1 bản ghi / ngày (UNIQUE) |
| `weightKg` | Float | ✓ | kg | 20–300 | Để trống = xoá (BR-17) |
| `chestCm` | Float | ✓ | cm | 40–200 | |
| `waistCm` | Float | ✓ | cm | 40–200 | |
| `armCm` | Float | ✓ | cm | 15–80 | |
| `thighCm` | Float | ✓ | cm | 25–120 | |
| `calfCm` | Float | ✓ | cm | 20–80 | |

Để trống **mọi cột** = xoá luôn bản ghi (BR-17).

---

## DailyCalorie

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `date` | `@db.Date` | — | ngày | — | 1 bản ghi / ngày (UNIQUE) |
| `caloriesIn` | Int | ✓ | kcal | 0–15000 | Ghi tay. Có FoodLog thì ưu tiên tổng từ FoodLog |
| `waterMl` | Int | ✓ | ml | 0–10000 | Đích tham khảo 2000 ml/ngày (BR-32) |
| `caloriesOut` | Int | ✓ | kcal | 0–5000 | **Calo BUỔI TẬP từ đồng hồ**, không phải cả ngày (BR-08) |

---

## SleepLog

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `date` | `@db.Date` | — | ngày | — | **Ngày THỨC DẬY**, không phải ngày đi ngủ (BR-28) |
| `bedTime` | String | ✓ | — | `"HH:MM"` 24h | Giờ đi ngủ. **Phải có nếu lưu** (BR-28) |
| `wakeTime` | String | ✓ | — | `"HH:MM"` 24h | Giờ dậy. Phải có đồng thời với `bedTime` |
| `minutes` | Int | — | phút | 0–1440 | Tính sẵn, xử lý qua nửa đêm |
| `quality` | Int | ✓ | điểm | 1–5, số nguyên | 1 = rất tệ, 5 = rất ngon |

---

## Target

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `kind` | Enum `TargetKind` | — | — | WEIGHT / LIFT / SESSIONS_PER_WEEK | **1 cái mỗi loại** (BR-26) |
| `value` | Float | — | kg / buổi | > 0 | Đích cần đạt |
| `startValue` | Float | ✓ | kg / buổi | — | Hướng (tăng/giảm) suy ra từ đây (BR-25) |
| `libraryId` | String | ✓ | — | → ExerciseLibrary | Chỉ dùng cho LIFT |
| `deadline` | `@db.Date` | ✓ | ngày | > today | `SESSIONS_PER_WEEK` không có hạn chót (BR-25) |
| `achievedAt` | DateTime | ✓ | — | — | Null = đang theo đuổi |

---

## Food (+ FoodLog)

### Food

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `userId` | String | ✓ | — | → User | **Null = món dùng chung** (BR-22) |
| `name` | String | — | — | ≤ 100 ký tự | Tên món |
| `source` | Enum `FoodSource` | — | — | SEED / USER / AI / OFF | Nguồn số liệu |
| `servingLabel` | String | — | — | ≤ 50 ký tự | Mô tả khẩu phần (vd "1 tô") |
| `servingGram` | Float | ✓ | g | > 0 | Để quy đổi sau này |
| `kcal` | Float | — | kcal | 0–5000 / khẩu phần | Của **1 khẩu phần** (BR-21) |
| `proteinG` / `carbG` / `fatG` | Float | ✓ | g | 0–500 / khẩu phần | Của 1 khẩu phần |
| `barcode` | String | ✓ | — | — | Món Open Food Facts |

Người dùng sửa món dùng chung → tạo **bản sao riêng** (BR-22), bản gốc không đụng.

### FoodLog

| Trường | Kiểu | Null? | Đơn vị | Khoảng hợp lệ | Ý nghĩa |
|---|---|---|---|---|---|
| `date` | `@db.Date` | — | ngày | today..-3 năm (BR-18) | — |
| `slot` | Enum `MealSlot` | — | — | BREAKFAST / LUNCH / DINNER / SNACK | — |
| `foodId` | String | ✓ | — | → Food | Null nếu món AI (BR-23) |
| `source` | Enum `FoodSource` | — | — | 4 giá trị | AI có nhãn cam trong UI |
| `name` | String | — | — | ≤ 100 ký tự | **Chụp lại** tên lúc ghi |
| `quantity` | Float | — | khẩu phần | 0.1–20 | Tổng kcal = kcal × quantity |
| `kcal` | Float | — | kcal | 0–5000 / khẩu phần | **Chụp lại** (BR-21) |
| `proteinG` / `carbG` / `fatG` | Float | ✓ | g | 0–500 / khẩu phần | **Chụp lại** |

**Sửa `Food` sau này không viết lại lịch sử** (BR-21).

---

## Enum nhanh

| Enum | Giá trị |
|---|---|
| `MuscleGroup` | CHEST · BACK · SHOULDERS · BICEPS · TRICEPS · QUADS · HAMSTRINGS · GLUTES · CALVES · ABS · FOREARMS · TRAPS · FULL_BODY · CARDIO |
| `Level` | BEGINNER · INTERMEDIATE · ADVANCED |
| `Equipment` | BARBELL · DUMBBELL · MACHINE · CABLE · BODYWEIGHT · KETTLEBELL · BAND · TREADMILL · STATIONARY_BIKE · ELLIPTICAL · ROWING_MACHINE · STAIR_CLIMBER · JUMP_ROPE · OUTDOOR · OTHER |
| `Mechanic` | COMPOUND · ISOLATION |
| `Force` | PUSH · PULL · STATIC |
| `ExerciseKind` | STRENGTH · CARDIO · STRETCHING · PLYOMETRIC · STRONGMAN |
| `Goal` | BUILD_MUSCLE · LOSE_FAT · STRENGTH · ENDURANCE · GENERAL_FITNESS |
| `EquipmentAccess` | FULL_GYM · HOME_WITH_WEIGHTS · BODYWEIGHT_ONLY |
| `Sex` | MALE · FEMALE |
| `TargetKind` | WEIGHT · LIFT · SESSIONS_PER_WEEK |
| `FoodSource` | SEED · USER · AI · OFF |
| `MealSlot` | BREAKFAST · LUNCH · DINNER · SNACK |

⚠️ **Lưu ý đặt tên: bảng `Target` khác enum `Goal`.** `Goal` = *kiểu* mục tiêu tập (tăng cơ/giảm mỡ, dùng để gợi ý plan mẫu). `Target` = mục tiêu **đo được** của user (cân nặng/tạ/số buổi). Hai khái niệm khác nhau.
