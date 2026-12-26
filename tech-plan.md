# Gym Tracking Webapp — Technical Plan

## Mục tiêu

Webapp theo dõi tập gym, mobile-first cho iPhone 13 / 15.

**Người dùng:** chủ yếu cho cá nhân, nhưng **mỗi người (gia đình, bạn bè) có tài khoản riêng** — không phải app một người. Dữ liệu đã tách theo `userId` từ đầu nên không cần đổi mô hình dữ liệu.
**Các tính năng mạng xã hội / nhóm luyện tập để sang Release 2** (xem bảng dưới).

**Design:** kế thừa VizHIS design system — font Poppins, primary blue `#2771e7`, gray text palette. Chi tiết: `02-design-system/design-system.md`.
**Môi trường dev + quy ước code:** xem `CLAUDE.md` ở gốc repo.

---

## Phạm vi theo release

| # | Feature | Trạng thái | Release |
|---|---|---|---|
| 1 | **User Registration & Login** — đăng ký / đăng nhập bằng email hoặc social | ✅ Xong (AC-10) — email + mật khẩu, Supabase | R1 |
| 2 | **User Profile** — chiều cao, cân nặng, tuổi, giới tính, mục tiêu | ✅ Xong | R1 |
| 3 | **Workout Logging** — set, rep, kg, ghi chú mỗi set | ✅ Xong (AC-14) | R1 |
| 4 | **Exercise Library** — theo nhóm cơ, hướng dẫn, ảnh, video | ✅ Xong | R1 |
| 5 | **Workout Plans / Templates** — tạo, lưu, dùng lại (PPL…) | ✅ Xong | R1 |
| 6 | **Rest Timer** — tự chạy sau mỗi set | ✅ Xong | R1 |
| 7 | **Workout History & Calendar** | ✅ Xong | R1 |
| 8 | **Progress Charts** — khối lượng, volume, tần suất | ✅ Xong | R1 |
| 9 | **Personal Records (PR)** | ✅ Xong | R1 |
| 10 | **Body Measurement** — cân nặng, số đo, **ảnh tiến độ** | 🟡 Thiếu ảnh | **R1** |
| 11 | **Goal Setting** — mục tiêu cân nặng / mức tạ / số buổi + theo dõi | ✅ Xong (AC-13) | R1 |
| 12 | **Reminders & Notifications** — nhắc lịch tập, nhắc buổi bỏ lỡ | 🟡 Chỉ có báo hết giờ nghỉ | **R2** — cần PWA trước |
| 13 | **Nutrition / Calorie Log** — ghi món ăn, calo, nước | ✅ Xong (AC-15) — chưa có quét mã vạch | **R1** |
| 14 | ~~Wearable & Health App Sync~~ | ❌ | **Bỏ khỏi R1** — xem *Ràng buộc kỹ thuật* |
| 15 | Social Sharing | ❌ | R2 |
| 16 | ~~Data Export (CSV / PDF)~~ | ❌ | **Bỏ khỏi R1** |
| 17 | **Capture calo through foods** — chụp ảnh món ăn, AI ước tính calo | ✅ Xong (AC-16) — cần credit API | **R1** |
| 18 | **AI Coach** — tư vấn lộ trình / thực phẩm (UC01), đề xuất buổi tập tiếp theo (UC02) | ❌ Chưa | **R1** |
| 19 | **AI Gym DNA** — tìm pattern hiệu quả của riêng user (8 vs 12 reps, nghỉ 2 vs 3 phút) | ✅ Xong (AC-18) — làm bằng thống kê, không gọi AI | R1 |
| 20 | **Recovery** — theo dõi giấc ngủ + thời gian hồi phục | ✅ Xong (AC-20) | **R1** |
| 21 | Tạo nhóm luyện tập | ❌ | R2 |
| 22 | Nhóm của tôi | ❌ | R2 |
| 23 | Quản lý nhóm (chỉ admin) | ❌ | R2 |
| 24 | Mời bạn bè vào nhóm (admin, invite link) | ❌ | R2 |
| 25 | Theo dõi tiến trình của bạn bè | ❌ | R2 |
| 26 | Nhắc nhở bạn bè (in-app + push) | ❌ | R2 |

