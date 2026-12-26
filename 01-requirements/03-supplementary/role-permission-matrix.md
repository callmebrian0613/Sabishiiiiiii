# Role & Permission Matrix — Gym Tracker

---

## Vai trò

| Vai | Mô tả | Trạng thái |
|---|---|---|
| **Người tập** | Chủ app + gia đình + bạn bè. Mỗi người 1 tài khoản, **chỉ thấy dữ liệu của mình** | ✅ Đang chạy |
| **Admin nhóm** | Tạo nhóm, mời thành viên bằng link, quản lý nhóm | ❌ R2, chưa làm |
| **Thành viên nhóm** | Xem tiến trình bạn trong nhóm, nhắc nhau tập | ❌ R2, chưa làm |

---

## R1 — Người tập (vai duy nhất)

### Cơ chế xác thực
- **Supabase Auth, email + mật khẩu** (AC-10).
- Google OAuth bỏ vì phải qua Google Cloud Console.
- Magic link bỏ vì email Supabase chỉ gửi 2 mail/giờ.
- Chưa có chức năng quên mật khẩu — admin đặt lại hộ trong Supabase Dashboard.

### Cơ chế thực thi quyền sở hữu

Mọi Server Action kiểm tra sở hữu trước khi đọc/ghi. Không chỉ check `userId = currentUserId` trên bảng trực tiếp — khi cần, **truy ngược** qua FK để đến `userId`:

```
Sửa PlanExercise → PlanDay → WorkoutPlan.userId
Ghi SessionSet  → WorkoutSession.userId
```

Không khớp → trả **"Không tìm thấy"** (BR-31), *không* báo "không có quyền" — tránh lộ sự tồn tại của dữ liệu người khác.

### Ma trận quyền chi tiết (R1)

| Bảng | Đọc | Ghi | Xoá | Note |
|---|---|---|---|---|
| `User` | Chính mình | Chính mình | Không | Tạo tự động qua Supabase |
| `ExerciseLibrary` | Mọi người | **Không** | **Không** | Thư viện dùng chung, không ai sửa được |
| `WorkoutPlanTemplate` + Days + Exercises | Mọi người | **Không** | **Không** | 9 template seed, read-only |
| `WorkoutPlan` + PlanDay + PlanExercise | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | Truy ngược qua FK |
| `WorkoutSession` + SessionSet | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | SessionSet khoá sau khi buổi kết thúc (BR-27) |
| `BodyMetric` | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | 1/ngày, upsert |
| `DailyCalorie` | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | 1/ngày, upsert |
| `SleepLog` | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | 1/ngày, upsert |
| `Target` | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | 1 active mỗi loại |
| `Food` (`userId=null`) | Mọi người | **Không** | **Không** | Món dùng chung — sửa → tạo bản sao riêng (BR-22) |
| `Food` (`userId=me`) | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | Món user tự thêm hoặc bản sao |
| `FoodLog` | Chủ sở hữu | Chủ sở hữu | Chủ sở hữu | Macros chụp lại lúc ghi (BR-21) |

### Những gì KHÔNG có trong R1

- **Không có admin kỹ thuật** trong app — người quản trị thao tác trên Supabase Dashboard.
- **Không có xoá tài khoản** từ UI — gọi `/me` chỉ đăng xuất, muốn xoá phải nhờ admin.
- **Không có đổi mật khẩu** từ UI (cần SMTP riêng).
- **Không có vai trò quan sát** (ví dụ: coach xem tiến độ học viên) — nằm trong R2 hoặc R3.

---

## R2 — Nhóm luyện tập (phác)

> Chưa code. Phần dưới đây là **phác khung**, sẽ được đóng rắn khi bắt đầu R2.
> Bảng thêm: `Group`, `GroupMember`, `Invite`, `PushSubscription`.

### Vai trò mới

| Vai | Phạm vi | Có thể |
|---|---|---|
| **Admin nhóm** | Trong 1 nhóm cụ thể | Tạo nhóm · mời bằng link · xoá thành viên · đổi tên nhóm · xoá nhóm · regenerate invite code · chuyển admin |
| **Thành viên nhóm** | Trong 1 nhóm cụ thể | Xem tiến độ công khai của thành viên khác · nhắc bạn trong nhóm · rời nhóm |

1 user có thể là admin của nhóm A và thành viên của nhóm B. Max 20 thành viên / nhóm (dự kiến).

### Ma trận R2 (dự kiến)

| Hành động | Người tập | Admin nhóm | Thành viên nhóm |
|---|---|---|---|
| Tạo nhóm | ✓ (thành admin luôn) | ✓ | ✓ (của nhóm khác) |
| Mời vào nhóm (invite link) | — | ✓ | ✗ |
| Xoá thành viên | — | ✓ (không xoá được admin) | ✗ |
| Chuyển quyền admin | — | ✓ | ✗ |
| Xoá nhóm | — | ✓ | ✗ |
| Rời nhóm | — | ✗ (chuyển quyền trước) | ✓ |
| Xem tiến độ thành viên khác | ✗ | ✓ (trong nhóm) | ✓ (trong nhóm) |
| Nhắc bạn tập | ✗ | ✓ | ✓ |
| Chia sẻ buổi tập ra ngoài | ✗ | ✓ (tuỳ setting user) | ✓ (tuỳ setting user) |

### Chính sách chia sẻ tiến độ (cần quyết ở R2)

- **Mặc định** khi vào nhóm: chia sẻ **gì**? (chỉ số buổi tuần? PR? cân nặng?)
- Ai thấy gì: toàn nhóm, chỉ admin, hay custom?
- Cân nặng, ảnh tiến độ: **mặc định ẩn**, user phải bật mới chia sẻ.

### R2 — "Không tìm thấy" rule mở rộng

Thao tác trên nhóm không phải của mình, hoặc trên thành viên không chung nhóm → trả **"Không tìm thấy"** (BR-31). Không báo "không có quyền".

---

## Audit & logging

Hiện **không có audit log**. R1 không cần vì:
- Mỗi user chỉ thao tác trên dữ liệu của mình.
- Không có admin thao tác hộ user.

R2 có thể cần audit cho hành động admin nhóm (xoá thành viên, chuyển quyền). Sẽ quyết khi làm R2.

---

## Kiểm chéo với test case

| Hành vi quyền | TC |
|---|---|
| Quyền sở hữu enforce qua getCurrentUserId | TC-CRS-01, 02 |
| Lỗi "Không tìm thấy" thay vì "không có quyền" | TC-CRS-01, 02, TC-PLN-02 |
| Món dùng chung (`userId=null`) không sửa được | TC-NUT-06, 07 |
| 1 plan active / user | TC-AUT-12, 13, TC-PLN-02 |
| 1 target active / kind | TC-PRG-08 |

Chi tiết test case: `06-verification/test-cases/`.
