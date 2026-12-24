// prisma/seed.ts
// Chạy: npx prisma db seed
//
// Seed từ 2 nguồn:
// 1. free-exercise-db (strength/stretching/plyometrics/strongman) — có ảnh sẵn
// 2. Cardio custom (treadmill, bike, outdoor run...) — dùng Unsplash/placeholder hoặc YouTube thumb

import { PrismaClient, MuscleGroup, Level, Equipment, Mechanic, Force, ExerciseKind } from '@prisma/client';
const prisma = new PrismaClient();

const EXERCISE_DB_URL = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json';
const IMAGE_CDN = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises';

const MUSCLE_MAP: Record<string, MuscleGroup> = {
  'chest': 'CHEST',
  'lats': 'BACK',
  'middle back': 'BACK',
  'lower back': 'BACK',
  'traps': 'TRAPS',
  'shoulders': 'SHOULDERS',
  'biceps': 'BICEPS',
  'triceps': 'TRICEPS',
  'quadriceps': 'QUADS',
  'hamstrings': 'HAMSTRINGS',
  'glutes': 'GLUTES',
  'calves': 'CALVES',
  'abdominals': 'ABS',
  'abductors': 'GLUTES',
  'adductors': 'QUADS',
  'forearms': 'FOREARMS',
  'neck': 'TRAPS',
};

const LEVEL_MAP: Record<string, Level> = {
  'beginner': 'BEGINNER',
  'intermediate': 'INTERMEDIATE',
  'expert': 'ADVANCED',
};

const EQUIPMENT_MAP: Record<string, Equipment> = {
  'barbell': 'BARBELL',
  'dumbbell': 'DUMBBELL',
  'machine': 'MACHINE',
  'cable': 'CABLE',
  'body only': 'BODYWEIGHT',
  'kettlebells': 'KETTLEBELL',
  'bands': 'BAND',
  'exercise ball': 'OTHER',
  'medicine ball': 'OTHER',
  'foam roll': 'OTHER',
  'e-z curl bar': 'BARBELL',
  'other': 'OTHER',
};

const CATEGORY_TO_KIND: Record<string, ExerciseKind> = {
  'strength': 'STRENGTH',
  'cardio': 'CARDIO',
  'stretching': 'STRETCHING',
  'plyometrics': 'PLYOMETRIC',
  'strongman': 'STRONGMAN',
  'powerlifting': 'STRENGTH',
  'olympic weightlifting': 'STRENGTH',
};

type ExerciseDb = {
  id: string;
  name: string;
  force?: string;
  level: string;
  mechanic?: string;
  equipment?: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
};

// Default rest khuyến nghị dựa trên mechanic
function defaultRestForMechanic(mech?: string): number {
  if (mech === 'compound') return 150;
  if (mech === 'isolation') return 75;
  return 90;
}

