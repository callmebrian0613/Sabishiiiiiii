# ERD — Gym Tracker

---

## Toàn bộ ERD (16 live + 2 planned)

```mermaid
erDiagram
    User ||--o{ WorkoutPlan : has
    User ||--o{ WorkoutSession : logs
    User ||--o{ BodyMetric : tracks
    User ||--o{ DailyCalorie : tracks
    User ||--o{ Target : sets
    User ||--o{ SleepLog : logs
    User ||--o{ Food : "owns (if not shared)"
    User ||--o{ FoodLog : eats

    WorkoutPlanTemplate ||--o{ TemplatePlanDay : contains
    TemplatePlanDay ||--o{ TemplateExercise : holds
    TemplateExercise }o--|| ExerciseLibrary : references

    WorkoutPlan ||--o{ PlanDay : contains
    PlanDay ||--o{ PlanExercise : holds
    PlanDay ||--o{ WorkoutSession : scheduled
    PlanExercise }o--|| ExerciseLibrary : references

    WorkoutSession ||--o{ SessionSet : logs
    SessionSet }o--|| ExerciseLibrary : references

    Target }o--o| ExerciseLibrary : "LIFT target only"

    FoodLog }o--o| Food : "null if AI item"

    User ||..o{ ProgressPhoto : "R2 planned"
    User ||..o{ PushSubscription : "R2 planned"

    User {
      string id PK "UUID Supabase Auth"
      string email UK
      string name
      float heightCm
      float startWeightKg
      Sex sex
      int birthYear
      float activityFactor "1.2 / 1.35 / 1.5"
      Level level
      Goal goal
      EquipmentAccess equipmentAccess
      int daysPerWeek
      int sessionMinutes
      int defaultRestSec "BR-01 tier 3"
      boolean onboardingDone
    }

    ExerciseLibrary {
      string id PK
      string slug UK
      string name
      string nameVi
      ExerciseKind kind
      MuscleGroup primaryMuscle
      MuscleGroup secondaryMuscles
      Level level
      Equipment equipment
      Mechanic mechanic
      Force force
      int defaultRestSec "BR-01 tier 2"
      int defaultDurationSec
    }

    WorkoutPlanTemplate {
      string id PK
      string slug UK
      Level level
      Goal goal
      EquipmentAccess equipmentAccess
      int daysPerWeek
      int sessionMinutes
      int popularity "0-100 tiebreak"
    }

    TemplatePlanDay {
      string id PK
      string templateId FK
      int dayOfWeek "Mon=1 (BR-11)"
      MuscleGroup muscleGroups
      boolean restDay
    }

    TemplateExercise {
      string id PK
      string templateDayId FK
      string libraryId FK
      int orderIdx
      int targetSets
      string targetReps
      int targetRestSec
    }

    WorkoutPlan {
      string id PK
      string userId FK
      string name
      date weekStart
      boolean active "1 per user (BR-10)"
      string fromTemplateId
    }

    PlanDay {
      string id PK
      string planId FK
      int dayOfWeek
      MuscleGroup muscleGroups
      boolean restDay
      string label
    }

    PlanExercise {
      string id PK
      string planDayId FK
      string libraryId FK
      int orderIdx
      int targetSets
      string targetReps
      int targetRestSec "BR-01 tier 1"
    }

    WorkoutSession {
      string id PK
      string userId FK
      date date
      string planDayId FK
      string notes "editable after end (BR-27)"
      boolean isDemo "BR-19"
      datetime startedAt
      datetime endedAt "null=in progress"
    }

    SessionSet {
      string id PK
      string sessionId FK
      string libraryId FK
      int setNumber
      float weightKg
      int reps
      int rpe
      int durationSec
      float distanceM
      int avgHeartRate
      float incline "treadmill only (BR-13)"
      int resistanceLevel "bike/elliptical/rower/stair (BR-13)"
      int restSec "actual rest"
      string notes "locked after end (BR-27)"
    }

    BodyMetric {
      string id PK
      string userId FK
      date date UK
      float weightKg
      float chestCm
      float waistCm
      float armCm
      float thighCm
      float calfCm
    }

    DailyCalorie {
      string id PK
      string userId FK
      date date UK
      int caloriesIn
      int waterMl
      int caloriesOut "WORKOUT only (BR-08)"
    }

    SleepLog {
      string id PK
      string userId FK
      date date "WAKE day (BR-28)"
      string bedTime "HH:MM"
      string wakeTime "HH:MM"
      int minutes
      int quality "1-5"
    }

    Target {
      string id PK
      string userId FK
      TargetKind kind
      float value
      float startValue "direction inferred (BR-25)"
      string libraryId
      date deadline "null for SESSIONS_PER_WEEK"
      datetime achievedAt
    }

    Food {
      string id PK
      string userId "null=shared (BR-22)"
      string name
      FoodSource source
      string servingLabel
      float servingGram
      float kcal "per serving"
      float proteinG
      float carbG
      float fatG
      string barcode
    }

    FoodLog {
      string id PK
      string userId FK
      date date
      MealSlot slot
      string foodId "null if AI (BR-23)"
      FoodSource source
      string name "captured"
      float quantity
      float kcal "captured per serving (BR-21)"
      float proteinG
      float carbG
      float fatG
    }

    ProgressPhoto {
      string id PK
      string userId FK
      date date
      string imageUrl "private bucket"
      string caption
    }

    PushSubscription {
      string id PK
      string userId FK
      string endpoint
      string p256dh
      string auth
    }
```

