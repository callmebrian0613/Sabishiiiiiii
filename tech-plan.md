# Gym Tracking Webapp — Technical Plan

## Mục tiêu
Webapp theo dõi tập gym cá nhân, responsive cho iPhone 13 / 15. **Giai đoạn 1: chạy local với Postgres.** Giai đoạn 2: deploy Vercel + cloud Postgres.

**Design:** kế thừa VizHIS design system — font Poppins, primary blue `#2771e7`, gray text palette. Chi tiết: xem `design-system.md` trong project docs.

## Tính năng chính
1. **Onboarding gợi ý plan** cho người mới chưa biết tập gì
2. Chỉnh workout plan theo tuần (tự tạo hoặc clone từ template)
3. Mỗi ngày trong plan: chọn nhóm cơ + exercises từ thư viện
4. Mỗi session log: **strength** (kg × reps × sets + rest) hoặc **cardio** (duration + distance + heart rate)
5. Body metrics theo ngày: cân nặng, calo in/out, số đo vòng
6. Progress tracking: so sánh tuần/tháng/vs thời điểm bắt đầu
7. Home screen hiển thị lịch tập hôm nay
8. Mỗi bài có hướng dẫn + ảnh minh họa + video YouTube (optional)
9. Thư viện bài tập filter theo nhóm cơ + level + equipment + kind
10. Body picker — tap nhóm cơ → dropdown bài liên quan

## Nguồn data

| Nguồn | Loại | Số lượng | Ảnh |
|---|---|---|---|
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (jsdelivr) | Strength, stretching, plyometrics, strongman | ~870 | 2 ảnh/bài |
| `seed.ts` custom | Cardio (treadmill, bike, elliptical, rowing, stair, run, cycle, swim, jump rope) | 9 | YouTube thumb |
| `seed-templates.ts` | **Plan templates** để suggest cho user mới | 5 | — |

## ExerciseKind — quyết định UI logger

| Kind | UI logger | Rest timer |
|---|---|---|
| STRENGTH | kg, reps, RPE | ✅ giữa set |
| CARDIO | duration, distance, HR, incline/resistance, calories | ❌ |
| STRETCHING | duration | ❌ |
| PLYOMETRIC | reps hoặc duration | ✅ nếu nhiều set |
| STRONGMAN | weight + duration | ✅ |

## Rest time — 3 tầng ưu tiên (STRENGTH)

1. `PlanExercise.targetRestSec`
2. `ExerciseLibrary.defaultRestSec` (Compound 150s, Isolation 75s)
3. `User.defaultRestSec` (90s)

## Template plans có sẵn

| Template | Level | Goal | Equipment | Days | Min/session |
|---|---|---|---|---|---|
| Beginner Full Body 3 ngày (gym) | Beginner | General fitness | Full gym | 3 | 60 |
| Beginner Upper/Lower 4 ngày (gym) | Beginner | Build muscle | Full gym | 4 | 60 |
| Beginner Bodyweight 3 ngày (nhà) | Beginner | General fitness | Bodyweight | 3 | 30 |
| Fat Loss 5 ngày (strength+cardio) | Intermediate | Lose fat | Full gym | 5 | 60 |
| PPL 6 ngày (gym) | Intermediate | Build muscle | Full gym | 6 | 75 |

## Acceptance Criteria

### AC-0: Onboarding + suggest plan (user mới)
- Mới (`User.onboardingDone = false`) → wizard 4 bước: Level / Goal / Equipment / Schedule
- Query template matching → hiện 2-3 options → clone sang `WorkoutPlan` active
- Không match → CTA "Tự tạo plan"

### AC-0b: Browse templates (`/templates`)
- List tất cả templates, filter theo level/goal/days
- "Dùng plan này" → clone + deactivate plan cũ

### AC-1: Home screen — lịch tập hôm nay
- Card "Hôm nay — [Thứ, ngày]" + list exercises
- Rest day → "Nghỉ ngơi 💤"
- Chưa plan → CTA onboarding/templates

### AC-2: Exercise detail
- `/exercise/[slug]` — carousel ảnh + instructions + badges + video

### AC-3: Library có filter
- `/library` — grid cards + filter nhóm cơ/level/equipment/mechanic/kind

### AC-4: Body picker
- SVG body → tap nhóm cơ → dropdown bài tập
- Button "Cardio" riêng

### AC-5: Seed data
- `seed.ts` + `seed-templates.ts` chạy liên tiếp

### AC-6: Session logger STRENGTH + rest timer
- Modal timer đếm ngược, +15s/-15s/Skip, beep + rung + notification + Wake Lock

### AC-7: Session logger CARDIO
- Form duration/distance/HR, auto tính pace

### AC-8: History + stats
- Replay session, tổng thời gian, avg rest, cardio stats

### AC-9: Design system — Match VizHIS
- Font **Poppins** (Google Fonts) cho toàn app
- Primary color `#2771e7` (var `--primary-500`)
- Tất cả component dùng CSS variables / Tailwind token — không hardcode hex
- Form field: label luôn trên field (không floating MUI style)
- Card: `rounded-lg border-gray-100 bg-white`
- Chi tiết full palette + Tailwind config + globals.css → xem `design-system.md`