// Cardio custom (free-exercise-db ít cardio) — có thể bổ sung sau
const CARDIO_EXERCISES = [
  {
    slug: 'treadmill-running',
    name: 'Treadmill Running',
    nameVi: 'Chạy máy chạy',
    equipment: Equipment.TREADMILL,
    defaultDurationSec: 1800,
    instructions: [
      'Khởi động 5 phút đi bộ tốc độ 5-6 km/h.',
      'Tăng tốc dần tới tốc độ mục tiêu (vd 8-10 km/h).',
      'Giữ nhịp thở đều, mắt nhìn thẳng.',
      'Giảm tốc 5 phút cuối để hạ nhiệt.',
    ],
    videoUrl: 'https://www.youtube.com/watch?v=brFHyOtTwH4',
  },
  {
    slug: 'stationary-bike',
    name: 'Stationary Bike',
    nameVi: 'Đạp xe tại chỗ',
    equipment: Equipment.STATIONARY_BIKE,
    defaultDurationSec: 1800,
    instructions: [
      'Điều chỉnh yên xe ngang hông khi đứng cạnh.',
      'Đạp đều, giữ nhịp 60-80 vòng/phút cho sức bền.',
      'Tăng resistance dần nếu muốn đốt mỡ.',
    ],
  },
  {
    slug: 'elliptical',
    name: 'Elliptical',
    nameVi: 'Máy elliptical',
    equipment: Equipment.ELLIPTICAL,
    defaultDurationSec: 1800,
    instructions: [
      'Đặt chân vào bệ, nắm 2 tay cầm.',
      'Chuyển động chân như đi bộ, tay đẩy theo.',
      'Thân giữ thẳng, không gập người tới trước.',
    ],
  },
  {
    slug: 'rowing-machine',
    name: 'Rowing Machine',
    nameVi: 'Máy chèo thuyền',
    equipment: Equipment.ROWING_MACHINE,
    defaultDurationSec: 1200,
    instructions: [
      'Ngồi, chân cố định vào bệ. Nắm thanh kéo.',
      'Đẩy chân trước, kéo tay sau — theo thứ tự: chân, thân, tay.',
      'Thả về: tay, thân, chân.',
      'Giữ nhịp đều, lưng thẳng.',
    ],
    videoUrl: 'https://www.youtube.com/watch?v=H0r_ZPXJLtg',
  },
  {
    slug: 'stair-climber',
    name: 'Stair Climber',
    nameVi: 'Máy leo cầu thang',
    equipment: Equipment.STAIR_CLIMBER,
    defaultDurationSec: 1200,
    instructions: [
      'Đứng thẳng, nắm nhẹ tay cầm (không chống toàn lực).',
      'Bước đều, không nhón gót.',
      'Siết mông và bụng mỗi bước.',
    ],
  },
  {
    slug: 'outdoor-running',
    name: 'Outdoor Running',
    nameVi: 'Chạy bộ ngoài trời',
    equipment: Equipment.OUTDOOR,
    defaultDurationSec: 1800,
    instructions: [
      'Khởi động 5 phút đi bộ nhanh.',
      'Chạy với nhịp dễ thở, có thể nói chuyện ngắn.',
      'Giữ bước nhỏ, tiếp đất bằng giữa bàn chân.',
      'Hạ nhiệt 5 phút cuối.',
    ],
  },
  {
    slug: 'outdoor-cycling',
    name: 'Outdoor Cycling',
    nameVi: 'Đạp xe ngoài trời',
    equipment: Equipment.OUTDOOR,
    defaultDurationSec: 2700,
    instructions: [
      'Khởi động đạp chậm 5 phút.',
      'Giữ tốc độ đều, điều chỉnh líp theo địa hình.',
      'Uống nước mỗi 15 phút.',
    ],
  },
  {
    slug: 'swimming',
    name: 'Swimming',
    nameVi: 'Bơi',
    equipment: Equipment.OUTDOOR,
    defaultDurationSec: 1800,
    instructions: [
      'Khởi động 5-10 phút bơi chậm.',
      'Chia set: 4-8 lần 50-100m.',
      'Nghỉ 30-60s giữa set.',
    ],
  },
  {
    slug: 'jump-rope',
    name: 'Jump Rope',
    nameVi: 'Nhảy dây',
    equipment: Equipment.JUMP_ROPE,
    defaultDurationSec: 600,
    instructions: [
      'Nhảy nhẹ 2 chân, cổ tay xoay dây (không phải cả cánh tay).',
      'Nhịp 120-180 nhảy/phút.',
      'Có thể xen kẽ 30s nhảy / 15s nghỉ.',
    ],
    videoUrl: 'https://www.youtube.com/watch?v=u3zgHI8QnqE',
  },
];

// Strength custom — bài không có trong free-exercise-db nhưng template cần
const CUSTOM_STRENGTH_EXERCISES = [
  {
    slug: 'pike-push-up',
    name: 'Pike Push-Up',
    nameVi: 'Hít đất chữ V (Pike push-up)',
    primaryMuscle: MuscleGroup.SHOULDERS,
    secondaryMuscles: [MuscleGroup.TRICEPS, MuscleGroup.CHEST],
    equipment: Equipment.BODYWEIGHT,
    mechanic: Mechanic.COMPOUND,
    force: Force.PUSH,
    instructions: [
      'Bắt đầu ở tư thế hít đất, đi chân lại gần tay để hông nhô cao thành hình chữ V ngược.',
      'Tay rộng hơn vai một chút, đầu nằm giữa hai tay.',
      'Gập khuỷu tay, hạ đỉnh đầu xuống gần sàn, khuỷu hướng ra sau chứ không bè ngang.',
      'Đẩy mạnh lên về vị trí ban đầu. Giữ hông cao suốt động tác.',
    ],
    videoUrl: undefined as string | undefined,  // TODO: thêm link YouTube hướng dẫn
  },
];