**Release 1 = 17 feature** (8 đã xong, 4 làm dở, 5 làm mới).
**Release 2 = nhóm luyện tập + social** (15, 21–26) — cần thêm bảng `Group`, `GroupMember`, `Invite`, phân quyền admin, bảng tin, push cho người khác.

---

## Trạng thái hiện tại (đã build)

| Màn | Đường dẫn | Ghi chú |
|---|---|---|
| Home — lịch tập hôm nay | `/` | bắt đầu / tiếp tục / đã hoàn thành buổi tập |
| Thư viện | `/library`, `/library/body`, `/exercise/[slug]` | 897 bài, lọc bằng bottom sheet, body picker |
| Plan | `/plan`, `/plan/day/[dow]`, `/plan/new`, `/templates` | sửa plan, tự tạo, 5 template |
| Onboarding | `/onboarding` | wizard 4 bước → gợi ý plan |
| Buổi tập | `/session/[id]` | bảng set, rest timer, cardio, trang xem lại |
| Lịch sử | `/history` | lịch theo tháng, ngày bỏ lỡ |
| Tiến độ | `/progress`, `/progress/[slug]` | volume, 1RM Epley, PR |
| Tôi | `/me`, `/me/profile` | cân nặng, số đo, calo, hồ sơ |

**Code tham chiếu** (thay cho các đoạn code mẫu cũ trong plan này — bản trong repo mới là bản đúng):

| Việc | File |
|---|---|
| Clone template → plan (có transaction) | `lib/plan.ts` |
| Ngày / tuần cho cột `@db.Date` | `lib/plan.ts` — `todayDateOnly`, `mondayOfThisWeek` |
| Pace, định dạng cardio | `lib/format.ts` |
| Thống kê buổi tập | `lib/session-stats.ts` |
| Tiến độ, 1RM, PR | `lib/progress.ts` |
| Ước tính calo (BMR + buổi tập) | `lib/energy.ts` |
| Gợi ý template theo onboarding | `lib/plan-match.ts` |

---

## Nguồn data

