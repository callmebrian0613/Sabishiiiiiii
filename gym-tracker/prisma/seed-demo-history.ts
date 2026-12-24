// prisma/seed-demo-history.ts
// Tạo lịch sử tập giả (để xem Lịch sử / thống kê có dữ liệu) dựa trên plan đang active.
//
//   npm run seed:demo                         → 1/12 đến hôm qua (mặc định)
//   npm run seed:demo -- --from 2026-12-01 --to 2026-12-15
//   npm run seed:demo -- --clear              → xóa toàn bộ buổi tập demo
//   npm run seed:demo -- --with-body          → thêm cân nặng / số đo / calo / giấc ngủ giả cho cùng khoảng ngày
//   npm run seed:demo -- --with-body --start-weight 66.4   → cân nặng demo bắt đầu từ mức này (mặc định 72.4)
//   npm run seed:demo -- --clear-body --from 2026-12-01 --to 2026-12-15
//                                             → xóa MỌI chỉ số cơ thể + calo + giấc ngủ trong khoảng đó (kể cả dữ liệu thật!)
//
// Mọi buổi tạo ra có isDemo = true → xóa được mà không đụng dữ liệu thật.
// (Cột `notes` là ghi chú của người dùng — không dùng để đánh dấu demo.)
// Chạy lại sẽ xóa demo cũ trước rồi tạo mới. Không tạo buổi vào ngày đã có buổi tập thật.
// Chỉ số cơ thể không có cột ghi chú để đánh dấu demo → --with-body chỉ ghi vào ngày CHƯA có dữ liệu,
// còn --clear-body xóa theo khoảng ngày (bắt buộc truyền --from/--to).

import { PrismaClient } from "@prisma/client";
import { dayEnergy } from "../lib/energy";

const prisma = new PrismaClient();
/**
 * Tài khoản nhận dữ liệu demo. Trước khi có đăng nhập thì luôn là `default-user`;
 * giờ mỗi người một tài khoản nên phải chọn đúng, nếu không demo sẽ rơi vào tài khoản khác.
 *   --email a@b.c  → đúng tài khoản đó
 *   không truyền   → nếu DB chỉ có 1 tài khoản thì dùng luôn, nhiều hơn thì bắt chỉ rõ
 */
let USER = "";

async function resolveUser() {
  const email = arg("email");
  if (email) {
    const u = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
    if (!u) throw new Error(`Không có tài khoản nào với email ${email}`);
    return u;
  }
  const all = await prisma.user.findMany({ select: { id: true, name: true, email: true } });
  if (all.length === 0) throw new Error("Chưa có tài khoản nào — đăng nhập vào app một lần trước đã");
  if (all.length > 1) {
    const list = all.map((u) => `  --email ${u.email ?? "(chưa có email)"}  → ${u.name}`).join("\n");
    throw new Error(`Có ${all.length} tài khoản, phải chỉ rõ dùng cái nào:
${list}`);
  }
  return all[0];
}

// Mức tạ khởi điểm (kg) theo bài — level trung bình/nâng cao. null = tự trọng (pull-up…)
const BASE_KG: Record<string, number | null> = {
  "Barbell_Bench_Press_-_Medium_Grip": 75,
  Standing_Military_Press: 47.5,
  Incline_Dumbbell_Press: 26, // mỗi tay
  Triceps_Pushdown: 32.5,
  Barbell_Deadlift: 125,
  Pullups: null,
  Bent_Over_Barbell_Row: 67.5,
  Dumbbell_Bicep_Curl: 14,
  Barbell_Squat: 95,
  Romanian_Deadlift: 90,
  Barbell_Walking_Lunge: 40,
  Standing_Calf_Raises: 80,
  Side_Lateral_Raise: 10,
  Dumbbell_Flyes: 14,
  "EZ-Bar_Skullcrusher": 30,
  "Wide-Grip_Lat_Pulldown": 62.5,
  Seated_Cable_Rows: 62.5,
  Hammer_Curls: 16,
  Leg_Press: 170,
  Lying_Leg_Curls: 42.5,
  Barbell_Hip_Thrust: 105,
};

