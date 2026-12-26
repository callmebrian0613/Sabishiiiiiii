# Business Rules — Gym Tracker

---

## Session — buổi tập

**BR-01 — Thời gian nghỉ 3 tầng ưu tiên**
`PlanExercise.targetRestSec` → `ExerciseLibrary.defaultRestSec` → `User.defaultRestSec` (mặc định 90s). Seed: bài đa khớp 150s, đơn khớp 75s.

**BR-04 — Kỷ lục cá nhân (PR)**
Lập PR khi mức tạ nặng hơn **mọi buổi trước đó** của bài đó. **Lần tập đầu tiên không tính là PR.**

**BR-12 — Buổi tập rỗng tự xoá**
Kết thúc buổi mà chưa ghi set nào → xoá luôn buổi đó. Buổi đã kết thúc không ghi thêm set được.

**BR-13 — Thông số cardio theo loại máy**
Độ dốc chỉ lưu cho treadmill; mức kháng lực chỉ lưu cho bike / elliptical / rower / stair. Gửi sai loại thì server bỏ qua, không lưu.

**BR-14 — Pace chỉ tính khi có quãng đường**
Không có km → trả rỗng, **không hiển thị "0:00/km"**.

**BR-19 — Dữ liệu demo đánh dấu bằng `WorkoutSession.isDemo`**
Trước đây dùng `notes = "demo-data"` — đã sửa, vì `notes` là ghi chú người dùng.

**BR-27 — Ghi chú sau khi buổi kết thúc**
Ghi chú **set** khoá lại sau khi buổi kết thúc. Ghi chú **buổi** vẫn sửa được. Giới hạn 300 / 1000 ký tự. Để trống = xoá ghi chú.

---

## Plan — kế hoạch tập

**BR-02 — Gợi ý plan mẫu khi onboarding**
**Loại thẳng** nếu: không đủ dụng cụ · level plan **cao hơn** user · số buổi/tuần plan **nhiều hơn** user rảnh.
**Chấm điểm** phần còn lại: đúng mục tiêu +40 (lệch mục tiêu nhưng một bên là `GENERAL_FITNESS` thì +15) · đúng dụng cụ +15 · đúng level +20 · số buổi (+20, lệch 1 buổi trừ 7) · thời lượng vừa +10, dài hơn trừ 5 mỗi 15 phút vượt · độ phổ biến 0–5. Lấy 3 plan điểm cao nhất.

**BR-09 — Giá trị mặc định khi thêm bài vào plan**
Cardio → theo thời lượng mặc định của bài · stretching → 2×30 giây · bài giữ tư thế (`force=STATIC`, plank) → 3×30 giây · còn lại → 3 set × 8-12 rep, nghỉ theo BR-01.

**BR-10 — Chỉ 1 plan active mỗi người**
Chọn plan mới thì plan cũ tự tắt active. Chạy trong transaction: tạo plan mới lỗi thì plan cũ vẫn nguyên.

**BR-11 — Tuần bắt đầu từ Thứ 2**
`dayOfWeek`: 1 = Thứ 2 … 7 = Chủ nhật.

**BR-20 — Cardio lọc theo loại bài, không theo nhóm cơ**
Lọc theo nhóm cơ chỉ ra 9 bài; lọc theo loại ra đủ 44 bài.

---

## Progress — tiến độ

**BR-03 — Sức mạnh ước tính (1RM)**
Epley: `kg × (1 + reps/30)`. **Chỉ tính set ≤ 12 reps.** Mỗi buổi lấy set tốt nhất. Bài không tạ (pull-up) → dùng số rep cao nhất thay cho 1RM.

**BR-05 — Ngày bỏ lỡ**
Thoả cả 4: có lịch tập theo plan đang dùng · đã qua · từ buổi tập đầu tiên trở đi · không có buổi tập nào.

**BR-30 — Gym DNA có ngưỡng dữ liệu tối thiểu**
≥ 20 cặp set cho phân tích nghỉ · ≥ 12 set mỗi nhóm cho phân tích giấc ngủ · ≥ 4 tuần cho xu hướng một bài. Dưới ngưỡng thì **ẩn hẳn phần đó**. Mọi kết quả là **tương quan**, kèm cỡ mẫu và câu nói rõ giới hạn.

**BR-29 — Nhắc hồi phục chỉ nêu dữ kiện**
"Đùi trước mới tập hôm qua", "Đêm qua ngủ 5h30" — **không bao giờ bảo người dùng nghỉ**. Mốc 48 giờ là ước lệ phổ biến, không phải lời khuyên y tế.

---

## Body — chỉ số cơ thể

**BR-06 — Ước tính calo đốt cả ngày**
`BMR × hệ số vận động + calo các buổi tập trong ngày`.
BMR (Mifflin-St Jeor): `10×kg + 6.25×cm − 5×tuổi + 5 (nam) / −161 (nữ)`.
Hệ số: 1.2 ít vận động · 1.35 vận động vừa · 1.5 vận động nhiều.
Calo buổi tập: phần tạ `MET 5 × kg × giờ`; cardio lấy calo đã ghi, không có thì `~1 kcal × kg × km`, không có km nữa thì `MET 7 × kg × giờ`.
**Sai số công bố cho người dùng: ±10%.**

