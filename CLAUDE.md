For unfamiliar or complex features, research existing open-source projects on GitHub before implementing. Compare their approaches, architecture, licenses, and trade-offs. Choose the most suitable solution for the current project instead of reinventing the wheel.

# Sabishiiiiiii

Repo cá nhân. Project chính: **`gym-tracker/`** — webapp theo dõi tập gym, mobile-first cho iPhone.
Tài liệu gốc: `tech-plan.md` (tính năng, AC, roadmap 16 bước), `design-system.md` (VizHIS tokens).
Trả lời người dùng bằng **tiếng Việt**.

## Lệnh (chạy trong `gym-tracker/`)

```bash
npm run dev            # next dev --webpack  (KHÔNG dùng Turbopack — xem Môi trường)
npm run build          # next build --webpack
npx tsc --noEmit       # typecheck
npx eslint app components lib prisma
npm run db:migrate     # prisma migrate dev
npm run db:seed        # exercise library (free-exercise-db) + 5 plan templates
npm run db:studio
npm run seed:demo -- --from 2026-12-01 --to 2026-12-15 [--with-body --start-weight 67]
npm run seed:demo -- --clear                                   # xóa buổi tập demo (notes = "demo-data")
npm run seed:demo -- --clear-body --from YYYY-MM-DD --to YYYY-MM-DD   # xóa MỌI chỉ số cơ thể trong khoảng — kể cả dữ liệu thật
```

## Môi trường (máy Windows này — đọc trước khi cài/chạy gì)

- **Postgres 19 native** (service `postgresql-x64-19`) ở **port 8080**, không phải 5432. Không có WSL → không dùng Docker.
  `DATABASE_URL` trong `gym-tracker/.env` (gitignored; mẫu ở `.env.example`).
- **Smart App Control chặn native SWC** của Next.js → dùng `@next/swc-wasm-nodejs` + `--webpack`.
  Tailwind v4 chạy qua `postcss.config.mjs` (webpack). Không tắt Smart App Control.
- **Prisma ghim v6** (`prisma@6`, `@prisma/client@6`). `npm latest` của Prisma đang là 8.x RC — không nâng cấp.
- npm chặn install scripts mặc định → package mới có postinstall cần `npm install-scripts approve <pkg>`.
- `prisma generate` lỗi **EPERM** khi dev server đang chạy (Windows khóa query engine DLL) → dừng dev server trước.
- Seed trên Windows: lệnh `prisma.seed` chạy không qua shell → `&&` không hoạt động; dùng npm script (`npm run seed`).
- Bash tool làm hỏng `\` trong regex của script inline → dùng `String.fromCharCode(92)` hoặc viết file.

## Next.js 16 (đọc `gym-tracker/AGENTS.md` + `node_modules/next/dist/docs/` trước khi viết code Next)

- **Cache Components bật**: không dùng `export const dynamic`. Đọc `params`/`searchParams`/DB trong component con bọc `<Suspense>`;
  query DB không phụ thuộc request thì gọi `await connection()` trước.
- Client component dùng `usePathname`/`useSearchParams` phải nằm trong `<Suspense>`.
- `params`, `searchParams` là Promise.
- Server Actions: `app/actions/*.ts`. Luôn kiểm tra quyền sở hữu (`CURRENT_USER_ID`) và validate input (thông báo lỗi tiếng Việt).
  Form dùng `useActionState`; cập nhật state sau khi lưu trong wrapper của action, **không** `setState` trong `useEffect` (lint chặn).

## Dữ liệu

- Chưa có auth: mọi thứ gắn `CURRENT_USER_ID = "default-user"` (`lib/user.ts`).
- Cột `@db.Date`: dựng ngày bằng `Date.UTC(y, m, d)` từ ngày local (`todayDateOnly`, `mondayOfThisWeek` trong `lib/plan.ts`) —
  `new Date()` lúc 0h giờ VN sẽ bị lưu thành ngày hôm trước.
- `dayOfWeek`: 1 = Thứ 2 … 7 = Chủ nhật (JS `getDay()` 0 = CN).
- `DailyCalorie.caloriesOut` = calo **buổi tập** từ đồng hồ (tuỳ chọn). Calo đốt cả ngày do app ước tính (`lib/energy.ts`).
- Thống kê/tiến độ: `lib/session-stats.ts`, `lib/progress.ts` (1RM Epley, set ≤ 12 reps). Trang Lịch sử **không** hiển thị tổng khối lượng tạ.

## UI

- Token VizHIS trong `app/globals.css` (`@theme`, Tailwind v4 — không có `tailwind.config.ts`). Không hardcode hex.
- Mobile-first: tap target ≥ 44px (`min-h-11`), ô nhập chữ 16px (iOS không zoom), label luôn phía trên ô nhập, tối đa `rounded-lg` (bottom sheet được `rounded-t-xl`).
- Không dùng hàng chip phải kéo ngang để lọc — dùng lưới chip, bottom sheet hoặc `<select>`.
- Biểu đồ: SVG tự vẽ (`components/charts/`), theo skill `dataviz` (1 chuỗi = 1 màu primary, tooltip + phím ←→, có bảng dữ liệu).

## Kiểm tra trước khi báo xong

- `tsc` + `eslint` sạch.
- Không có test framework: kiểm tra bằng HTTP tới dev server (GET trang, gọi Server Action qua header `Next-Action`,
  id lấy từ `.next/dev/server/server-reference-manifest.json`; FormData theo `encodeReply`: field tiền tố `_1_`, `0 = [null,"$K1"]`).
- **Không làm hỏng dữ liệu thật của người dùng**: chỉ đọc, hoặc tạo dữ liệu test riêng rồi xóa đúng những gì đã tạo và xác nhận trạng thái trước = sau.
- Chưa có cách chụp màn hình → nói rõ phần nào chỉ kiểm tra qua HTML và cần người dùng xem trên điện thoại.