// PRNG có seed → chạy lại ra cùng dữ liệu
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

/** "6-8" → [6,8]; "max" → [6,12]; "12/leg" → [12,12]; "5" → [5,5] */
function repRange(r: string | null): [number, number] {
  if (!r) return [8, 12];
  if (r === "max") return [6, 12];
  const n = r.match(/\d+/g)?.map(Number) ?? [10];
  return [n[0], n[1] ?? n[0]];
}

/** Làm tròn theo bước tạ thực tế: thanh đòn/máy 2.5kg, tạ đơn 1kg, nhẹ 0.5kg */
function roundKg(kg: number, base: number) {
  const step = base >= 40 ? 2.5 : base >= 12 ? 1 : 0.5;
  return Math.round(kg / step) * step;
}

async function clear() {
  const r = await prisma.workoutSession.deleteMany({ where: { userId: USER, isDemo: true } });
  return r.count;
}

const utc = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/**
 * Cân nặng / số đo / calo giả theo mục tiêu tăng cơ: cân tăng ~0.2kg/tuần (dao động ngày ±0.3),
 * cân ~75% số ngày, đo vòng mỗi Thứ 2, ghi calo đã ăn ~85% số ngày.
 */
async function seedBody(from: string, to: string, trainingDow: Set<number>, startKg: number) {
  const rand = rng(424242);
  // Số đo co theo cỡ người (mốc gốc là nam ~72kg); lượng ăn theo công thức ước tính của app nếu hồ sơ đủ
  const f = Math.sqrt(startKg / 72.4);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: USER } });
  const start = utc(from);
  const end = utc(to);
  let w = 0;
  let c = 0;
  let sl = 0;
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const i = Math.round((d.getTime() - start.getTime()) / 86400000);
    const dow = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
    const key = { userId_date: { userId: USER, date: new Date(d) } };

    const weigh = rand() < 0.75 || i === 0;
    const measure = dow === 1 || i === 0;
    if ((weigh || measure) && !(await prisma.bodyMetric.findUnique({ where: key }))) {
      const r1 = (v: number) => Math.round(v * 10) / 10;
      await prisma.bodyMetric.create({
        data: {
          userId: USER,
          date: new Date(d),
          weightKg: weigh ? r1(startKg + 0.03 * i + (rand() - 0.5) * 0.6) : null,
          ...(measure && {
            chestCm: r1(99.5 * f + 0.04 * i + (rand() - 0.5) * 0.3),
            waistCm: r1(81 * f + (rand() - 0.5) * 0.4),
            armCm: r1(35.2 * f + 0.025 * i + (rand() - 0.5) * 0.2),
            thighCm: r1(56.5 * f + 0.02 * i + (rand() - 0.5) * 0.2),
            calfCm: r1(37.2 * f + (rand() - 0.5) * 0.2),
          }),
        },
      });
      w++;
    }

    if (rand() < 0.85 && !(await prisma.dailyCalorie.findUnique({ where: key }))) {
      // Chỉ ghi "đã ăn" — calo đốt do app tự ước tính (caloriesOut chỉ dành cho số từ đồng hồ thông minh)
      const train = trainingDow.has(dow);
      const est = dayEnergy(user, startKg + 0.03 * i, null, []); // phần cơ thể (chưa tính buổi tập)
      const base = est?.base ?? 2050 * f * f;
      const eaten = base + (train ? 300 : 0) + 150 + rand() * 200; // ≈ mức đốt ước tính + ~250 (tăng cơ)
      await prisma.dailyCalorie.create({
        data: { userId: USER, date: new Date(d), caloriesIn: Math.round(eaten / 10) * 10 },
      });
      c++;
    }

    // Giấc ngủ (AC-20). `date` là ngày THỨC DẬY, khớp với cách saveBodyEntry ghi.
    // Phân bố quanh ~7 giờ, cuối tuần ngủ nhiều hơn, thỉnh thoảng có đêm ngắn —
    // cần có cả đêm ngắn lẫn đêm đủ thì Gym DNA mới so sánh được hai nhóm.
    if (rand() < 0.8 && !(await prisma.sleepLog.findUnique({ where: key }))) {
      const weekend = dow === 6 || dow === 7;
      const base = weekend ? 480 : 420; // 8h cuối tuần, 7h ngày thường
      const short = rand() < 0.18; // ~1/5 số đêm ngủ ít
      const minutes = Math.round(short ? 270 + rand() * 80 : base + (rand() - 0.5) * 80);
      const wakeMin = 6 * 60 + Math.round(rand() * 60); // dậy 6:00-7:00
      const bedMin = (wakeMin - minutes + 24 * 60) % (24 * 60);
      const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      await prisma.sleepLog.create({
        data: {
          userId: USER,
          date: new Date(d),
          bedTime: hhmm(bedMin),
          wakeTime: hhmm(wakeMin),
          minutes,
          quality: minutes < 360 ? 2 + Math.round(rand()) : 3 + Math.round(rand() * 2),
        },
      });
      sl++;
    }
  }
  console.log(`✓ Chỉ số cơ thể: ${w} ngày cân/đo, ${c} ngày calo, ${sl} đêm ngủ (${from} → ${to})`);
}

