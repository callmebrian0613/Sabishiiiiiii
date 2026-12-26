For unfamiliar or complex features, research existing open-source projects on GitHub before implementing. Compare their approaches, architecture, licenses, and trade-offs. Choose the most suitable solution for the current project instead of reinventing the wheel.

# CLAUDE.md — Project memory (root)

Repo cá nhân **Sabishiiiiiii**. Sản phẩm: **gym-tracker** — webapp theo dõi tập gym, mobile-first cho iPhone.
Đang chạy thật tại `https://sabishiiiiiii.vercel.app`.

Tài liệu đặc tả nằm trong các thư mục đánh số `00-`…`06-`. Xem `README.md` cho bản đồ đầy đủ.

## Golden rules

1. **Code là nguồn sự thật về cái đang có.** Tài liệu trong `01-`…`06-` **mô tả lại** code, không phải đề bài cho code.
   Lệch nhau thì sửa tài liệu, trừ khi người dùng nói ngược lại.
2. **Mã ID bắt buộc.** `US-xxx` (user story), `AC-xx` (acceptance criteria trong `tech-plan.md`), `SCR-xx` (màn hình),
   `BR-xxx` (business rule), `ADR-xxx` (quyết định kiến trúc). Sửa code đụng tới cái nào thì nhắc ID đó.
3. **Không bịa sự thật nghiệp vụ.** Thiếu thông tin thì hỏi, đừng suy đoán rồi viết như thật.
4. **Phân vai.** Claude Code: code, schema, migration, kiểm thử. Claude Desktop: tài liệu BA trong `01-`…`06-`.
5. **Chỉ dùng design system.** Không hardcode hex, cỡ chữ, khoảng cách — xem mục UI.
6. **Không làm hỏng dữ liệu thật của người dùng.** Xem mục "Kiểm tra trước khi báo xong".
7. **Trả lời người dùng bằng tiếng Việt.**

## Where things live

| Cần gì | Ở đâu |
|---|---|
| Yêu cầu gốc | `00-input/` |
| BRD | `01-requirements/01-brd/` |
| Backlog + 26 user story | `01-requirements/02-product-backlog/` |
| Business rules, ERD, data dictionary, user flow, ma trận quyền | `01-requirements/03-supplementary/` |
| Design system (token VizHIS) | `02-design-system/design-system.md` |
| Danh sách màn hình + mô tả từng màn | `03-ui-prototype/` |
| Kiến trúc + ADR | `04-system-design/` |
| **Mã nguồn** | `gym-tracker/` — cố ý **không** nằm trong `05-source-code/`, xem `README.md` |
| Truy vết + test case | `06-verification/` |
| 26 tính năng, AC-0…AC-20, roadmap + trạng thái | `tech-plan.md` |
| Brief cho Claude Desktop (gitignored) | `docs/` |
| Quy ước riêng của Next.js trong project | `gym-tracker/AGENTS.md` |

## Tech stack (chi tiết + bẫy: xem mục Môi trường)

- **Database:** PostgreSQL + Prisma 6 (ghim, không nâng cấp). Local port 8080; production Supabase (Tokyo).
- **App:** Next.js 16 App Router, Cache Components bật, Tailwind v4, TypeScript.
- **Auth:** Supabase email + mật khẩu.
- **AI (AC-16):** hai nhà cung cấp đổi qua lại bằng `AI_PROVIDER`; Gemini đi qua đường OpenAI.
- **Deploy:** Vercel Hobby, region Singapore.

## Writing style

- Tài liệu và trả lời: **tiếng Việt**. Tên bảng, cột, enum, route giữ nguyên tiếng Anh như trong code.
- Bảng Markdown cho thông tin có cấu trúc; Mermaid cho sơ đồ.
- Nêu đúng trạng thái: xong / đang dở / chưa làm. Đừng viết như thể mọi thứ đã hoàn chỉnh.

## Lệnh (chạy trong `gym-tracker/`)

```bash
npm run dev            # next dev --webpack  (KHÔNG dùng Turbopack — xem Môi trường)
npm run build          # next build --webpack
npx tsc --noEmit       # typecheck
npx eslint app components lib prisma
npm run db:migrate     # prisma migrate dev
npm run db:seed        # exercise library (free-exercise-db) + 9 plan templates
npm run seed:foods     # 81 món Việt (số liệu ƯỚC TÍNH); không ghi đè món đã có
npm run db:studio
npm run seed:demo -- --from 2026-12-01 --to 2026-12-15 [--email a@b.c --with-body --start-weight 67]
npm run seed:demo -- --clear                                   # xóa buổi tập demo (WorkoutSession.isDemo = true)
npm run seed:demo -- --clear-body --from YYYY-MM-DD --to YYYY-MM-DD   # xóa MỌI chỉ số cơ thể trong khoảng — kể cả dữ liệu thật
```

## Môi trường (máy Windows này — đọc trước khi cài/chạy gì)

- **Postgres 19 native** (service `postgresql-x64-19`) ở **port 8080**, không phải 5432. Không có WSL → không dùng Docker.
  `DATABASE_URL` trong `gym-tracker/.env` (gitignored; mẫu ở `.env.example`).
