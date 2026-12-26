# System Architecture — Gym Tracker

## Mô hình triển khai

```mermaid
flowchart LR
    subgraph User["iPhone 13/15"]
      Browser[Safari / Chrome]
    end

    subgraph Vercel["Vercel sin1 (Singapore)"]
      Next[Next.js 16 App Router<br/>Cache Components + proxy.ts]
      SA[Server Actions]
    end

    subgraph Supabase["Supabase Tokyo"]
      Auth[Supabase Auth<br/>email + password]
      DB[(PostgreSQL 15<br/>session pooler :5432)]
    end

    subgraph AI["AI Provider (tuỳ chọn)"]
      Vision[OpenAI / Anthropic / Gemini<br/>vision + text]
    end

    subgraph CDN["jsdelivr CDN"]
      Imgs[907 ảnh exercise<br/>free-exercise-db]
    end

    Browser <-->|HTTPS| Next
    Next -->|getClaims| Auth
    SA -->|Prisma 6 + session pooler| DB
    SA -->|AC-16 estimatePhoto<br/>1024px JPEG| Vision
    Browser -->|img src| Imgs
```

## Stack

| Layer | Công nghệ | Version | Lý do |
|---|---|---|---|
| **Framework** | Next.js | 16 App Router | Cache Components, Server Actions, proxy.ts auth gate |
| **Language** | TypeScript | 5.x | Type safety end-to-end với Prisma |
| **Styling** | Tailwind CSS | v4 (`@theme` trong `globals.css`) | Không có `tailwind.config.ts` |
| **Font** | Be Vietnam Pro | — | Có subset `vietnamese` (ADR-006) |
| **ORM** | Prisma | **ghim v6** | Bản `latest` là 8.x RC — xem ADR-008 |
| **Database (prod)** | Supabase PostgreSQL | 15 (Tokyo) | Gần VN hơn Ireland — xem ADR-002 |
| **Database (dev)** | PostgreSQL 19 native | port 8080 | Máy dev không có WSL — xem ADR-008 |
| **Auth** | Supabase Auth | — | email + password only — xem ADR-001 |
| **Build** | webpack + `@next/swc-wasm-nodejs` | — | Smart App Control chặn SWC native — xem ADR-008 |
| **Deploy** | Vercel | sin1 region | Gần Supabase Tokyo hơn các region khác của Vercel |
| **AI (AC-16)** | OpenAI / Anthropic / Gemini | — | Đổi qua `AI_PROVIDER` + `OPENAI_BASE_URL` |
| **Image CDN** | jsdelivr | — | Phục vụ 907 ảnh exercise từ free-exercise-db GitHub |
| **Body picker** | react-body-highlighter | — | Component sơ đồ cơ thể |
| **Timer sound** | Web Audio API | — | Tự sinh beep, không cần file mp3 |
| **Biểu đồ** | SVG tự vẽ | — | `components/charts/` — theo skill `dataviz` |

## Kiến trúc code

```
gym-tracker/
├── app/
│   ├── actions/          ← Server Actions (1 file / nhóm thao tác)
│   ├── (auth)/           ← login, callback — route group không có nav
│   ├── (app)/            ← mọi route sau đăng nhập, có bottom nav
│   │   ├── page.tsx                 ← SCR-04 Home
│   │   ├── library/
│   │   ├── plan/
│   │   ├── session/[id]/
│   │   ├── history/
│   │   ├── progress/
│   │   ├── nutrition/
│   │   └── me/
│   ├── globals.css       ← @theme Tailwind v4 + VizHIS tokens
│   ├── layout.tsx        ← root + font Be Vietnam Pro
│   └── proxy.ts          ← auth gate Next 16 (KHÔNG phải middleware.ts)
├── components/
│   ├── charts/           ← SVG tự vẽ, tooltip + ARIA table
│   ├── nutrition/
│   ├── session/
│   └── ui/               ← shadcn-style primitive
├── lib/
│   ├── user.ts           ← getCurrentUserId()
│   ├── form.ts           ← validate helpers, parse dấu phẩy
│   ├── plan.ts           ← todayDateOnly, mondayOfThisWeek
│   ├── plan-match.ts     ← thuật toán gợi ý plan (BR-02)
│   ├── session-stats.ts  ← volume, số set, số buổi
│   ├── progress.ts       ← 1RM Epley, PR
│   ├── energy.ts         ← BMR Mifflin + hệ số
│   ├── supabase/         ← client (browser + server)
│   └── ai/
│       ├── schema.ts     ← prompt + JSON schema dùng chung
│       ├── food-vision.ts ← điều phối
│       └── providers/
│           ├── openai.ts
│           └── anthropic.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── scripts/
    ├── seed.ts
    ├── seed-templates.ts
    ├── seed-foods.ts        ← 81 món Việt (ƯỚC TÍNH)
    ├── seed-demo-history.ts ← demo, chỉ local
    └── ai-models.mjs        ← liệt kê model của provider
```

## Ràng buộc kỹ thuật đã xác minh

Mỗi ràng buộc dưới đây đã khiến dự án **phải sửa hướng đi** chứ không phải lý thuyết:

