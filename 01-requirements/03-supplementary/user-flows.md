# User Flows — Gym Tracker

---

## UF-01 — Người mới: đăng ký → onboarding → chọn plan

```mermaid
flowchart TD
    Start([Mở app lần đầu]) --> Login[/login]
    Login --> Tab{Chọn tab?}
    Tab -- Đăng nhập --> Signin[Nhập email + mật khẩu]
    Tab -- Đăng ký --> Signup[Nhập email + mật khẩu]

    Signin --> Auth{Supabase OK?}
    Auth -- Không --> ShowErr1[Lỗi VI: 'Email hoặc mật khẩu không đúng']
    ShowErr1 --> Signin
    Auth -- Có --> Ensure[ensureUserRecord: tạo User nếu chưa có]

    Signup --> Check{Supabase OK?}
    Check -- Không --> ShowErr2[Lỗi VI từ Supabase]
    ShowErr2 --> Signup
    Check -- Có --> Ensure

    Ensure --> Onb{User.onboardingDone?}
    Onb -- Có --> Home[/]
    Onb -- Không --> Step1[/onboarding - Bước 1: Level]

    Step1 --> Step2[Bước 2: Goal]
    Step2 --> Step3[Bước 3: Equipment]
    Step3 --> Step4[Bước 4: Days + Minutes]
    Step4 --> Save[saveProfile: ghi User]
    Save --> Match[lib/plan-match: hard-filter + chấm điểm BR-02]
    Match --> Top3[Hiện 3 plan điểm cao nhất kèm lý do]

    Top3 --> Choice{Chọn?}
    Choice -- 1 plan --> Clone[choosePlan: clone template thành WorkoutPlan]
    Choice -- Xem thêm --> Templates[/templates - toàn bộ 9 plan]
    Templates --> Clone

    Clone --> Deactivate[Tắt active plan cũ (nếu có) - BR-10]
    Deactivate --> Home
```

---

## UF-02 — Một buổi tập

```mermaid
flowchart TD
    Home[/] --> Check{Hôm nay có buổi?}
    Check -- Nghỉ --> Rest[Hiện 'Ngày nghỉ']
    Check -- Đang dở --> Resume[Nút 'Tiếp tục']
    Check -- Chưa bắt đầu --> StartBtn[Nút 'Bắt đầu buổi']
    Check -- Đã xong --> Done[Nút 'Đã hoàn thành']

    StartBtn --> Start[startSession: tạo WorkoutSession]
    Start --> Logger[/session/:id]
    Resume --> Logger

    Logger --> Pick{Chọn bài}
    Pick --> Kind{ExerciseKind?}
    Kind -- STRENGTH --> Strength[Nhập kg + reps + RPE]
    Kind -- CARDIO --> Cardio[Nhập duration + distance + HR + incline/resistance]
    Kind -- STATIC --> Static[Nhập duration]

    Strength --> Validate{0-500kg, 0-200reps, 1-10 RPE?}
    Validate -- Sai --> ErrInput[Lỗi VI dưới ô]
    ErrInput --> Strength
    Validate -- Đúng --> LogSet[logSet: insert SessionSet]

    Cardio --> LogSet
    Static --> LogSet

    LogSet --> PR{Mức tạ > mọi buổi trước? BR-04}
    PR -- Có --> Toast[Toast 'New PR!']
    PR -- Không --> Timer
    Toast --> Timer[Đồng hồ nghỉ chạy BR-01 3-tier]

    Timer --> Action{User action?}
    Action -- Hết giờ --> Beep[Bíp + rung + notification]
    Action -- Skip --> Record
    Action -- +15/-15 --> Timer

    Beep --> Record[recordRest: UPDATE SessionSet.restSec]
    Record --> More{Còn bài?}
    More -- Có --> Pick
    More -- Không --> Finish[Tap 'Kết thúc']

    Finish --> Empty{Có set nào?}
    Empty -- Không --> Delete[BR-12: DELETE session]
    Empty -- Có --> SetEnd[finishSession: UPDATE endedAt]
    Delete --> Home
    SetEnd --> Summary[/session/:id - chế độ xem lại]
```

---

## UF-03 — Sửa plan