- **Smart App Control chặn native SWC** của Next.js → dùng `@next/swc-wasm-nodejs` + `--webpack`.
  Tailwind v4 chạy qua `postcss.config.mjs` (webpack). Không tắt Smart App Control.
- **Prisma ghim v6** (`prisma@6`, `@prisma/client@6`). `npm latest` của Prisma đang là 8.x RC — không nâng cấp.
- **Body của Server Action bị Next chặn ở 1 MB.** Vượt là lỗi 500 thô (không qua được validate của mình).
  Ảnh gửi lên phải thu nhỏ ở client trước (xem `components/nutrition/photo-estimate.tsx`).
- **AC-16 có HAI nhà cung cấp AI**, chọn bằng `AI_PROVIDER` = `openai` | `anthropic` trong `.env`.
  Prompt + schema dùng chung ở `lib/ai/schema.ts`; mỗi bên một file trong `lib/ai/providers/`;
  `lib/ai/food-vision.ts` chỉ điều phối. Thêm nhà cung cấp mới = thêm một file cùng hình dạng.
  Bỏ trống `AI_PROVIDER` thì tự dò, **ưu tiên OpenAI** — vì profile `ant auth login` trên máy này
  luôn tồn tại kể cả khi tài khoản không có credit API, dò Anthropic trước sẽ chọn trúng cái hỏng.
  Đổi logic dò ở `activeProvider()` thì phải sửa cả `scripts/ai-models.mjs` cho khớp.
- **Tiền:** OpenAI và Anthropic đều không có gói miễn phí (tối thiểu $5). Thứ miễn phí thật là
  **Gemini** — đi qua chính đường OpenAI, chỉ đổi `OPENAI_BASE_URL` + `OPENAI_MODEL` (xem `.env.example`).
- **Tên model đổi liên tục, model cũ bị khai tử — đừng chép tên từ blog.** `npm run ai:models`
  hỏi thẳng nhà cung cấp xem key hiện tại gọi được gì. Gemini trả id có tiền tố `models/`;
  đặt vào `OPENAI_MODEL` thì **bỏ tiền tố đi**.
  Liệt kê được **không** có nghĩa là gọi được: `gemini-2.5-flash` có trong danh sách nhưng gọi thật trả 404.
- **Model Gemini chênh nhau hàng trăm lần về tốc độ** (đo 26/12/2026, ảnh 512×512, gọi từ VN):
  `gemini-3-flash-preview` 2-3,5 s · `gemini-3.1-flash-lite` 1,4-2,1 s · `gemini-3.5-flash` 20-30 s ·
  `gemini-3.8-flash` 125 s rồi lỗi. Vercel Hobby cho hàm chạy tới 300 s nên không lỗi timeout,
  nhưng đứng giữa quán chờ 2 phút thì vẫn là hỏng. Đổi model thì đo lại.
- npm chặn install scripts mặc định → package mới có postinstall cần `npm install-scripts approve <pkg>`.
- `prisma generate` lỗi **EPERM** khi dev server đang chạy (Windows khóa query engine DLL) → dừng dev server trước.
- **Dừng dev server: KHÔNG dùng TaskStop.** Nó chỉ giết tiến trình `npm` bọc ngoài, server Next bên trong vẫn sống và giữ cổng 3000.
  Lần sau `npm run dev` sẽ báo "Another next dev server is already running" rồi thoát — và test sẽ chạy nhầm vào **server cũ**.
  Luôn giết theo cổng: `Get-NetTCPConnection -LocalPort 3000 -State Listen` → `Stop-Process -Id <OwningProcess> -Force`, rồi kiểm lại cổng đã trống.
- **Test HTTP phải dùng `fetch(url, { redirect: "manual" })`.** Mặc định `fetch` đi theo chuyển hướng, nên khi lỡ chạy vào server
  CÓ auth thì nó lặng lẽ nhận trang `/login` với status 200 — test báo "không tìm thấy nút nào" mà không ai hiểu vì sao.