---

## Phân hệ A — Workout Core

```mermaid
erDiagram
    WorkoutPlanTemplate ||--o{ TemplatePlanDay : contains
    TemplatePlanDay ||--o{ TemplateExercise : holds
    TemplateExercise }o--|| ExerciseLibrary : references

    WorkoutPlan ||--o{ PlanDay : contains
    PlanDay ||--o{ PlanExercise : holds
    PlanDay ||--o{ WorkoutSession : scheduled
    PlanExercise }o--|| ExerciseLibrary : references

    WorkoutSession ||--o{ SessionSet : logs
    SessionSet }o--|| ExerciseLibrary : references
```

Template → clone sang Plan của user → PlanDay → PlanExercise. Khi tập: WorkoutSession ghi vào PlanDay (hoặc ad-hoc). SessionSet gắn vào Session + Exercise.

---

## Phân hệ B — Body & Nutrition

```mermaid
erDiagram
    User ||--o{ BodyMetric : tracks
    User ||--o{ DailyCalorie : tracks
    User ||--o{ SleepLog : logs
    User ||--o{ Food : owns
    User ||--o{ FoodLog : eats
    FoodLog }o--o| Food : references

    BodyMetric {
      date date UK
      float weightKg
      float chestCm
      float waistCm
      float armCm
      float thighCm
      float calfCm
    }
    DailyCalorie {
      date date UK
      int caloriesIn
      int waterMl
      int caloriesOut
    }
    SleepLog {
      date date UK
      string bedTime
      string wakeTime
      int minutes
      int quality
    }
```

Mỗi ngày tối đa **1 bản ghi / 1 bảng** (UNIQUE `userId+date`). Lưu cùng lúc qua `saveBodyEntry` trong 1 transaction.

---

## Phân hệ C — Goals

```mermaid
erDiagram
    User ||--o{ Target : sets
    Target }o--o| ExerciseLibrary : "LIFT only"

    Target {
      TargetKind kind
      float value
      float startValue
      string libraryId "LIFT only"
      date deadline "null for sessions/week"
      datetime achievedAt
    }
```

1 active mỗi loại (BR-26). Hướng tăng/giảm suy ra từ `startValue` vs `value` (BR-25).

---

## Phân hệ D — R2 Planned

```mermaid
erDiagram
    User ||..o{ ProgressPhoto : "R2 - AC-19"
    User ||..o{ PushSubscription : "R2 - AC-12"

    ProgressPhoto {
      date date
      string imageUrl "private, signed URL"
      string caption
    }
    PushSubscription {
      string endpoint
      string p256dh
      string auth
    }
```

⚠️ **Ảnh thân thể là dữ liệu nhạy cảm** — cần quyết định object storage (Supabase Storage vs Vercel Blob) + chính sách truy cập. Push cần VAPID + PWA cài đặt (AC-11 trước AC-12).

---

## Cascade behavior

| Khi xoá | Kéo theo |
|---|---|
| `User` | tất cả plans, sessions, metrics, foods, logs, sleep, targets (cascade) |
| `WorkoutPlan` | PlanDays + PlanExercises (cascade) |
| `PlanDay` | PlanExercises + sessions.planDayId → NULL (SET NULL) |
| `WorkoutSession` | SessionSets (cascade) |
| `WorkoutPlanTemplate` | TemplatePlanDays + TemplateExercises (cascade) |
| `Food` | FoodLog.foodId → NULL (SET NULL) — giữ lịch sử ăn |
| `ExerciseLibrary` | **Không xoá** — tham chiếu nhiều nơi |

---

## Indexes chính

- `User.email` UNIQUE
- `ExerciseLibrary.slug` UNIQUE + `(primaryMuscle, level)` + `kind`
- `WorkoutPlan.(userId, active)` — Home query
- `PlanDay.(planId, dayOfWeek)` UNIQUE
- `WorkoutSession.(userId, date)` — history calendar
- `SessionSet.sessionId`, `SessionSet.libraryId` — PR detection, 1RM chart
- `BodyMetric.(userId, date)` UNIQUE
- `DailyCalorie.(userId, date)` UNIQUE
- `SleepLog.(userId, date)` UNIQUE
- `Target.(userId, achievedAt)`
- `Food.(userId, name)` + `Food.barcode`
- `FoodLog.(userId, date)` — nutrition daily view
