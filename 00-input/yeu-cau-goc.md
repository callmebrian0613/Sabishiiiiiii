# Yêu cầu gốc — Gym Tracker
---

## Bối cảnh

Không có buổi phỏng vấn, không có BRD gốc. Người dùng = BA = chủ sản phẩm (cùng một người). Yêu cầu dưới đây hình thành dần trong lúc chat với AI, viết trực tiếp vào `tech-plan.md`.

---

## Người dùng

- Chủ app tự dùng khi đi tập gym.
- Sau đó mở cho **gia đình + bạn bè**: mỗi người một tài khoản, chỉ thấy dữ liệu của mình.
- **Không phải** app một-người, cũng **không phải** app mạng xã hội.

---

## Ràng buộc nền

- **Mobile-first iPhone 13 / iPhone 15.** Không cần tối ưu desktop.
- Web app (không phải native iOS).
- Kế thừa **design system VizHIS** — font, màu, token.
- Tiếng Việt cho UI, tiếng Anh cho tên bảng/cột/enum/route trong code.

---

## 26 tính năng muốn có

| # | Tính năng |
|---|---|
| 1 | User Registration & Login — email hoặc social |
| 2 | User Profile — chiều cao, cân nặng, tuổi, giới tính, mục tiêu |
| 3 | Workout Logging — set, rep, kg, ghi chú mỗi set |
| 4 | Exercise Library — theo nhóm cơ, hướng dẫn, ảnh, video |
| 5 | Workout Plans / Templates — tạo, lưu, dùng lại (PPL…) |
| 6 | Rest Timer — tự chạy sau mỗi set |
| 7 | Workout History & Calendar |
| 8 | Progress Charts — khối lượng, volume, tần suất |
| 9 | Personal Records (PR) |
| 10 | Body Measurement — cân nặng, số đo, ảnh tiến độ |
| 11 | Goal Setting — mục tiêu cân nặng / mức tạ / số buổi + theo dõi |
| 12 | Reminders & Notifications |
| 13 | Nutrition / Calorie Log — ghi món ăn, calo, nước |
| 14 | Wearable & Health App Sync — Apple Health / Google Fit |
| 15 | Social Sharing |
| 16 | Data Export (CSV / PDF) |
| 17 | Capture calo through foods — chụp ảnh món ăn, AI ước tính calo |
| 18 | AI Coach — tư vấn lộ trình / thực phẩm + đề xuất buổi tập tiếp theo |
| 19 | AI Gym DNA — tìm pattern hiệu quả của riêng user |
| 20 | Recovery — theo dõi giấc ngủ + thời gian hồi phục |
| 21 | Tạo nhóm luyện tập |
| 22 | Nhóm của tôi |
| 23 | Quản lý nhóm (admin) |
| 24 | Mời bạn bè vào nhóm (invite link) |
| 25 | Theo dõi tiến trình bạn bè |
| 26 | Nhắc nhở bạn bè (in-app + push) |

---

## Chia release mong muốn

- **R1** — phần dùng cá nhân: feature 1–14, 16–20.
- **R2** — nhóm luyện tập + social: feature 15, 21–26.

Biết trước là R1 làm không nổi hết, nên sẵn sàng dời feature xuống R2 hoặc bỏ nếu không khả thi kỹ thuật.