| Nguồn | Loại | Số lượng | Ảnh |
|---|---|---|---|
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (jsdelivr) | Strength, stretching, plyometrics, strongman | 887 | 2 ảnh/bài |
| `seed.ts` custom | Cardio (treadmill, bike, elliptical, rowing, stair, run, cycle, swim, jump rope) + pike push-up | 10 | YouTube thumb |
| `seed-templates.ts` | Plan templates để suggest cho user mới | 5 | — |
| `seed-demo-history.ts` | Dữ liệu demo (buổi tập, cân nặng, calo) — `notes = "demo-data"` | — | — |
| `seed-foods.ts` **(sẽ làm — AC-15)** | Món Việt phổ biến, tự nhập từ Bảng thành phần thực phẩm VN (Viện Dinh dưỡng) | ~150–200 | — |
| [Open Food Facts](https://world.openfoodfacts.org/data) API **(AC-15)** | Đồ đóng gói, quét mã vạch — **chỉ 1.774 sản phẩm gắn Việt Nam** | 1.774 | có |

## ExerciseKind — quyết định UI logger

| Kind | UI logger | Rest timer |
|---|---|---|
| STRENGTH | kg, reps, RPE | ✅ giữa set |
| CARDIO | duration, distance, HR, incline/resistance, calories | ❌ |
| STRETCHING | duration | ❌ |
| PLYOMETRIC | reps hoặc duration | ✅ nếu nhiều set |
| STRONGMAN | weight + duration | ✅ |

Bài `force = STATIC` (plank, side bridge…) tuy là STRENGTH nhưng logger dùng **giây** thay cho reps.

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

> Chưa có template cho level **Advanced**, và chưa có plan ngắn (~45 phút/buổi). Cân nhắc bổ sung ở R1.

---

## Acceptance Criteria — đã đạt

| AC | Nội dung |
|---|---|
| AC-0 | Onboarding wizard 4 bước → gợi ý 2–3 template → clone thành plan active |
| AC-0b | `/templates` — lọc theo level / goal / days, đánh dấu plan đang dùng |
| AC-1 | Home — lịch hôm nay, ngày nghỉ, CTA khi chưa có plan, bắt đầu buổi tập |
| AC-2 | `/exercise/[slug]` — carousel ảnh, hướng dẫn, badge, video |
| AC-3 | `/library` — lưới card + bộ lọc (bottom sheet, không kéo ngang) |
| AC-4 | Body picker — chạm nhóm cơ → bài liên quan + nút Cardio |
| AC-5 | Seed library + templates |
| AC-6 | Logger STRENGTH + rest timer (±15s, skip, beep, rung, notification, Wake Lock) |
| AC-7 | Logger CARDIO — thời gian, quãng đường, nhịp tim, pace tự tính |
| AC-8 | Lịch sử + xem lại buổi tập + lịch theo tháng |
| AC-9 | Design system VizHIS, bottom nav 4 tab, tap target ≥ 44px |

## Acceptance Criteria — Release 1 còn lại

### AC-10: Đăng nhập & tài khoản (feature 1) — **chặn deploy**
- Đăng ký / đăng nhập; mỗi người một tài khoản riêng (chú, gia đình, bạn bè)
- Chặn mọi trang khi chưa đăng nhập (Next 16: `proxy.ts`)
- ✅ **Bước 1 xong** — `CURRENT_USER_ID` đã thay bằng `getCurrentUserId()` (24 chỗ / 15 file); `User` đã có `email` + `avatarUrl`
- User mới → vào thẳng onboarding
- **Đã chốt: Supabase Auth, đăng nhập bằng email + mật khẩu** (tắt "Confirm email" trong Supabase). Google OAuth bỏ vì phải qua Google Cloud Console; magic link bỏ vì email có sẵn của Supabase chỉ gửi 2 mail/giờ và **chỉ gửi tới thành viên trong tổ chức Supabase** → người nhà không nhận được. Thêm Google sau chỉ là bật thêm provider + 1 nút, phần còn lại không đổi.
- **Chưa có chức năng quên mật khẩu** (cần nối SMTP riêng); người quản trị đặt lại hộ trong Supabase Dashboard. `User.id` của app = id tài khoản Supabase; `User` hiện tại giữ làm bảng hồ sơ
- **Lúc dev, DB vẫn ở máy (port 8080); chỉ Auth dùng Supabase cloud.** Mỗi trang chạy nhiều truy vấn, để DB trên cloud thì dev bị ì và phải có mạng. Supabase Auth bắt buộc ở cloud vì bản local cần Docker. Khi deploy mới đổi `DATABASE_URL` sang Supabase rồi chạy `migrate deploy`
- **Không cần script chuyển dữ liệu**: DB đang trống (0 plan, 0 buổi tập) nên đăng nhập lần đầu là tạo tài khoản mới. Dọn nốt dòng `default-user` thừa sau đó

**Theo tài liệu Supabase (đã tra, khác với nhiều hướng dẫn trên mạng):**
- Gói: `@supabase/supabase-js` + `@supabase/ssr`. Client đặt ở `lib/supabase/`
- Biến môi trường là `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, **không phải** `ANON_KEY`
- Next 16 dùng **`proxy.ts`** ở gốc project. Đặt sai tên thì **không báo lỗi**, chỉ là người dùng bị đăng xuất liên tục
- Dùng `supabase.auth.getClaims()`, **tuyệt đối không dùng `getSession()`** để phân quyền — cookie phiên giả mạo được
- **Không chèn code nào giữa `createServerClient` và `getClaims()`** — sai chỗ này làm người dùng bị đăng xuất ngẫu nhiên

### AC-11: PWA — cài ra màn hình chính
- `manifest.json` + icon + service worker
- **Bắt buộc trước AC-12**: trên iOS, web push chỉ chạy khi app được "Thêm vào màn hình chính" (iOS 16.4+)
- Safe-area cho tai thỏ và thanh home

### AC-12: Nhắc nhở & thông báo (feature 12)
- Nhắc trước giờ tập theo plan (giờ do user chọn)
- Nhắc khi bỏ lỡ buổi tập (dùng lại logic "ngày bỏ lỡ" của `/history`)
- Web Push (VAPID) + lưu subscription; bật/tắt trong `/me/profile`

### AC-13: Mục tiêu (feature 11)
- Đặt mục tiêu: cân nặng đích, mức tạ đích cho 1 bài, số buổi/tuần
- Thanh tiến độ + trạng thái (đúng tiến độ / chậm / đã đạt), tính từ dữ liệu có sẵn
- Hiện ở Home và `/progress`

### AC-14: Ghi chú mỗi set (hoàn thiện feature 3)
- Ô ghi chú cho từng set và cho cả buổi (`SessionSet.notes`, `WorkoutSession.notes` — DB đã có cột)
- Hiện lại ở trang xem lại buổi tập
- ⚠️ `WorkoutSession.notes` đang bị seed demo dùng làm nhãn `"demo-data"` → cần đổi sang cột riêng trước

### AC-15: Nhật ký dinh dưỡng (feature 13) — ✅ đã làm
> Thực tế seed **81 món** chứ không phải 150–200: 39 nguyên liệu (theo 100 g, khá sát) và
> 42 món nấu sẵn (theo khẩu phần, chỉ là mức trung bình). Số liệu là **ước tính từ kiến thức của
> Claude**, không phải chép từ Bảng thành phần thực phẩm VN — bảng đó không có bản dữ liệu máy đọc được
> công khai. Người dùng sửa được mọi món. Quét mã vạch Open Food Facts **chưa làm**.

- Ghi theo bữa (sáng / trưa / tối / phụ): tên món, khẩu phần, calo, đạm/tinh bột/béo
- Ghi lượng nước uống
- Tổng ngày tự cộng vào thẻ "Hôm nay nên ăn" sẵn có (`lib/energy.ts`)
- Lưu "món hay ăn" để chọn lại nhanh
**Nguồn dữ liệu món ăn — 3 lớp** (đã khảo sát: *không có* dataset món Việt kèm dinh dưỡng sẵn trên GitHub):
1. **Bảng món Việt tự seed (~150–200 món)** — phở, bún bò, cơm tấm, bánh mì… Nguồn số liệu: *Bảng thành phần thực phẩm Việt Nam* (Viện Dinh dưỡng). Đây là lớp chính, phủ phần lớn bữa ăn hằng ngày.
2. **AI ước tính (AC-16)** cho món không có trong bảng: gõ tên hoặc chụp ảnh → Claude trả calo + macro → user sửa → **lưu thành món riêng của user**. Dùng lâu thì danh sách món của mỗi người tự đầy.
3. **Open Food Facts** chỉ dùng để **quét mã vạch đồ đóng gói** (sữa, whey, bánh). API miễn phí, nhưng VN chỉ có 1.774 sản phẩm nên không dùng làm nguồn chính.

> Không dùng USDA FoodData Central làm nguồn chính: dữ liệu tốt cho nguyên liệu phương Tây nhưng gần như không có món Việt nấu sẵn.

### AC-16: Chụp ảnh món ăn → AI ước tính calo (feature 17) — ✅ đã làm
- Chụp / chọn ảnh → API vision (structured output) → danh sách món + calo + macro
- Người dùng **sửa được trước khi lưu** (AI chỉ gợi ý, không tự ghi) — đã làm đúng vậy
- Mỗi món kèm **mức tin cậy** và một câu AI nói rõ nó *không* đoán được gì
- `FoodLog.source = AI` để sau này phân biệt số máy đoán với số người nhập
- Cấu hình: `AI_PROVIDER` = `openai` | `anthropic`, cộng key của bên tương ứng.
  Đổi `OPENAI_BASE_URL` thì đường OpenAI chạy được cả Gemini (có gói miễn phí) hay dịch vụ tương thích khác.
  Không có key → tính năng tự ẩn, phần còn lại chạy bình thường.
- **Khác kế hoạch ban đầu — không lưu ảnh vào object storage.** Ảnh chỉ tồn tại trong trình duyệt
  lúc nhận diện rồi bỏ. Lý do: lưu ảnh đồ ăn tốn chỗ, tốn tiền, và không dùng lại vào việc gì;
  cần xem lại ảnh thì thư viện ảnh trên điện thoại đã có sẵn. Làm sau cũng được nếu thấy cần.
- Ảnh được thu nhỏ ở client (1024px, JPEG) trước khi gửi: Next chặn body Server Action ở 1 MB,
  và API tính tiền theo số điểm ảnh.

### AC-17: AI Coach (feature 18)
- **UC01** — tư vấn lộ trình, bài tập, thực phẩm, TPCN dựa trên hồ sơ + lịch sử thật
- **UC02** — đề xuất buổi tập tiếp theo (mức tạ, số rep) dựa trên buổi trước, PR, mức độ hồi phục
- Chạy server-side (API key không lộ ra client), có giới hạn số lần gọi
- Lời khuyên y tế / TPCN phải kèm cảnh báo

### AC-18: AI Gym DNA (feature 19)
- Phân tích lịch sử tìm pattern của riêng user: khoảng rep nào tăng 1RM tốt hơn, thời gian nghỉ nào cho khối lượng cao hơn, tần suất nào hiệu quả
- **Chỉ hiện khi đủ dữ liệu** (ví dụ ≥ 8 buổi có bài đó) và nói rõ độ tin cậy
- Tính bằng thống kê trên DB; AI chỉ dùng để diễn giải

### AC-19: Ảnh tiến độ (hoàn thiện feature 10)
- Chụp ảnh theo ngày, so sánh 2 mốc cạnh nhau
- Object storage (Supabase Storage / Vercel Blob), **ảnh riêng tư**

### AC-20: Giấc ngủ & hồi phục (feature 20)
- Ghi giờ ngủ + chất lượng (tự nhập, vì không đọc được từ đồng hồ — xem ràng buộc)
- Gợi ý hồi phục theo nhóm cơ đã tập (ví dụ chân tập hôm qua → hôm nay nên nhẹ)

---

## Stack

| Layer | Hiện tại | Khi deploy |
|---|---|---|
| Frontend | **Next.js 16** App Router + TS (Cache Components) | giữ nguyên |
| Styling | **Tailwind v4** (`@theme` trong `globals.css`) + VizHIS tokens | giữ nguyên |
| Font | Poppins (next/font) | giữ nguyên |
| DB | **PostgreSQL 19 native, port 8080** (không Docker — máy không có WSL). Giữ ở máy cả khi đã có đăng nhập | **Supabase** (đổi `DATABASE_URL` + `migrate deploy`) |
| ORM | **Prisma 6** (ghim — bản `latest` là 8.x RC) | giữ nguyên |
| Build | **webpack + `@next/swc-wasm-nodejs`** (Smart App Control chặn SWC native) | Vercel dùng SWC bình thường |
| Image CDN | jsdelivr | giữ nguyên |
| Body picker | `react-body-highlighter` | giữ nguyên |
| Timer sound | Web Audio (tự sinh, không cần file mp3) | giữ nguyên |
| Biểu đồ | SVG tự vẽ (`components/charts/`) | giữ nguyên |
| **Auth** | **`CURRENT_USER_ID = "default-user"`** | **Supabase Auth — đăng nhập Google** |
| **Object storage** | — | Supabase Storage / Vercel Blob (AC-16, AC-19) |
| **AI** | — | Claude API, mặc định `claude-sonnet-5-5` (vision + text), `claude-haiku-5-5` cho việc nhẹ |
| **Push** | — | Web Push (VAPID) + service worker |
| Deploy | — | Vercel |

Setup môi trường, lệnh chạy, và các lỗi riêng của Windows: xem **`CLAUDE.md`**.

---

## Roadmap

**Đã xong**

| # | Việc |
|---|---|
| 1–2 | Setup DB, seed library + templates, design system |
| 3–4 | Thư viện bài tập + body picker |
| 5–6 | Onboarding + browse templates |
| 7–8 | Plan CRUD + Home |
| 9–10 | Logger strength + rest timer, logger cardio |
| 11 | Lịch sử + xem lại buổi tập (lịch theo tháng) |
| 12 | Chỉ số cơ thể + ước tính calo |
| 13 | Progress dashboard (volume, 1RM, PR) |

**Release 1 — còn lại**

| # | Việc | AC | Ước tính | Trạng thái |
|---|---|---|---|---|
| 14 | Đăng nhập (Supabase, email + mật khẩu) | AC-10 | 2 buổi | ✅ Xong |
| 15 | Ghi chú set + buổi tập | AC-14 | 0.5 buổi | ✅ Xong |
| 16 | **Mục tiêu** | AC-13 | 1 buổi | ✅ Xong |
| 17 | Nhật ký dinh dưỡng | AC-15 | 2 buổi | ✅ Xong |
| 18 | Chụp ảnh món ăn → AI calo | AC-16 | 1.5 buổi | ✅ Xong — cần nạp credit API mới chạy |
| 19 | Giấc ngủ & hồi phục | AC-20 | 1 buổi | ✅ Xong |
| 20 | **Deploy Vercel + Supabase** | — | 0.5 buổi | ✅ Xong — sabishiiiiiii.vercel.app, Vercel sin1 + Supabase Tokyo |
| 21 | AI Coach (UC01 + UC02) | AC-17 | 2 buổi | nên có vài tuần dữ liệu thật trước |
| 22 | AI Gym DNA | AC-18 | 2 buổi | ✅ Xong — thống kê thuần, hiện "chưa đủ dữ liệu" tới khi có vài tuần tập thật |
| 23 | Ảnh tiến độ | AC-19 | 1 buổi | cần object storage |
| 24 | (Tuỳ chọn) Dịch hướng dẫn bài tập sang tiếng Việt | — | 1 buổi | |
| — | PWA + polish iPhone | AC-11 | 1 buổi | **đẩy sang R2** |
| — | Nhắc nhở + push | AC-12 | 1.5 buổi | **đẩy sang R2** — cần AC-11 |

> **Cập nhật:** AC-11 và AC-12 đã **đẩy hẳn sang R2**. Deploy xong nên HTTPS không còn là rào cản,
> nhưng cả hai là tiện lợi chứ không phải chức năng cốt lõi — R1 ưu tiên AI Coach và Gym DNA,
> hai thứ cần dữ liệu tập thật nên càng bắt đầu sớm càng tốt.
>
> **Lý do ban đầu xếp chúng xuống cuối:** service worker và thông báo đẩy **bắt buộc HTTPS**, nên không làm được khi app còn chạy ở `http://<IP nội bộ>:3000`. Viết code cũng không chạy và không test được.
> Phần giá trị nhất của PWA thì **đã có sẵn**: `appleWebApp.capable` + `viewportFit: cover` trong `app/layout.tsx` khiến "Thêm vào MH chính" chạy toàn màn hình ngay từ bây giờ.
> Trên iOS còn 2 điểm trừ: không có nút cài đặt (phải tự vào Chia sẻ → Thêm vào MH chính), và service worker lưu đệm dễ sinh lỗi "sửa code rồi app vẫn hiện bản cũ".

**Release 2** — nhóm luyện tập (21–26) + social sharing (15) + cân nhắc lại 14 & 16.

---

## Ràng buộc kỹ thuật đã xác minh

**Feature 14 — không đọc được dữ liệu sức khỏe bằng web app thuần**
- **Apple Health:** HealthKit chỉ truy cập được từ **app native iOS**, không có API web hay API server. Muốn lấy dữ liệu phải có một app iOS nhỏ làm cầu nối.
- **Google Fit:** REST API đã khóa đăng ký mới từ 05/2024, đang bị khai tử và **không có API thay thế dạng REST**. Bản thay thế (Health Connect) chỉ chạy trên Android native.
- → Nếu sau này vẫn muốn: chỉ nên nối **Strava / Garmin** (có API web công khai, đủ cho chạy bộ / đạp xe), hoặc dùng dịch vụ trung gian trả phí (Terra, Rook, Vital).
- Vì vậy **AC-20 cho nhập giờ ngủ bằng tay**, không chờ đồng hồ.

**Push notification trên iPhone**
- Web Push chỉ chạy khi app đã được **"Thêm vào màn hình chính"** (iOS 16.4+). Người dùng không cài thì không nhận được thông báo.
- Rest timer hiện cũng chịu giới hạn này: iPhone khóa màn hình thì JavaScript dừng, nên tiếng bíp không kêu. Đã bù bằng Wake Lock giữ màn hình sáng.

**Chi phí AI (17, 18, 19)**
- Gọi Claude API tính tiền theo lượt. Cần giới hạn số lần gọi mỗi ngày cho mỗi user và cache kết quả (Gym DNA không cần tính lại mỗi lần mở trang).
- API key chỉ để ở server, không bao giờ gửi xuống client.

---

## Lưu ý responsive iPhone

- Viewport iPhone 13 (390×844) / 15 (393×852)
- Tap target ≥ 44px (`min-h-11`), ô nhập chữ 16px để iOS không tự phóng to
- Không dùng hàng chip kéo ngang để lọc — dùng lưới chip / bottom sheet / `<select>`
- Rest timer: Wake Lock API giữ màn hình sáng
- `next.config.ts` — `images.remotePatterns`: `cdn.jsdelivr.net`, `img.youtube.com` (thêm domain storage khi làm AC-16 / AC-19)