**BR-08 — `DailyCalorie.caloriesOut` là calo BUỔI TẬP từ đồng hồ**
Không phải calo cả ngày. Có giá trị này thì nó thay phần buổi tập ước tính; phần cơ thể tiêu hao vẫn do app tính.

**BR-15 — BMI theo chuẩn châu Á**
`< 18.5` thiếu cân · `< 23` bình thường · `< 25` thừa cân · `≥ 25` béo phì.

**BR-16 — Màu của chỉ số thay đổi phụ thuộc mục tiêu**
Tăng cân là **tốt** khi mục tiêu tăng cơ, **xấu** khi mục tiêu giảm mỡ, **trung tính** với mục tiêu khác. Luôn kèm mũi tên ▲▼ và dấu, không dựa riêng vào màu.

**BR-17 — Ô để trống nghĩa là xoá**
Ghi chỉ số cơ thể: để trống ô nào thì xoá giá trị đó; xoá hết thì xoá luôn bản ghi của ngày.

**BR-18 — Không ghi dữ liệu cho ngày tương lai**
Ngày ghi chỉ số tối đa lùi 3 năm.

**BR-28 — Giấc ngủ**
`SleepLog.date` là ngày **THỨC DẬY**. Giờ lưu dạng `"HH:MM"`, `minutes` tính sẵn và xử lý được trường hợp qua nửa đêm. Phải điền **cả** giờ ngủ và giờ dậy, không chấp nhận một cái.

---

## Nutrition — dinh dưỡng

**BR-07 — Mục tiêu calo nạp**
`calo đốt + điều chỉnh`: tăng cơ +250 · tăng sức mạnh +200 · giảm mỡ −400 · sức bền và khoẻ tổng quát 0. Làm tròn tới 10 kcal.

**BR-21 — `FoodLog` chụp lại số liệu lúc ghi**
`kcal` và macro trong `FoodLog` là của **một khẩu phần**, tổng thực tế = số đó × `quantity`. Sửa `Food` sau này **không bao giờ** viết lại lịch sử đã ghi.

**BR-22 — `Food.userId = null` là món dùng chung**
Người dùng sửa món dùng chung → **tạo bản sao riêng** của họ, không đụng bản gốc.

**BR-23 — Kết quả AI không bao giờ tự lưu**
Ảnh món ăn → AI trả danh sách → **vào form cho người dùng sửa** → bấm ghi mới lưu. Món ghi theo đường này có `FoodLog.source = AI`. Món AI **không tạo bản ghi `Food`**; khẩu phần ghép vào tên, vd "Cơm tấm sườn (1 đĩa)".

**BR-24 — Mô tả của người dùng thắng ảnh**
Về nguyên liệu / cách chế biến: prompt dặn model **tin mô tả hơn ảnh** ("không bánh phở" → bỏ hẳn phần tinh bột đó). Về **khối lượng** thì dựa vào ảnh, trừ khi mô tả nói rõ.

**BR-32 — Gợi ý đạm 1.6 g/kg cân nặng**
Mục tiêu nước **2000 ml/ngày**. Cả hai là mốc tham khảo phổ biến, **không phải lời khuyên y tế**.

---

## Goals — mục tiêu

**BR-25 — Mục tiêu đo được**
3 loại `WEIGHT`, `LIFT`, `SESSIONS_PER_WEEK`. Hướng (tăng/giảm) **suy ra từ `startValue`**, nên một loại WEIGHT phục vụ cả tăng cân lẫn giảm cân. "Chậm tiến độ" = tỉ lệ hoàn thành < tỉ lệ thời gian đã trôi − 10%. `SESSIONS_PER_WEEK` không có hạn chót.

**BR-26 — Mỗi loại mục tiêu giữ 1 cái**
Không tạo được mục tiêu khi chưa có dữ liệu nền (vd đặt mục tiêu cân nặng mà chưa từng ghi cân).

---

## Phân quyền & UI

**BR-31 — Lỗi quyền hiển thị là "Không tìm thấy"**
Không bao giờ báo "không có quyền" — tránh để người dùng biết dữ liệu của người khác tồn tại.

**BR-33 — Thông báo thiếu thông tin phải nêu đúng thứ đang thiếu**
Không gộp thành một câu chung. Chỉ thiếu cân nặng → nút "Ghi cân" mở thẳng ô nhập cân; thiếu trường hồ sơ → nút "Điền hồ sơ".

---

## Kiểm tra chéo

| Rule | Test case bao phủ |
|---|---|
| BR-01, 04 | TC-WRK-01..15, TC-RST-01..08 |
| BR-02 | TC-AUT-09..11 |
| BR-10 | TC-AUT-12, 13, TC-PLN-02 |
| BR-12 | TC-WRK-12 |
| BR-13, 14 | TC-WRK-07, 08 |
| BR-17 | TC-WRK-15, TC-BOD-03, TC-CRS-06 |
| BR-18 | TC-NUT-10, TC-BOD-06, 07 |
| BR-21..24 | TC-NUT-03, 04, TC-AI-02..05 |
| BR-25, 26 | TC-PRG-04..09 |
| BR-27 | TC-WRK-14, 15 |
| BR-28 | TC-BOD-05 |
| BR-31 | TC-CRS-01, 02 |

Chi tiết test case ở `06-verification/test-cases/`.