async function main() {
  const target = await resolveUser();
  USER = target.id;
  console.log(`👤 Tài khoản: ${target.name} <${target.email ?? "chưa có email"}>`);

  if (process.argv.includes("--clear")) {
    console.log(`🧹 Đã xóa ${await clear()} buổi demo`);
    return;
  }
  if (process.argv.includes("--clear-body")) {
    const from = arg("from");
    const to = arg("to");
    if (!from || !to) throw new Error("--clear-body cần --from YYYY-MM-DD --to YYYY-MM-DD (xóa cả dữ liệu thật trong khoảng!)");
    const range = { userId: USER, date: { gte: utc(from), lte: utc(to) } };
    const [b, k, s] = await prisma.$transaction([
      prisma.bodyMetric.deleteMany({ where: range }),
      prisma.dailyCalorie.deleteMany({ where: range }),
      prisma.sleepLog.deleteMany({ where: range }),
    ]);
    console.log(`🧹 Đã xóa ${b.count} ngày chỉ số cơ thể, ${k.count} ngày calo, ${s.count} đêm ngủ (${from} → ${to})`);
    return;
  }

  const today = new Date();
  const from = arg("from") ?? `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const to = arg("to") ?? `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

  const plan = await prisma.workoutPlan.findFirst({
    where: { userId: USER, active: true },
    orderBy: { createdAt: "desc" },
    include: {
      planDays: {
        include: { exercises: { orderBy: { orderIdx: "asc" }, include: { library: true } } },
      },
    },
  });
  if (!plan) throw new Error("Chưa có plan active — chọn plan trước (onboarding / templates)");

  const removed = await clear();
  if (removed) console.log(`🧹 Xóa ${removed} buổi demo cũ`);

  const treadmill = await prisma.exerciseLibrary.findUnique({ where: { slug: "treadmill-running" } });
  const user = await prisma.user.findUnique({ where: { id: USER } });
  const rand = rng(20261201);
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const start = new Date(fy, fm - 1, fd);
  const end = new Date(ty, tm - 1, td);

  let made = 0;
  let skipped = 0;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay() === 0 ? 7 : d.getDay();
    const day = plan.planDays.find((p) => p.dayOfWeek === dow);
    if (!day || day.restDay || day.exercises.length === 0) continue;

    const dateOnly = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const real = await prisma.workoutSession.count({ where: { userId: USER, date: dateOnly } });
    if (real > 0) continue; // ngày đã có buổi thật → không chèn demo

    if (rand() < 0.15) {
      skipped++; // ~15% buổi bị bỏ, cho giống thật
      continue;
    }

    const week = Math.floor((d.getTime() - start.getTime()) / (7 * 86400000)); // tuần thứ mấy → tăng tạ
    const startedAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 17 + Math.floor(rand() * 3), Math.floor(rand() * 60));
    let t = startedAt.getTime() + (5 + rand() * 5) * 60000; // khởi động 5-10 phút

    const sets: {
      libraryId: string;
      setNumber: number;
      weightKg: number | null;
      reps: number | null;
      rpe: number | null;
      durationSec: number | null;
      distanceM: number | null;
      avgHeartRate: number | null;
      maxHeartRate: number | null;
      caloriesBurned: number | null;
      incline: number | null;
      avgPaceSecPerKm: number | null;
      restSec: number | null;
      completedAt: Date;
    }[] = [];

    for (const pe of day.exercises) {
      const lib = pe.library;
      const nSets = pe.targetSets ?? 3;
      const [lo, hi] = repRange(pe.targetReps);
      const base = BASE_KG[lib.slug] === undefined ? 20 : BASE_KG[lib.slug];
      const kg = base == null ? null : roundKg(base * (1 + 0.025 * week) + (rand() < 0.2 ? -2.5 : 0), base);
      const restTarget = pe.targetRestSec ?? lib.defaultRestSec ?? user?.defaultRestSec ?? 90;

      for (let n = 1; n <= nSets; n++) {
        // Reps: set đầu gần trần, set cuối hụt 1-2 rep
        const fatigue = Math.floor(((n - 1) / Math.max(1, nSets - 1)) * 2 + rand());
        const reps = Math.max(lo - 1, Math.min(hi, hi - fatigue - Math.floor(rand() * 2)));
        const isLastSetOfSession = pe === day.exercises.at(-1) && n === nSets;
        const rest = isLastSetOfSession ? null : Math.max(30, Math.round(restTarget + (rand() * 45 - 15)));
        t += (30 + rand() * 30) * 1000; // thời gian thực hiện set
        sets.push({
          libraryId: lib.id,
          setNumber: n,
          weightKg: kg,
          reps,
          rpe: Math.min(10, 7 + Math.floor(((n - 1) / Math.max(1, nSets - 1)) * 2 + rand() * 1.2)),
          durationSec: null,
          distanceM: null,
          avgHeartRate: null,
          maxHeartRate: null,
          caloriesBurned: null,
          incline: null,
          avgPaceSecPerKm: null,
          restSec: rest,
          completedAt: new Date(t),
        });
        t += (rest ?? 0) * 1000;
      }
      t += (60 + rand() * 90) * 1000; // chuyển bài
    }

    // Thỉnh thoảng chạy treadmill cuối buổi chân
    const legDay = day.exercises.some((e) => ["QUADS", "HAMSTRINGS", "GLUTES"].includes(e.library.primaryMuscle));
    if (treadmill && legDay && rand() < 0.6) {
      const durationSec = (15 + Math.floor(rand() * 6)) * 60;
      const pace = 330 + Math.floor(rand() * 60); // 5:30-6:30/km
      t += durationSec * 1000;
      sets.push({
        libraryId: treadmill.id,
        setNumber: 1,
        weightKg: null,
        reps: null,
        rpe: null,
        durationSec,
        distanceM: Math.round((durationSec / pace) * 1000),
        avgHeartRate: 138 + Math.floor(rand() * 15),
        maxHeartRate: 160 + Math.floor(rand() * 15),
        caloriesBurned: Math.round(durationSec / 60) * 11,
        incline: 1,
        avgPaceSecPerKm: pace,
        restSec: null,
        completedAt: new Date(t),
      });
    }

    await prisma.workoutSession.create({
      data: {
        userId: USER,
        planDayId: day.id,
        date: dateOnly,
        startedAt,
        endedAt: new Date(t + (2 + rand() * 4) * 60000),
        isDemo: true,
        sets: { create: sets },
      },
    });
    made++;
    console.log(`  ✓ ${dateOnly.toISOString().slice(0, 10)} ${day.label ?? ""} — ${sets.length} set`);
  }
  console.log(`✓ Tạo ${made} buổi demo (${from} → ${to}), bỏ ${skipped} buổi cho giống thật`);

  if (process.argv.includes("--with-body")) {
    const startKg = Number(arg("start-weight") ?? 72.4);
    if (!Number.isFinite(startKg) || startKg < 30 || startKg > 250) throw new Error("--start-weight phải là số kg hợp lệ");
    await seedBody(from, to, new Set(plan.planDays.filter((p) => !p.restDay).map((p) => p.dayOfWeek)), startKg);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