- Seed trên Windows: lệnh `prisma.seed` chạy không qua shell → `&&` không hoạt động; dùng npm script (`npm run seed`).
- Bash tool làm hỏng `\` trong regex của script inline → dùng `String.fromCharCode(92)` hoặc viết file.

## Next.js 16 (đọc `gym-tracker/AGENTS.md` + `node_modules/next/dist/docs/` trước khi viết code Next)

- **Cache Components bật**: không dùng `export const dynamic`. Đọc `params`/`searchParams`/DB trong component con bọc `<Suspense>`;
  query DB không phụ thuộc request thì gọi `await connection()` trước.
- Client component dùng `usePathname`/`useSearchParams` phải nằm trong `<Suspense>`.
- `params`, `searchParams` là Promise.
- Server Actions: `app/actions/*.ts`. Luôn kiểm tra quyền sở hữu (`await getCurrentUserId()`) và validate input
  (helper dùng chung ở `lib/form.ts`; thông báo lỗi tiếng Việt).
  Form dùng `useActionState`; cập nhật state sau khi lưu trong wrapper của action, **không** `setState` trong `useEffect` (lint chặn).

## Dữ liệu

- **Đã có auth (AC-10).** Mọi query gắn `await getCurrentUserId()` (`lib/user.ts`) — lấy `sub` từ phiên Supabase.
  Hằng `CURRENT_USER_ID` cũ đã bị xóa; đừng dùng lại.
  Chưa cấu hình Supabase (lúc dev) thì trả về `DEFAULT_USER_ID = "default-user"`, nhưng **ném lỗi nếu NODE_ENV = production**
  để không deploy nhầm một app ai vào cũng xem dữ liệu người khác.
  Hàm này gọi `await connection()` đầu tiên → dữ liệu người dùng không bao giờ bị prerender.
- Cột `@db.Date`: dựng ngày bằng `Date.UTC(y, m, d)` từ ngày local (`todayDateOnly`, `mondayOfThisWeek` trong `lib/plan.ts`) —
  `new Date()` lúc 0h giờ VN sẽ bị lưu thành ngày hôm trước.
- `dayOfWeek`: 1 = Thứ 2 … 7 = Chủ nhật (JS `getDay()` 0 = CN).
- `FoodLog` **chụp lại** số liệu lúc ghi (`kcal`/macro là của MỘT khẩu phần; tổng = × `quantity`).
  Sửa `Food` không bao giờ viết lại lịch sử. `FoodLog.source` ghi nguồn gốc (SEED/USER/AI) —
  món AI đoán **không** tạo `Food` để khỏi rác thư viện.
- `Food.userId = null` là món **dùng chung mọi tài khoản**. Người dùng sửa món dùng chung → tạo bản sao riêng, không sửa bản gốc.
- `DailyCalorie.caloriesOut` = calo **buổi tập** từ đồng hồ (tuỳ chọn). Calo đốt cả ngày do app ước tính (`lib/energy.ts`).
- Thống kê/tiến độ: `lib/session-stats.ts`, `lib/progress.ts` (1RM Epley, set ≤ 12 reps). Trang Lịch sử **không** hiển thị tổng khối lượng tạ.

## UI

- Token VizHIS trong `app/globals.css` (`@theme`, Tailwind v4 — không có `tailwind.config.ts`). Không hardcode hex.
- **Font phải có subset `vietnamese`.** App dùng Be Vietnam Pro (`app/layout.tsx`, biến `--font-app`).
  Poppins của VizHIS **không có** bộ ký tự tiếng Việt (chỉ devanagari/latin/latin-ext) → chữ có dấu rơi sang
  font hệ thống, lẫn hai font giữa từ. Đổi font thì kiểm tra `subsets` trong
  `node_modules/next/dist/compiled/@next/font/dist/google/index.d.ts` trước.
- Mobile-first: tap target ≥ 44px (`min-h-11`), ô nhập chữ 16px (iOS không zoom), label luôn phía trên ô nhập, tối đa `rounded-lg` (bottom sheet được `rounded-t-xl`).
- Không dùng hàng chip phải kéo ngang để lọc — dùng lưới chip, bottom sheet hoặc `<select>`.
- Biểu đồ: SVG tự vẽ (`components/charts/`), theo skill `dataviz` (1 chuỗi = 1 màu primary, tooltip + phím ←→, có bảng dữ liệu).

## Kiểm tra trước khi báo xong

- `tsc` + `eslint` sạch.
- Không có test framework: kiểm tra bằng HTTP tới dev server (GET trang, gọi Server Action qua header `Next-Action`).
  - Id action: `.next/dev/server/server-reference-manifest.json` → `node[<id>].exportedName`.
  - **Body: đừng tự dựng FormData.** Dùng chính hàm của React:
    `encodeReply([null, fd])` từ `next/dist/compiled/react-server-dom-webpack/client.node`.
    (Tự ghép `_1_<field>` + `0=[null,"$K1"]` trông đúng nhưng **thất bại** — thứ tự field quan trọng,
    action nhận được FormData rỗng và báo lỗi validate khó hiểu.)
  - Script test nằm ngoài project không resolve được `@prisma/client`/`next` → import bằng
    đường dẫn `file:///…/gym-tracker/node_modules/…`.
- **Không làm hỏng dữ liệu thật của người dùng**: chỉ đọc, hoặc tạo dữ liệu test riêng rồi xóa đúng những gì đã tạo và xác nhận trạng thái trước = sau.
  - **Tuyệt đối không sửa dữ liệu dùng chung** (`Food` có `userId = null`, thư viện bài tập) kể cả khi định trả lại ngay sau đó:
    test crash giữa chừng là giá trị hỏng nằm lại vĩnh viễn. Cần test "sửa rồi đọc lại" thì tạo bản ghi riêng của tài khoản test.
  - So sánh trước/sau phải so **giá trị**, không chỉ đếm số dòng — đếm dòng không phát hiện được giá trị bị sửa.
- Chưa có cách chụp màn hình → nói rõ phần nào chỉ kiểm tra qua HTML và cần người dùng xem trên điện thoại.