async function main() {
  console.log('🌱 Fetching free-exercise-db...');
  const res = await fetch(EXERCISE_DB_URL);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const all = (await res.json()) as ExerciseDb[];
  console.log(`✓ Fetched ${all.length} exercises`);

  // User mặc định CHỈ dành cho lúc chưa cấu hình đăng nhập (xem lib/user.ts).
  // Khi đã có Supabase Auth, tài khoản sinh ra lúc đăng nhập lần đầu — tạo thêm user này
  // chỉ làm script seed:demo không biết nên chọn tài khoản nào.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.log('• Đã cấu hình Supabase Auth → bỏ qua user mặc định');
  } else {
    await prisma.user.upsert({
      where: { id: 'default-user' },
      update: {},
      create: { id: 'default-user', name: 'Hien Mai' },
    });
    console.log('✓ Default user ready (chế độ chưa có đăng nhập)');
  }

  // Seed từ free-exercise-db.
  //
  // `createMany` chứ không phải upsert từng bài: mỗi lượt đi-về database tốn
  // ~200 ms khi server ở xa, nên 907 lượt = hơn nửa tiếng. Gộp thành MỘT câu
  // thì xong trong vài giây. Ngữ nghĩa giữ nguyên — các upsert cũ đều là
  // `update: {}`, tức là bài đã có thì bỏ qua, đúng bằng `skipDuplicates`.
  let skip = 0;
  const rows = [];
  for (const ex of all) {
    const kind = CATEGORY_TO_KIND[ex.category];
    if (!kind) { skip++; continue; }

    const primary = MUSCLE_MAP[ex.primaryMuscles[0]?.toLowerCase()] ?? 'FULL_BODY';
    const secondary = ex.secondaryMuscles
      .map(m => MUSCLE_MAP[m.toLowerCase()])
      .filter((m): m is MuscleGroup => !!m);

    rows.push({
      slug: ex.id,
      name: ex.name,
      kind,
      primaryMuscle: primary,
      secondaryMuscles: [...new Set(secondary)],
      level: LEVEL_MAP[ex.level] ?? 'BEGINNER',
      equipment: EQUIPMENT_MAP[ex.equipment ?? 'other'] ?? 'OTHER',
      mechanic: ex.mechanic === 'compound' ? Mechanic.COMPOUND
              : ex.mechanic === 'isolation' ? Mechanic.ISOLATION : null,
      force: ex.force === 'push' ? Force.PUSH
           : ex.force === 'pull' ? Force.PULL
           : ex.force === 'static' ? Force.STATIC : null,
      category: ex.category,
      instructions: ex.instructions,
      instructionsVi: [],
      images: ex.images.map(p => `${IMAGE_CDN}/${p}`),
      defaultRestSec: kind === 'STRENGTH' ? defaultRestForMechanic(ex.mechanic) : null,
    });
  }
  const added = await prisma.exerciseLibrary.createMany({ data: rows, skipDuplicates: true });
  console.log(`✓ Seeded ${added.count} exercises from free-exercise-db (đã có sẵn ${rows.length - added.count}, bỏ qua ${skip})`);

  // Thumbnail YouTube từ URL video
  const thumbOf = (url: string | null | undefined) =>
    url ? url.replace(/.*v=([^&]+).*/, 'https://img.youtube.com/vi/$1/hqdefault.jpg') : null;

  // Seed cardio custom — cũng gộp một câu, cùng lý do như trên
  const cardioRows = CARDIO_EXERCISES.map(c => {
    const videoThumb = thumbOf(c.videoUrl);
    return {
      slug: c.slug,
      name: c.name,
      nameVi: c.nameVi,
      kind: 'CARDIO' as const,
      primaryMuscle: 'CARDIO' as const,
      secondaryMuscles: [],
      level: 'BEGINNER' as const,
      equipment: c.equipment,
      category: 'cardio',
      instructions: c.instructions,
      instructionsVi: c.instructions,  // đã VI sẵn
      images: videoThumb ? [videoThumb] : [],
      videoUrl: c.videoUrl,
      videoThumbUrl: videoThumb,
      defaultDurationSec: c.defaultDurationSec,
    };
  });
  const cardioAdded = await prisma.exerciseLibrary.createMany({ data: cardioRows, skipDuplicates: true });
  console.log(`✓ Seeded ${cardioAdded.count} cardio exercises (đã có sẵn ${cardioRows.length - cardioAdded.count})`);

  // Seed strength custom
  const strengthRows = CUSTOM_STRENGTH_EXERCISES.map(s => {
    const videoThumb = thumbOf(s.videoUrl);
    return {
      slug: s.slug,
      name: s.name,
      nameVi: s.nameVi,
      kind: 'STRENGTH' as const,
      primaryMuscle: s.primaryMuscle,
      secondaryMuscles: s.secondaryMuscles,
      level: 'BEGINNER' as const,
      equipment: s.equipment,
      mechanic: s.mechanic,
      force: s.force,
      category: 'strength',
      instructions: s.instructions,
      instructionsVi: s.instructions,  // đã VI sẵn
      images: videoThumb ? [videoThumb] : [],
      videoUrl: s.videoUrl,
      videoThumbUrl: videoThumb,
      defaultRestSec: defaultRestForMechanic('compound'),
      isCustom: true,
    };
  });
  const strengthAdded = await prisma.exerciseLibrary.createMany({ data: strengthRows, skipDuplicates: true });
  console.log(`✓ Seeded ${strengthAdded.count} custom strength exercises (đã có sẵn ${strengthRows.length - strengthAdded.count})`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