**Khác biệt mobile-first so với VizHIS web:**
- Bottom nav 4 tab (Home / Library / History / Me) thay sidebar
- Table → stacked cards
- Modal full-screen trên mobile
- Tap target ≥ 44px

## Stack

| Layer | Giai đoạn 1 | Giai đoạn 2 |
|---|---|---|
| Frontend | Next.js 15 App Router + TS | giữ nguyên |
| Styling | TailwindCSS + shadcn/ui + **VizHIS tokens** | giữ nguyên |
| Font | Poppins (next/font) | giữ nguyên |
| DB | PostgreSQL 16 (Docker) | Supabase / Vercel Postgres |
| ORM | Prisma | giữ nguyên |
| Image CDN | jsdelivr | giữ nguyên |
| Body picker | `react-body-highlighter` | giữ nguyên |
| Timer sound | Web Audio + `/public/beep.mp3` | giữ nguyên |
| Auth | Hardcode `default-user` | NextAuth / Supabase Auth |
| Deploy | — | Vercel |

## Setup

### Postgres local
```bash
docker run --name gym-db \
  -e POSTGRES_PASSWORD=gym123 \
  -e POSTGRES_DB=gym_tracker \
  -p 5432:5432 \
  -d postgres:16
```

### Bootstrap
```bash
npx create-next-app@latest gym-tracker --typescript --tailwind --app
cd gym-tracker
npm install prisma @prisma/client
npm install -D tsx
npx prisma init
```

`.env.local`:
```
DATABASE_URL="postgresql://postgres:gym123@localhost:5432/gym_tracker?schema=public"
```

`package.json`:
```json
"prisma": { "seed": "tsx prisma/seed.ts && tsx prisma/seed-templates.ts" }
```

Copy `schema.prisma` + `seed.ts` + `seed-templates.ts` vào `prisma/`, rồi:
```bash
npx prisma migrate dev --name init
npx prisma db seed
npx prisma studio
```

**Apply design system:** copy đoạn CSS variables + tailwind.config từ `design-system.md` vào `app/globals.css` và `tailwind.config.ts`.

## Roadmap build

1. **Setup DB + seed exercise library + templates** — 1 buổi
2. **Apply design system (Poppins + VizHIS tokens)** — 0.5 buổi
3. **Exercise library UI (AC-3)** — 1.5 buổi
4. **Body picker (AC-4)** — 1 buổi
5. **Onboarding wizard + suggest plan (AC-0)** — 1.5 buổi
6. **Templates browse (AC-0b)** — 0.5 buổi
7. **Workout plan CRUD** — 1.5 buổi
8. **Home screen (AC-1)** — 0.5 buổi
9. **Strength logger + rest timer (AC-6)** — 2.5 buổi
10. **Cardio logger (AC-7)** — 1.5 buổi
11. **History + stats (AC-8)** — 1 buổi
12. **Body metrics + calories** — 1 buổi
13. **Progress dashboard** — 2 buổi
14. **Polish mobile iPhone** — 1 buổi
15. **Deploy Vercel + cloud Postgres** — 0.5 buổi
16. (Optional) Dịch VI instructions — 1 buổi

## Helper: clone template → plan

```ts
// server-actions/plan.ts
export async function clonePlanFromTemplate(templateSlug: string, userId: string) {
  const template = await prisma.workoutPlanTemplate.findUnique({
    where: { slug: templateSlug },
    include: { days: { include: { exercises: true } } },
  });
  if (!template) throw new Error('Template not found');

  await prisma.workoutPlan.updateMany({
    where: { userId, active: true },
    data: { active: false },
  });

  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  return prisma.workoutPlan.create({
    data: {
      userId,
      name: template.nameVi ?? template.name,
      weekStart: monday,
      active: true,
      fromTemplateId: template.slug,
      planDays: {
        create: template.days.map(d => ({
          dayOfWeek: d.dayOfWeek,
          muscleGroups: d.muscleGroups,
          restDay: d.restDay,
          label: d.label,
          exercises: {
            create: d.exercises.map(ex => ({
              libraryId: ex.libraryId,
              orderIdx: ex.orderIdx,
              targetSets: ex.targetSets,
              targetReps: ex.targetReps,
              targetRestSec: ex.targetRestSec,
              targetDurationSec: ex.targetDurationSec,
              targetDistanceM: ex.targetDistanceM,
              notes: ex.notes,
            })),
          },
        })),
      },
    },
  });
}
```

## Helper: pace calculation
```ts
export function paceSecPerKm(durationSec: number, distanceM: number): number {
  if (!distanceM) return 0;
  return Math.round(durationSec / (distanceM / 1000));
}
export function formatPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = secPerKm % 60;
  return `${m}:${String(s).padStart(2, '0')}/km`;
}
```

## Lưu ý responsive iPhone
- Viewport iPhone 13 (390x844) / 15 (393x852)
- Tailwind mobile-first, `inputMode="decimal"`, tap target ≥ 44px
- Rest timer: Wake Lock API giữ màn hình sáng
- `next.config.js`:
  ```ts
  images: { remotePatterns: [
    { protocol: 'https', hostname: 'cdn.jsdelivr.net' },
    { protocol: 'https', hostname: 'img.youtube.com' },
  ] }
  ```
