# Business Requirements Document — Gym Tracker

**Phiên bản:** R1 · **Chốt:** 26/12/2026
**Người phê duyệt:** Hien Mai (chủ sản phẩm)
**App:** [sabishiiiiiii.vercel.app](https://sabishiiiiiii.vercel.app)

## 1. Vấn đề

Chủ sản phẩm là một người tập gym thường xuyên, muốn:
- Ghi lại từng set đã tập (kg × rep × RPE) để biết nên tăng tạ bao nhiêu buổi tới
- Theo dõi tiến độ dài hạn (cân nặng, số đo, 1RM, PR)
- Ghi dinh dưỡng mà không phải tra cứu từng món Việt trên app nước ngoài
- Dùng được từ điện thoại ở phòng gym — không ngồi máy tính nhập dữ liệu

Các app hiện có không giải quyết trọn vẹn:
- App miễn phí (Strong, Hevy) tốt về logger nhưng **không có dinh dưỡng món Việt**
- App dinh dưỡng (MyFitnessPal) không có logger tạ chuẩn, và dữ liệu món Việt sơ sài
- App trả phí đầy đủ (Fitbod, MacroFactor) tính theo tháng, không phù hợp làm công cụ cá nhân
- Không app nào cho **chia sẻ dữ liệu với gia đình** theo kiểu từng tài khoản riêng, không public

## 2. Mục tiêu kinh doanh

| # | Mục tiêu | Thành công khi |
|---|---|---|
| G1 | Chủ app dùng được hằng ngày ở phòng gym từ iPhone | Log được 1 buổi tập đầy đủ trong < 10 phút, không mở app khác song song |
| G2 | Mở cho gia đình + bạn bè, mỗi người tài khoản riêng | ≥ 3 tài khoản active trong 1 tháng đầu deploy |
| G3 | Ghi dinh dưỡng món Việt không cần app khác | Tìm hoặc chụp ảnh ra được món đang ăn trong ≤ 2 phút |
| G4 | Thấy được tiến bộ dài hạn | Có biểu đồ 1RM + PR + xu hướng cân nặng trong 1 trang |

Không có KPI thương mại — app không bán, không chạy ads, không tracking ngoài Supabase/Vercel mặc định.

## 3. Phạm vi

### 3.1 Trong phạm vi (R1)

17 feature (xem `../02-product-backlog/product-backlog.md`):
- **Core**: Đăng nhập · Hồ sơ · Thư viện bài · Plan · Buổi tập · Rest Timer · Lịch sử · Tiến độ · PR
- **Body**: Chỉ số cơ thể · Mục tiêu · Giấc ngủ
- **Nutrition**: Nhật ký ăn uống · AI nhận dạng món từ ảnh
- **AI**: Gym DNA (thống kê thuần, không gọi AI)

### 3.2 Ngoài phạm vi R1

- **Đẩy sang R2**: Nhắc nhở + Web Push (US-012) · Nhóm luyện tập (US-021–026) · Social Sharing (US-015)
- **Bỏ hoàn toàn**: Đồng bộ Apple Health / Google Fit (US-014) — HealthKit chỉ native iOS, Google Fit REST đang bị khai tử · Data Export CSV/PDF (US-016) — không cần cho use case cá nhân
- **Chưa làm trong R1** nhưng vẫn giữ trong backlog: AI Coach (US-018) — chặn bởi chưa có dữ liệu tập thật + chưa nạp credit API

## 4. Đối tượng sử dụng

| Nhóm | Mô tả | Quy mô dự kiến |
|---|---|---|
| **Người tập (owner)** | Chủ sản phẩm, tập gym 4-6 buổi/tuần, dùng iPhone | 1 người |
| **Người tập (gia đình, bạn bè)** | Được mời dùng. Mức độ sử dụng tuỳ người — từ ghi vài buổi/tháng đến hằng ngày | 5-10 người |

Cùng chung 1 vai trò duy nhất ở R1 (**Người tập**). Không có admin kỹ thuật trong app — quản trị thao tác qua Supabase Dashboard.

R2 sẽ có thêm vai **Admin nhóm** + **Thành viên nhóm** (xem `../03-supplementary/role-permission-matrix.md`).

## 5. Thành công

### Chức năng

- 100% feature trong scope R1 có AC rõ ràng (đã viết xong trong US-001..US-020)
- Không có feature ngoài 26 ban đầu mà không thông qua "Đề xuất mới"
- Trạng thái thực tế mỗi US được ghi đúng (xem backlog)

### Phi chức năng

| # | NFR | Mức |
|---|---|---|
| NFR-01 | Trang Home / Session mở < 2s trên 4G ở VN | Hiện: ~1s (đo trên Vercel sin1 + Supabase Tokyo) |
| NFR-02 | Server Action latency tới Supabase | < 300ms (hiện ~225ms qua session pooler) |
| NFR-03 | Tap target ≥ 44px, input chữ 16px (iOS không tự zoom) | Đã áp dụng toàn app |
| NFR-04 | Mọi query gắn `getCurrentUserId()`, user A không đọc được dữ liệu user B | Đã enforce ở Server Action (BR-31) |
| NFR-05 | Error UI tiếng Việt | Đã áp dụng |
| NFR-06 | Chạy được offline cơ bản | ❌ Chưa làm (PWA đẩy sang R2) |

### Dữ liệu

- Không data leak giữa user — truy vấn trái phép trả **"Không tìm thấy"** (BR-31)
- Dữ liệu demo nằm trên database local, **không trộn vào production**
- `FoodLog` chụp lại số liệu lúc ghi — sửa `Food` sau này không viết lại lịch sử (BR-21)

## 6. Ràng buộc

### Kỹ thuật

| # | Ràng buộc | Nguồn |
|---|---|---|
| C-01 | Web app duy nhất — không có native iOS/Android | Quyết định của owner |
| C-02 | Mobile-first iPhone 13 / 15 | Thiết bị chủ sở hữu |
| C-03 | Không đọc được HealthKit / Google Fit từ web | Xác minh kỹ thuật |
| C-04 | Supabase Auth bắt buộc chạy cloud — bản local cần Docker, máy dev không có WSL | Môi trường dev |
| C-05 | Server Action body ≤ 1 MB | Giới hạn Next.js 16 |
| C-06 | Smart App Control chặn native SWC → build qua webpack + `@next/swc-wasm-nodejs` | Môi trường Windows |
| C-07 | Prisma ghim v6 (bản mới nhất là 8.x RC) | Ổn định |

### Kinh doanh

| # | Ràng buộc | Chi tiết |
|---|---|---|
| C-10 | Không thu phí người dùng | App cá nhân, không kiếm tiền |
| C-11 | Không chạy ads, không tracking ngoài hệ thống | Quyết định của owner |
| C-12 | Số lần gọi AI API bị giới hạn theo credit đã nạp | AC-16, AC-17 — người dùng dùng chung quota |
| C-13 | Font phải có subset `vietnamese` | VizHIS Poppins không có — đã đổi sang Be Vietnam Pro |

## 7. Giả định

| # | Giả định | Rủi ro nếu sai |
|---|---|---|
| A-01 | Người dùng đủ kỹ năng dùng web app trên mobile | Thấp — đối tượng là người đã dùng smartphone |
| A-02 | Gia đình / bạn bè chấp nhận tài khoản riêng, không chia sẻ login | Trung bình — cần hướng dẫn |
| A-03 | Credit AI đủ cho ~50 ảnh/người/tháng | Trung bình — nếu dùng nhiều phải tắt feature |
| A-04 | Số liệu món Việt seed (ƯỚC TÍNH từ kiến thức AI) đủ chính xác để tham khảo | Trung bình — người dùng sửa được từng món |
| A-05 | Supabase (Tokyo) + Vercel (sin1) đủ nhanh cho dùng từ VN | Đã xác minh: ~109ms mạng thuần, < 300ms Server Action |

## 8. Các bên liên quan

| Bên | Vai trò | Quan tâm |
|---|---|---|
| **Hien Mai** | Chủ sản phẩm + end user + BA + dev | Mọi thứ |
| **Gia đình + bạn bè** | End user thứ cấp | Dễ dùng, bảo mật dữ liệu cá nhân |
| **Supabase** | Infrastructure (Auth + DB + Storage sau này) | SLA, chi phí |
| **Vercel** | Infrastructure (hosting Next.js) | SLA, chi phí |
| **Anthropic / OpenAI / Google** | AI API provider cho AC-16, AC-17 | Chi phí theo lượt gọi, chất lượng vision với món Việt |

## 9. Yêu cầu cấp cao

Chi tiết yêu cầu nằm ở:
- **Chức năng (26 feature)**: `../02-product-backlog/product-backlog.md` + `user-stories/US-xxx.md`
- **Rule nghiệp vụ (33 BR)**: `../03-supplementary/business-rules.md`
- **Mô hình dữ liệu (16 bảng + 2 R2)**: `../03-supplementary/erd.md` + `data-dictionary.md`
- **Luồng người dùng (7 flow)**: `../03-supplementary/user-flows.md`
- **Phân quyền**: `../03-supplementary/role-permission-matrix.md`

## 10. Tiêu chí ký duyệt

| # | Tiêu chí | Trạng thái |
|---|---|---|
| 1 | Toàn bộ 17 feature R1 có AC viết rõ | ✅ Hoàn thành US-001..US-020 |
| 2 | ≥ 14 feature R1 đã deploy chạy production | ✅ 14 Done · 2 WIP · 1 chưa |
| 3 | App chạy được trên iPhone 13 ở phòng gym (không mất kết nối giữa chừng) | ✅ Đã test trong vài tuần |
| 4 | Không user nào đọc được dữ liệu user khác | ✅ Enforce ở getCurrentUserId + BR-31 |
| 5 | Có traceability từ US → AC → test case | 📋 Đang làm ở `06-verification/` |

**Chủ sản phẩm phê duyệt scope R1 như trên.** Phần còn lại (US-018 AI Coach + ảnh tiến độ của US-010) để sau khi có dữ liệu tập thật vài tuần.

## 11. Thay đổi scope sau khi chốt

Mọi feature phát sinh ngoài 26 ban đầu đi qua mục **"Đề xuất mới"** riêng, không trộn vào backlog chính. Lý do: giảng viên chấm theo quy trình, thêm feature giữa chừng làm lệch bằng chứng quá trình.