| # | Ràng buộc | Hệ quả | ADR |
|---|---|---|---|
| C-01 | **Smart App Control chặn SWC native** của Next.js | Build qua webpack + `@next/swc-wasm-nodejs` | ADR-008 |
| C-02 | **Server Action body ≤ 1 MB** | Ảnh gửi AI phải resize client 1024px JPEG | ADR-004 |
| C-03 | **Prisma 8.x RC chưa ổn định** | Ghim v6 | ADR-008 |
| C-04 | **Supabase mailer chỉ 2 email/giờ** | Bỏ magic link + quên mật khẩu tự phục vụ | ADR-001 |
| C-05 | **HealthKit chỉ app native iOS** | Bỏ feature đồng bộ Apple Health | ADR-003 |
| C-06 | **Google Fit REST API bị khai tử (05/2024)** | Bỏ feature đồng bộ Google Fit | ADR-003 |
| C-07 | **Transaction pooler cộng 923ms/query** | Dùng session pooler (5432) | ADR-002 |
| C-08 | **Poppins không có subset vietnamese** | Đổi font sang Be Vietnam Pro | ADR-006 |
| C-09 | **iOS Web Push cần PWA installed** | Push + Reminders đẩy R2 | ADR-009 |
| C-10 | **AI API tính tiền theo lượt** | Giới hạn gọi/ngày + cache Gym DNA | ADR-005, ADR-007 |

## Dữ liệu

### Mô hình
16 bảng live, 2 bảng R2 planned — xem `../01-requirements/03-supplementary/erd.md`.

### Phân vùng
- **Production (Supabase Tokyo):** dữ liệu thật của user — đã có 1 user active.
- **Dev local (Postgres :8080):** dùng để code + chạy seed demo. **Dữ liệu demo không được push lên prod** (ADR-010).

### Backup
- Supabase tự backup PITR 7 ngày (gói free).
- Chưa có kịch bản khôi phục được viết — nằm trong backlog cho khi user base lớn hơn.

## Bảo mật

| Lớp | Cơ chế |
|---|---|
| **Auth** | Supabase Auth, email + password. JWT trong httpOnly cookie. **Luôn dùng `getClaims()`, không dùng `getSession()`** (chống forge cookie). |
| **Row-level access** | Enforce ở Server Action (`getCurrentUserId()` đầu mỗi action). Truy ngược FK đến `userId` trước khi ghi. |
| **Response an toàn** | Query trái phép trả **"Không tìm thấy"** (BR-31), không tiết lộ sự tồn tại của dữ liệu user khác. |
| **Validate input** | `lib/form.ts` + Zod-style parse ở từng action. Error VI ngay dưới ô. |
| **Secret** | API keys chỉ ở server env (Vercel + `.env` local, gitignored). Không bao giờ expose xuống client. |
| **AI** | Resize 1024px JPEG trước khi gửi → không gửi ảnh gốc. Mô tả thắng ảnh (BR-24) giúp tránh lộ chi tiết không cần. |

## Hiệu năng

| Đo | Đích | Hiện tại |
|---|---|---|
| Mạng VN → Supabase Tokyo | < 150ms | **109ms** (sau khi chuyển từ Ireland) |
| Server Action latency | < 300ms | **~225ms** (session pooler 5432) |
| Vercel cold start | < 1s | OK với sin1 |
| Home page render | < 2s trên 4G | OK |

## Môi trường dev

Đọc `CLAUDE.md` ở gốc repo. Tóm tắt những bẫy chỉ phát hiện khi code thật:

- **Dừng dev server:** `TaskStop` chỉ giết wrapper `npm`, server Next bên trong vẫn sống. Luôn dừng qua `Get-NetTCPConnection -LocalPort 3000 | Stop-Process -Force`.
- **Test HTTP:** phải dùng `fetch(url, { redirect: "manual" })` — mặc định follow redirect sẽ silently nhận trang `/login` với status 200.
- **Seed trên Windows:** `prisma.seed` không qua shell → `&&` không chạy; dùng npm script.
- **Prisma generate lỗi EPERM khi dev server đang chạy** (Windows khoá DLL) → dừng dev server trước.

## Decision log

Toàn bộ quyết định kiến trúc đáng nhớ — mỗi cái 1 ADR trong `adr/`:

| ID | Quyết định | Status |
|---|---|---|
| [ADR-001](adr/ADR-001-supabase-auth-email-password.md) | Supabase Auth email + password, không OAuth / magic link | Accepted |
| [ADR-002](adr/ADR-002-supabase-tokyo-session-pooler.md) | Database Tokyo + session pooler (5432), không transaction pooler | Accepted |
| [ADR-003](adr/ADR-003-drop-wearable-sync.md) | Bỏ đồng bộ Apple Health / Google Fit | Accepted |
| [ADR-004](adr/ADR-004-ai-output-via-user-form.md) | Kết quả AI luôn qua form cho user sửa, không tự lưu | Accepted |
| [ADR-005](adr/ADR-005-gym-dna-statistics-not-ai.md) | Gym DNA làm bằng thống kê thuần, không gọi AI | Accepted |
| [ADR-006](adr/ADR-006-font-be-vietnam-pro.md) | Dùng Be Vietnam Pro, bỏ Poppins | Accepted |
| [ADR-007](adr/ADR-007-food-library-hybrid.md) | Food library: seed 81 món + AI đắp phần thiếu | Accepted |
| [ADR-008](adr/ADR-008-prisma-6-webpack-wasm-swc.md) | Ghim Prisma 6 + webpack + wasm SWC | Accepted |
| [ADR-009](adr/ADR-009-push-r2.md) | Đẩy PWA + Reminders + Groups + Social sang R2 | Accepted |
| [ADR-010](adr/ADR-010-demo-data-local-only.md) | Dữ liệu demo chỉ nằm trên database local | Accepted |

Mẫu ADR theo Michael Nygard: **Context → Decision → Alternatives → Consequences**.
