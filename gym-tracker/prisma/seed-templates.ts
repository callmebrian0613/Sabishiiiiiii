// prisma/seed-templates.ts
// Chạy SAU khi đã chạy seed.ts (cần ExerciseLibrary có sẵn)
// Thêm vào package.json:
//   "prisma": { "seed": "tsx prisma/seed.ts && tsx prisma/seed-templates.ts" }
//
// Chứa các template plan có sẵn để suggest cho user mới.
// Mỗi template match 1 tổ hợp (level × goal × equipment × days × duration).

import { PrismaClient, Level, Goal, EquipmentAccess, MuscleGroup } from '@prisma/client';

const prisma = new PrismaClient();

type TemplateDay = {
  dayOfWeek: number;
  label?: string;
  muscleGroups: MuscleGroup[];
  restDay?: boolean;
  exercises?: {
    librarySlug: string;      // slug trong ExerciseLibrary (free-exercise-db id)
    sets?: number;
    reps?: string;
    restSec?: number;
    durationSec?: number;
    distanceM?: number;
  }[];
};

type Template = {
  slug: string;
  name: string;
  nameVi: string;
  description: string;
  descriptionVi: string;
  level: Level;
  goal: Goal;
  equipmentAccess: EquipmentAccess;
  daysPerWeek: number;
  sessionMinutes: number;
  popularity: number;
  days: TemplateDay[];
};