```mermaid
flowchart TD
    Plan[/plan - 7 ngày trong tuần] --> PickDay[Chọn 1 ngày]
    PickDay --> DayEdit[/plan/day/:dow]

    DayEdit --> Action{Thao tác?}
    Action -- Đổi nhãn/nhóm cơ --> UpdateDay[updateDay]
    Action -- Bật/tắt ngày nghỉ --> UpdateDay
    Action -- Thêm bài --> AddExercise[addExercise]
    Action -- Sửa set/rep/nghỉ --> UpdateExercise[updateExercise]
    Action -- Xoá bài --> RemoveExercise[removeExercise]
    Action -- Đổi thứ tự --> MoveExercise[moveExercise: cập nhật orderIdx]

    AddExercise --> Defaults[BR-09: default theo ExerciseKind]
    UpdateDay --> Save[Ghi DB]
    UpdateExercise --> Save
    RemoveExercise --> Save
    MoveExercise --> Save
    Defaults --> Save

    Save --> Reload[Reload /plan/day/:dow]
```

---

## UF-04 — Ghi chỉ số cơ thể

```mermaid
flowchart TD
    Me[/me - Trang 'Tôi'] --> Open[Mở bottom sheet qua ?log=YYYY-MM-DD]
    Open --> Pick[Chọn ngày]
    Pick --> Load[Đọc BodyMetric + DailyCalorie + SleepLog]

    Load --> Form[Hiện form 3 nhóm:<br/>Cân nặng + số đo<br/>Calo đồng hồ<br/>Giấc ngủ]

    Form --> Input{Nhập}
    Input --> Comma[Parse dấu phẩy thập phân 4,5 -> 4.5]
    Comma --> Validate{Trong khoảng hợp lệ? BR-18: ngày today..-3 năm}

    Validate -- Sai --> Err[Lỗi VI dưới ô]
    Err --> Input

    Validate -- Đúng --> Save[saveBodyEntry: transaction 3 bảng]

    Save --> Logic{Trường nào có?}
    Logic -- Body có --> UpsertBody[UPSERT BodyMetric]
    Logic -- Body trống hết --> DeleteBody[DELETE BodyMetric - BR-17]
    Logic -- caloriesOut có --> UpsertCal[UPSERT DailyCalorie]
    Logic -- caloriesOut trống --> DeleteCal[DELETE DailyCalorie - BR-17]
    Logic -- bedTime+wakeTime --> UpsertSleep[UPSERT SleepLog ngày WAKE - BR-28]
    Logic -- Sleep trống --> DeleteSleep[DELETE SleepLog - BR-17]

    UpsertBody --> Toast[Toast 'Đã lưu']
    DeleteBody --> Toast
    UpsertCal --> Toast
    DeleteCal --> Toast
    UpsertSleep --> Toast
    DeleteSleep --> Toast
    Toast --> Refresh[Reload chart xu hướng /me]
```

---

## UF-05 — Ghi bữa ăn

```mermaid
flowchart TD
    Nut[/nutrition] --> PickDate[Chọn ngày - không cho tương lai]
    PickDate --> Totals[Hiện tổng ngày: kcal đã ăn / mục tiêu]
    Totals --> PickMeal[Chọn bữa: Sáng/Trưa/Tối/Ăn vặt]
    PickMeal --> Sheet[Bottom sheet 'Thêm món']

    Sheet --> Method{Cách thêm?}

    Method -- Tìm món --> Search[Gõ từ khoá]
    Search --> Filter[Lọc client: nameViAscii, không dấu vẫn ra]
    Filter --> List[Hiện danh sách]
    List --> Pick[Chọn món]
    Pick --> Qty[Nhập quantity]

    Method -- Tự nhập --> Manual[Form: tên + kcal + macros + servingLabel]
    Manual --> Create[Tạo Food userId=me, source=USER]
    Create --> Qty

    Method -- Chụp ảnh --> CheckKey{ANTHROPIC_API_KEY?}
    CheckKey -- Không --> Hide[Ẩn nút chụp ảnh - AC-16]
    Hide --> Method
    CheckKey -- Có --> Photo[Chụp/chọn ảnh]
    Photo --> Resize[Resize client 1024px JPEG - Server Action 1MB limit]
    Resize --> Desc[Nhập mô tả: 'Phở bò, không giá']
    Desc --> Vision[estimatePhoto -> Claude Vision]
    Vision --> Result[AI trả list món + servings + macros]
    Result --> Form[Form sửa - BR-23: AI không tự lưu]
    Form --> Confirm{User xác nhận?}
    Confirm -- Không --> Form
    Confirm -- Có --> LogAI[logAiFoods: INSERT FoodLog source=AI, foodId=null - BR-23]

    Qty --> Log[logFood: INSERT FoodLog với kcal+macros CHỤP LẠI - BR-21]

    LogAI --> Back[Quay về /nutrition, refresh totals]
    Log --> Back

    Nut --> Water[Thẻ nước: nút +200/+330/+500 ml]
    Water --> SaveWater[saveWater: UPSERT DailyCalorie.waterMl]
    SaveWater --> Back
```

---

## UF-06 — Xem tiến độ + Gym DNA

```mermaid
flowchart TD
    Prog[/progress] --> PickRange[Chọn khoảng: 4 tuần / 12 tuần / tất cả]
    PickRange --> Load[Query SessionSet trong khoảng]

    Load --> Views[Hiện 3 view:<br/>Khối lượng/tuần (biểu đồ cột)<br/>1RM từng bài (BR-03)<br/>Danh sách PR mới (BR-04)]

    Views --> Click{Click?}
    Click -- 1 bài --> Detail[/progress/:slug - chart 1RM theo thời gian]
    Click -- Gym DNA --> DNA[/progress/dna]

    DNA --> Check{Đủ dữ liệu? BR-30}
    Check -- Dưới ngưỡng --> HideSection[Ẩn hẳn phần đó]
    Check -- Đủ --> Analyze[3 phân tích tương quan trên 12 tuần]
    HideSection --> Show
    Analyze --> Show[Hiện: xu hướng bài, nghỉ vs rep, ngủ vs RPE]
    Show --> Caveat[Mỗi phần có cỡ mẫu + câu 'không kết luận được gì']
```

---

## UF-07 — Đặt mục tiêu

```mermaid
flowchart TD
    Prog[/progress] --> New[Tap 'Thêm mục tiêu']
    New --> Kind{Loại?}

    Kind -- WEIGHT --> W[Nhập value đích + startValue + deadline]
    Kind -- LIFT --> L[Chọn exercise + value đích + startValue + deadline]
    Kind -- SESSIONS_PER_WEEK --> S[Nhập value đích - KHÔNG có deadline BR-25]

    W --> CheckExists{Đã có target WEIGHT active?}
    L --> CheckExistsL{Đã có target LIFT active cho bài này?}
    S --> CheckExistsS{Đã có target SESSIONS active?}

    CheckExists -- Có --> Confirm[Modal 'Thay target cũ?' - BR-26]
    CheckExistsL -- Có --> Confirm
    CheckExistsS -- Có --> Confirm

    Confirm -- Đồng ý --> Deactivate[Đặt target cũ achievedAt=now]
    Confirm -- Huỷ --> Cancel[Đóng, không ghi]
    Deactivate --> Create
    CheckExists -- Không --> BaseData{Có dữ liệu nền?}
    CheckExistsL -- Không --> BaseData
    CheckExistsS -- Không --> BaseData

    BaseData -- Không --> BlockCreate[Chặn: 'Cần ghi X trước' - BR-26]
    BaseData -- Có --> Create[createTarget: INSERT Target]

    Create --> Progress[Hiện trên /progress với thanh tiến độ]
    Progress --> Status{Cập nhật trạng thái liên tục}
    Status --> Done{Direction đạt?}
    Done -- Có --> Achieved[achievedAt=now, badge 'Đã đạt']
    Done -- Chưa --> Compare{% hoàn thành vs % thời gian}
    Compare -- '>= thời gian - 10%' --> OnTrack[Trạng thái: Đúng tiến độ]
    Compare -- '< thời gian - 10%' --> Behind[Trạng thái: Chậm tiến độ - BR-25]
```

---

## Ánh xạ flow → test case

| Flow | Test case bao phủ |
|---|---|
| UF-01 | TC-AUT-01..13 |
| UF-02 | TC-WRK-01..15, TC-RST-01..08 |
| UF-03 | TC-PLN-03..06 |
| UF-04 | TC-BOD-01..09 |
| UF-05 | TC-NUT-01..11, TC-AI-01..06 |
| UF-06 | TC-PRG-01..03 |
| UF-07 | TC-PRG-04..09 |

Chi tiết ở `06-verification/test-cases/`.