// ========================================================
// TEMPLATE 1 — Beginner Full Body 3 ngày (gym)
// ========================================================
const T_BEGINNER_FB_3: Template = {
  slug: 'beginner-full-body-3-gym',
  name: 'Beginner Full Body — 3 days/week',
  nameVi: 'Người mới — Full Body 3 buổi/tuần',
  description: 'Perfect for complete beginners. Compound lifts 3x per week with full rest between sessions.',
  descriptionVi: 'Dành cho người mới tập hoàn toàn. Tập full body 3 buổi/tuần (T2-T4-T6), tập trung các bài compound chính để làm quen kỹ thuật.',
  level: 'BEGINNER',
  goal: 'GENERAL_FITNESS',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 3,
  sessionMinutes: 60,
  popularity: 100,
  days: [
    { dayOfWeek: 1, label: 'Full Body A', muscleGroups: ['QUADS', 'CHEST', 'BACK', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Plank', sets: 3, durationSec: 30 },
    ]},
    { dayOfWeek: 2, muscleGroups: [], restDay: true },
    { dayOfWeek: 3, label: 'Full Body B', muscleGroups: ['HAMSTRINGS', 'SHOULDERS', 'BACK'], exercises: [
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Standing_Military_Press', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Pullups', sets: 3, reps: 'max', restSec: 120 },
      { librarySlug: 'Crunches', sets: 3, reps: '15-20' },
    ]},
    { dayOfWeek: 4, muscleGroups: [], restDay: true },
    { dayOfWeek: 5, label: 'Full Body C', muscleGroups: ['QUADS', 'CHEST', 'BICEPS', 'TRICEPS'], exercises: [
      { librarySlug: 'Leg_Press', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Incline_Dumbbell_Press', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Dumbbell_Bicep_Curl', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Triceps_Pushdown', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 2 — Beginner Upper/Lower 4 ngày (gym)
// ========================================================
const T_BEGINNER_UL_4: Template = {
  slug: 'beginner-upper-lower-4-gym',
  name: 'Beginner Upper/Lower — 4 days/week',
  nameVi: 'Người mới — Upper/Lower 4 buổi/tuần',
  description: 'Split upper and lower body across 4 days for more volume per muscle.',
  descriptionVi: 'Chia thân trên và thân dưới thành 4 buổi/tuần. Phù hợp khi muốn tăng khối lượng tập nhưng vẫn kiểm soát được.',
  level: 'BEGINNER',
  goal: 'BUILD_MUSCLE',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 4,
  sessionMinutes: 60,
  popularity: 90,
  days: [
    { dayOfWeek: 1, label: 'Upper A', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, reps: '6-8', restSec: 120 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 4, reps: '6-8', restSec: 120 },
      { librarySlug: 'Standing_Military_Press', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Wide-Grip_Lat_Pulldown', sets: 3, reps: '10-12', restSec: 90 },
    ]},
    { dayOfWeek: 2, label: 'Lower A', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 4, reps: '6-8', restSec: 150 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Leg_Press', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Standing_Calf_Raises', sets: 4, reps: '12-15' },
    ]},
    { dayOfWeek: 3, muscleGroups: [], restDay: true },
    { dayOfWeek: 4, label: 'Upper B', muscleGroups: ['CHEST', 'BACK', 'BICEPS', 'TRICEPS'], exercises: [
      { librarySlug: 'Incline_Dumbbell_Press', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Pullups', sets: 4, reps: 'max', restSec: 120 },
      { librarySlug: 'Dumbbell_Bicep_Curl', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Triceps_Pushdown', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 5, label: 'Lower B', muscleGroups: ['QUADS', 'HAMSTRINGS', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Deadlift', sets: 4, reps: '5-6', restSec: 180 },
      { librarySlug: 'Bodyweight_Walking_Lunge', sets: 3, reps: '10/leg', restSec: 90 },
      { librarySlug: 'Lying_Leg_Curls', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Plank', sets: 3, durationSec: 45 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 3 — Beginner Home Bodyweight 3 ngày
// ========================================================
const T_BEGINNER_BW_3: Template = {
  slug: 'beginner-bodyweight-3-home',
  name: 'Beginner Bodyweight — 3 days/week (Home)',
  nameVi: 'Người mới — Bodyweight 3 buổi/tuần (tập ở nhà)',
  description: 'No equipment needed. Full body with bodyweight basics.',
  descriptionVi: 'Không cần dụng cụ, tập ở nhà. Full body với các bài tự trọng cơ bản. Hợp người chưa đi gym.',
  level: 'BEGINNER',
  goal: 'GENERAL_FITNESS',
  equipmentAccess: 'BODYWEIGHT_ONLY',
  daysPerWeek: 3,
  sessionMinutes: 30,
  popularity: 95,
  days: [
    { dayOfWeek: 1, label: 'Full Body', muscleGroups: ['CHEST', 'QUADS', 'ABS'], exercises: [
      { librarySlug: 'Pushups', sets: 3, reps: '8-12', restSec: 60 },
      { librarySlug: 'Bodyweight_Squat', sets: 3, reps: '15-20', restSec: 60 },
      { librarySlug: 'Plank', sets: 3, durationSec: 30 },
    ]},
    { dayOfWeek: 2, muscleGroups: [], restDay: true },
    { dayOfWeek: 3, label: 'Full Body', muscleGroups: ['BACK', 'GLUTES', 'ABS'], exercises: [
      { librarySlug: 'Inverted_Row', sets: 3, reps: '8-12', restSec: 60 },
      { librarySlug: 'Butt_Lift_Bridge', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Crunches', sets: 3, reps: '15-20' },
    ]},
    { dayOfWeek: 4, muscleGroups: [], restDay: true },
    { dayOfWeek: 5, label: 'Full Body', muscleGroups: ['SHOULDERS', 'QUADS', 'ABS'], exercises: [
      { librarySlug: 'pike-push-up', sets: 3, reps: '6-10', restSec: 60 },
      { librarySlug: 'Bodyweight_Walking_Lunge', sets: 3, reps: '10/leg', restSec: 60 },
      { librarySlug: 'Plank', sets: 3, durationSec: 45 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 4 — Fat Loss 5 ngày (strength + cardio mix)
// ========================================================
const T_FATLOSS_5: Template = {
  slug: 'fatloss-mixed-5-gym',
  name: 'Fat Loss Mix — 5 days/week',
  nameVi: 'Giảm mỡ — 5 buổi/tuần (strength + cardio)',
  description: '3 strength + 2 cardio sessions per week. Great for recomposition.',
  descriptionVi: '3 buổi strength + 2 buổi cardio mỗi tuần. Phù hợp mục tiêu giảm mỡ, giữ cơ.',
  level: 'INTERMEDIATE',
  goal: 'LOSE_FAT',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 5,
  sessionMinutes: 60,
  popularity: 85,
  days: [
    { dayOfWeek: 1, label: 'Upper Strength', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Standing_Military_Press', sets: 3, reps: '10-12', restSec: 75 },
      { librarySlug: 'Pullups', sets: 3, reps: 'max' },
    ]},
    { dayOfWeek: 2, label: 'Cardio', muscleGroups: ['CARDIO'], exercises: [
      { librarySlug: 'treadmill-running', durationSec: 2400 },     // 40 phút
    ]},
    { dayOfWeek: 3, label: 'Lower Strength', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 4, reps: '8-10', restSec: 120 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Barbell_Walking_Lunge', sets: 3, reps: '12/leg', restSec: 60 },
    ]},
    { dayOfWeek: 4, muscleGroups: [], restDay: true },
    { dayOfWeek: 5, label: 'Full Body', muscleGroups: ['FULL_BODY', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Deadlift', sets: 3, reps: '5-6', restSec: 150 },
      { librarySlug: 'Dumbbell_Bench_Press', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Plank', sets: 3, durationSec: 45 },
    ]},
    { dayOfWeek: 6, label: 'Cardio', muscleGroups: ['CARDIO'], exercises: [
      { librarySlug: 'stationary-bike', durationSec: 2700 },      // 45 phút
    ]},
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 5 — Intermediate PPL 6 ngày
// ========================================================
const T_PPL_6: Template = {
  slug: 'ppl-6-gym',
  name: 'Push Pull Legs — 6 days/week',
  nameVi: 'Push Pull Legs (PPL) — 6 buổi/tuần',
  description: 'Classic 6-day PPL split for building muscle.',
  descriptionVi: 'Chia Push (ngực-vai-tay sau), Pull (lưng-tay trước), Legs (chân), lặp 2 lần/tuần. Volume cao để tăng cơ.',
  level: 'INTERMEDIATE',
  goal: 'BUILD_MUSCLE',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 6,
  sessionMinutes: 75,
  popularity: 80,
  days: [
    { dayOfWeek: 1, label: 'Push A', muscleGroups: ['CHEST', 'SHOULDERS', 'TRICEPS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, reps: '6-8', restSec: 120 },
      { librarySlug: 'Standing_Military_Press', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Incline_Dumbbell_Press', sets: 3, reps: '10-12', restSec: 75 },
      { librarySlug: 'Triceps_Pushdown', sets: 3, reps: '12-15', restSec: 60 },
    ]},
    { dayOfWeek: 2, label: 'Pull A', muscleGroups: ['BACK', 'BICEPS'], exercises: [
      { librarySlug: 'Barbell_Deadlift', sets: 4, reps: '5-6', restSec: 180 },
      { librarySlug: 'Pullups', sets: 4, reps: 'max', restSec: 120 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Dumbbell_Bicep_Curl', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 3, label: 'Legs A', muscleGroups: ['QUADS', 'HAMSTRINGS', 'CALVES'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 4, reps: '6-8', restSec: 150 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Barbell_Walking_Lunge', sets: 3, reps: '12/leg', restSec: 60 },
      { librarySlug: 'Standing_Calf_Raises', sets: 4, reps: '12-15' },
    ]},
    { dayOfWeek: 4, label: 'Push B', muscleGroups: ['CHEST', 'SHOULDERS', 'TRICEPS'], exercises: [
      { librarySlug: 'Incline_Dumbbell_Press', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Side_Lateral_Raise', sets: 4, reps: '12-15', restSec: 60 },
      { librarySlug: 'Dumbbell_Flyes', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'EZ-Bar_Skullcrusher', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 5, label: 'Pull B', muscleGroups: ['BACK', 'BICEPS'], exercises: [
      { librarySlug: 'Wide-Grip_Lat_Pulldown', sets: 4, reps: '8-10', restSec: 90 },
      { librarySlug: 'Seated_Cable_Rows', sets: 4, reps: '10-12', restSec: 75 },
      { librarySlug: 'Hammer_Curls', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 6, label: 'Legs B', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES'], exercises: [
      { librarySlug: 'Leg_Press', sets: 4, reps: '10-12', restSec: 90 },
      { librarySlug: 'Lying_Leg_Curls', sets: 4, reps: '10-12', restSec: 60 },
      { librarySlug: 'Barbell_Hip_Thrust', sets: 3, reps: '8-10', restSec: 90 },
    ]},
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 6 — PHUL (Advanced, 4 ngày)
//
// Dựa trên PHUL (Power Hypertrophy Upper Lower), một chương trình đã được công
// bố rộng rãi: 2 buổi nặng ít rep (3-5), 2 buổi nhiều rep (8-12), mỗi nhóm cơ
// tập 2 lần/tuần. Số set/rep lấy theo mức các nguồn mô tả PHUL thống nhất với
// nhau; các nguồn khác nhau ở chi tiết nhỏ (8-10 hay 8-12 cho ngày hypertrophy).
// ========================================================
const T_PHUL_4: Template = {
  slug: 'phul-advanced-4-gym',
  name: 'PHUL — Power Hypertrophy Upper Lower, 4 days/week',
  nameVi: 'PHUL — Nâng cao, 4 buổi/tuần',
  description: 'Two heavy low-rep days and two higher-rep days. Each muscle group twice a week.',
  descriptionVi:
    'Hai buổi nặng (3-5 rep) để tăng sức mạnh, hai buổi nhiều rep (8-12) để tăng cơ. Mỗi nhóm cơ được tập 2 lần/tuần. ' +
    'Dành cho người đã tập vững kỹ thuật các bài compound và chịu được khối lượng lớn. Tập T2-T3, nghỉ T4, tập T5-T6.',
  level: 'ADVANCED',
  goal: 'BUILD_MUSCLE',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 4,
  sessionMinutes: 60,
  popularity: 85,
  days: [
    { dayOfWeek: 1, label: 'Upper Power', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 4, reps: '3-5', restSec: 180 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 4, reps: '3-5', restSec: 180 },
      { librarySlug: 'Standing_Military_Press', sets: 3, reps: '5-8', restSec: 120 },
      { librarySlug: 'Pullups', sets: 3, reps: '6-10', restSec: 120 },
      { librarySlug: 'Barbell_Curl', sets: 3, reps: '6-10', restSec: 90 },
      { librarySlug: 'EZ-Bar_Skullcrusher', sets: 3, reps: '6-10', restSec: 90 },
    ]},
    { dayOfWeek: 2, label: 'Lower Power', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 4, reps: '3-5', restSec: 180 },
      { librarySlug: 'Barbell_Deadlift', sets: 3, reps: '3-5', restSec: 180 },
      { librarySlug: 'Leg_Press', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Lying_Leg_Curls', sets: 3, reps: '6-10', restSec: 90 },
      { librarySlug: 'Barbell_Seated_Calf_Raise', sets: 4, reps: '8-12', restSec: 60 },
    ]},
    { dayOfWeek: 3, muscleGroups: [], restDay: true },
    { dayOfWeek: 4, label: 'Upper Hypertrophy', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS'], exercises: [
      { librarySlug: 'Incline_Dumbbell_Press', sets: 4, reps: '8-12', restSec: 90 },
      { librarySlug: 'Seated_Cable_Rows', sets: 4, reps: '8-12', restSec: 90 },
      { librarySlug: 'Dumbbell_Shoulder_Press', sets: 3, reps: '8-12', restSec: 90 },
      { librarySlug: 'Wide-Grip_Lat_Pulldown', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Cable_Crossover', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Hammer_Curls', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Triceps_Pushdown_-_Rope_Attachment', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 5, label: 'Lower Hypertrophy', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES', 'ABS'], exercises: [
      { librarySlug: 'Front_Barbell_Squat', sets: 4, reps: '8-12', restSec: 120 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8-12', restSec: 120 },
      { librarySlug: 'Leg_Extensions', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Seated_Leg_Curl', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Hanging_Leg_Raise', sets: 3, reps: '12-15', restSec: 60 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 7 — Sức mạnh 4 ngày (Advanced)
//
// Một bài chính mỗi buổi, tập nặng ít rep, nghỉ dài — kiểu 5/3/1 của Jim Wendler
// và các chương trình sức mạnh cùng họ. Đây là template DUY NHẤT cho mục tiêu
// STRENGTH; trước đó app không có cái nào.
// ========================================================
const T_STRENGTH_4: Template = {
  slug: 'strength-advanced-4-gym',
  name: 'Strength — 4 days/week, one main lift per session',
  nameVi: 'Sức mạnh — Nâng cao, 4 buổi/tuần',
  description: 'One heavy main lift per session with long rests, then accessories that support it.',
  descriptionVi:
    'Mỗi buổi một bài chính tập nặng (squat, bench, deadlift, đẩy vai), nghỉ 3-4 phút giữa set, ' +
    'sau đó là các bài phụ trợ. Mục tiêu là tăng mức tạ tối đa chứ không phải khối lượng tập. ' +
    'Buổi dài vì thời gian nghỉ chiếm phần lớn.',
  level: 'ADVANCED',
  goal: 'STRENGTH',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 4,
  sessionMinutes: 75,
  popularity: 80,
  days: [
    { dayOfWeek: 1, label: 'Squat', muscleGroups: ['QUADS', 'HAMSTRINGS', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 5, reps: '5', restSec: 240 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '8', restSec: 120 },
      { librarySlug: 'Leg_Press', sets: 3, reps: '10', restSec: 90 },
      { librarySlug: 'Hanging_Leg_Raise', sets: 3, reps: '12-15', restSec: 60 },
    ]},
    { dayOfWeek: 2, label: 'Bench', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS', 'TRICEPS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 5, reps: '5', restSec: 240 },
      { librarySlug: 'Close-Grip_Barbell_Bench_Press', sets: 3, reps: '8', restSec: 120 },
      { librarySlug: 'Seated_Cable_Rows', sets: 4, reps: '8', restSec: 90 },
      { librarySlug: 'Side_Lateral_Raise', sets: 3, reps: '12-15', restSec: 60 },
    ]},
    { dayOfWeek: 3, muscleGroups: [], restDay: true },
    { dayOfWeek: 4, label: 'Deadlift', muscleGroups: ['BACK', 'HAMSTRINGS', 'GLUTES', 'TRAPS'], exercises: [
      { librarySlug: 'Barbell_Deadlift', sets: 5, reps: '3', restSec: 240 },
      { librarySlug: 'Good_Morning', sets: 3, reps: '8', restSec: 120 },
      { librarySlug: 'Barbell_Shrug', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Pullups', sets: 4, reps: '6-8', restSec: 120 },
    ]},
    { dayOfWeek: 5, label: 'Đẩy vai', muscleGroups: ['SHOULDERS', 'TRICEPS', 'BICEPS'], exercises: [
      { librarySlug: 'Standing_Military_Press', sets: 5, reps: '5', restSec: 180 },
      { librarySlug: 'Dips_-_Triceps_Version', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Barbell_Curl', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Face_Pull', sets: 3, reps: '15', restSec: 60 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 8 — Full Body 45 phút (Intermediate, 3 ngày)
//
// Onboarding cho chọn 45 phút/buổi nhưng trước đây KHÔNG template nào là 45 phút
// (chỉ có 30/60/60/60/75), nên ai chọn 45 cũng bị trừ điểm ở mọi gợi ý.
// Ít bài, ít set, nghỉ ngắn — vừa đúng 45 phút kể cả khởi động.
// ========================================================
const T_FULLBODY_45_3: Template = {
  slug: 'fullbody-45min-3-gym',
  name: 'Full Body 45 min — 3 days/week',
  nameVi: 'Full Body 45 phút — 3 buổi/tuần',
  description: 'Five exercises per session, short rests. Built to finish in 45 minutes including warm-up.',
  descriptionVi:
    'Năm bài mỗi buổi, ba set, nghỉ ngắn — thiết kế để xong trong 45 phút kể cả khởi động. ' +
    'Dành cho người bận: vẫn giữ các bài compound chính, chỉ cắt bớt bài phụ. Tập T2-T4-T6.',
  level: 'INTERMEDIATE',
  goal: 'BUILD_MUSCLE',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 3,
  sessionMinutes: 45,
  popularity: 92,
  days: [
    { dayOfWeek: 1, label: 'Full Body A', muscleGroups: ['QUADS', 'CHEST', 'BACK', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 3, reps: '6-8', restSec: 120 },
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 3, reps: '6-8', restSec: 120 },
      { librarySlug: 'Bent_Over_Barbell_Row', sets: 3, reps: '6-8', restSec: 120 },
      { librarySlug: 'Dumbbell_Shoulder_Press', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Plank', sets: 3, durationSec: 45 },
    ]},
    { dayOfWeek: 2, muscleGroups: [], restDay: true },
    { dayOfWeek: 3, label: 'Full Body B', muscleGroups: ['HAMSTRINGS', 'BACK', 'CHEST', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Deadlift', sets: 3, reps: '5', restSec: 180 },
      { librarySlug: 'Incline_Dumbbell_Press', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Wide-Grip_Lat_Pulldown', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Dumbbell_Lunges', sets: 3, reps: '10/chân', restSec: 60 },
      { librarySlug: 'Hanging_Leg_Raise', sets: 3, reps: '12-15', restSec: 60 },
    ]},
    { dayOfWeek: 4, muscleGroups: [], restDay: true },
    { dayOfWeek: 5, label: 'Full Body C', muscleGroups: ['QUADS', 'CHEST', 'BACK', 'BICEPS'], exercises: [
      { librarySlug: 'Front_Barbell_Squat', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Dips_-_Triceps_Version', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Seated_Cable_Rows', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Side_Lateral_Raise', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Barbell_Curl', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

// ========================================================
// TEMPLATE 9 — Upper/Lower 45 phút (Beginner, 4 ngày)
//
// Bản 45 phút cho người mới: cùng kiểu chia Upper/Lower như template 2 nhưng
// mỗi buổi chỉ 4 bài, nghỉ ngắn hơn.
// ========================================================
const T_UPPER_LOWER_45_4: Template = {
  slug: 'upper-lower-45min-4-gym',
  name: 'Upper/Lower 45 min — 4 days/week',
  nameVi: 'Upper/Lower 45 phút — 4 buổi/tuần',
  description: 'Four exercises per session across an upper/lower split, sized to fit 45 minutes.',
  descriptionVi:
    'Bốn bài mỗi buổi, chia thân trên / thân dưới, gói gọn trong 45 phút. ' +
    'Tập được 4 buổi nhưng mỗi buổi không có nhiều thời gian thì chọn cái này. Tập T2-T3, nghỉ T4, tập T5-T6.',
  level: 'BEGINNER',
  goal: 'GENERAL_FITNESS',
  equipmentAccess: 'FULL_GYM',
  daysPerWeek: 4,
  sessionMinutes: 45,
  popularity: 89,
  days: [
    { dayOfWeek: 1, label: 'Upper A', muscleGroups: ['CHEST', 'BACK', 'SHOULDERS'], exercises: [
      { librarySlug: 'Barbell_Bench_Press_-_Medium_Grip', sets: 3, reps: '8-10', restSec: 90 },
      { librarySlug: 'Seated_Cable_Rows', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Dumbbell_Shoulder_Press', sets: 3, reps: '10-12', restSec: 60 },
      { librarySlug: 'Wide-Grip_Lat_Pulldown', sets: 3, reps: '10-12', restSec: 60 },
    ]},
    { dayOfWeek: 2, label: 'Lower A', muscleGroups: ['QUADS', 'HAMSTRINGS', 'ABS'], exercises: [
      { librarySlug: 'Barbell_Squat', sets: 3, reps: '8-10', restSec: 120 },
      { librarySlug: 'Romanian_Deadlift', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Leg_Press', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Plank', sets: 3, durationSec: 45 },
    ]},
    { dayOfWeek: 3, muscleGroups: [], restDay: true },
    { dayOfWeek: 4, label: 'Upper B', muscleGroups: ['CHEST', 'BACK', 'BICEPS', 'TRICEPS'], exercises: [
      { librarySlug: 'Incline_Dumbbell_Press', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Bent_Over_Two-Dumbbell_Row', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Barbell_Curl', sets: 3, reps: '12', restSec: 60 },
      { librarySlug: 'Triceps_Pushdown', sets: 3, reps: '12', restSec: 60 },
    ]},
    { dayOfWeek: 5, label: 'Lower B', muscleGroups: ['QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES'], exercises: [
      { librarySlug: 'Dumbbell_Lunges', sets: 3, reps: '10/chân', restSec: 90 },
      { librarySlug: 'Lying_Leg_Curls', sets: 3, reps: '12-15', restSec: 60 },
      { librarySlug: 'Barbell_Hip_Thrust', sets: 3, reps: '10-12', restSec: 90 },
      { librarySlug: 'Barbell_Seated_Calf_Raise', sets: 3, reps: '15', restSec: 45 },
    ]},
    { dayOfWeek: 6, muscleGroups: [], restDay: true },
    { dayOfWeek: 7, muscleGroups: [], restDay: true },
  ],
};

const TEMPLATES = [
  T_BEGINNER_FB_3,
  T_BEGINNER_UL_4,
  T_BEGINNER_BW_3,
  T_FATLOSS_5,
  T_PPL_6,
  T_PHUL_4,
  T_STRENGTH_4,
  T_FULLBODY_45_3,
  T_UPPER_LOWER_45_4,
];

/**
 * Kiểm tra TRƯỚC: mọi librarySlug phải có thật trong thư viện.
 *
 * Trước đây phần seed chỉ in cảnh báo rồi bỏ qua bài không tìm thấy, nên một
 * giáo án thiếu bài vẫn được tạo và không ai biết — đã từng lọt 7 slug bịa.
 * Giờ thiếu một slug là dừng hẳn, không ghi gì vào database.
 */
async function assertSlugsExist() {
  const wanted = [...new Set(TEMPLATES.flatMap(t => t.days.flatMap(d => (d.exercises ?? []).map(e => e.librarySlug))))];
  const found = await prisma.exerciseLibrary.findMany({
    where: { slug: { in: wanted } },
    select: { slug: true },
  });
  const have = new Set(found.map(f => f.slug));
  const missing = wanted.filter(s => !have.has(s));
  if (missing.length > 0) {
    console.error(`\n✗ ${missing.length} slug không có trong thư viện bài tập:`);
    for (const s of missing) console.error(`    ${s}`);
    console.error('\nChạy `npm run seed` để seed thư viện trước, hoặc sửa lại slug trong file này.');
    throw new Error(`Thiếu ${missing.length} slug`);
  }
  console.log(`✓ Đã kiểm tra ${wanted.length} slug — có đủ trong thư viện`);
}

async function main() {
  console.log('🌱 Seeding workout plan templates...');
  await assertSlugsExist();

  for (const t of TEMPLATES) {
    // Xóa template cũ nếu có, rồi tạo lại (đơn giản hơn upsert nested)
    await prisma.workoutPlanTemplate.deleteMany({ where: { slug: t.slug } });

    await prisma.workoutPlanTemplate.create({
      data: {
        slug: t.slug,
        name: t.name,
        nameVi: t.nameVi,
        description: t.description,
        descriptionVi: t.descriptionVi,
        level: t.level,
        goal: t.goal,
        equipmentAccess: t.equipmentAccess,
        daysPerWeek: t.daysPerWeek,
        sessionMinutes: t.sessionMinutes,
        popularity: t.popularity,
        days: {
          create: await Promise.all(t.days.map(async d => ({
            dayOfWeek: d.dayOfWeek,
            label: d.label,
            muscleGroups: d.muscleGroups,
            restDay: d.restDay ?? false,
            exercises: d.exercises ? {
              create: await Promise.all(d.exercises.map(async (ex, idx) => {
                const lib = await prisma.exerciseLibrary.findUnique({ where: { slug: ex.librarySlug } });
                if (!lib) {
                  console.warn(`  ⚠ Missing library slug: ${ex.librarySlug}`);
                  return null;
                }
                return {
                  libraryId: lib.id,
                  orderIdx: idx,
                  targetSets: ex.sets,
                  targetReps: ex.reps,
                  targetRestSec: ex.restSec,
                  targetDurationSec: ex.durationSec,
                  targetDistanceM: ex.distanceM,
                };
              })).then(arr => arr.filter((x): x is NonNullable<typeof x> => x !== null)),
            } : undefined,
          }))),
        },
      },
    });
    console.log(`  ✓ ${t.slug}`);
  }
  console.log(`✓ Seeded ${TEMPLATES.length} templates`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
