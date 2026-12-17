# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 01
- **Họ và tên:** (Điền họ và tên của bạn)
- **Lớp:** (Điền lớp của bạn)
- **Link repository GitHub:** (Điền link repo GitHub của bạn)
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** (Chạy `java -version` và `node -v` để điền)

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

```text
AGENTS.md
SPEC.md
PLAN.md
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Lọc theo tên, huỷ đơn)

**Trạng thái:** `CHƯA KIỂM THỬ` (do môi trường thực thi không được cấp quyền chạy lệnh shell/API). Bạn vui lòng chạy Backend, Frontend và thực thi các lệnh dưới đây trong PowerShell rồi dán kết quả thực tế vào đây:

```powershell
# 1. Lọc theo tên có khoảng trắng & không phân biệt hoa thường
curl.exe -i "http://localhost:8080/api/stays?petName=%20%20milo%20%20"

# 2. Kết hợp lọc tên và status
curl.exe -i "http://localhost:8080/api/stays?status=BOOKED&petName=b"

# 3. Trạng thái lọc không hợp lệ -> 400
curl.exe -i "http://localhost:8080/api/stays?status=UNKNOWN"

# 4. Huỷ đơn BOOKED (id=1) -> 200
curl.exe -i -X POST "http://localhost:8080/api/stays/1/cancel"

# 5. Huỷ đơn đã CANCELLED (id=4) hoặc COMPLETED (id=5) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/4/cancel"
curl.exe -i -X POST "http://localhost:8080/api/stays/5/cancel"

# 6. Huỷ đơn không tồn tại -> 404
curl.exe -i -X POST "http://localhost:8080/api/stays/999/cancel"
```

```text
CHƯA KIỂM THỬ - Dán kết quả chạy thật của bạn tại đây.
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

**Trạng thái:** `CHƯA KIỂM THỬ` (bạn vui lòng nạp lại `init.sql` hoặc dùng dữ liệu mẫu và chạy các lệnh dưới đây):

```powershell
# 1. Phí 0 (id=2 Bong, checkInDate=2026-12-22 -> đổi sang 2026-12-29? Lưu ý: TODAY=2026-12-20, dùng id=1 Milo 2026-12-25, daysBefore=5 -> phí 0)
curl.exe -i -X POST "http://localhost:8080/api/stays/1/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-29\"}'

# 2. Phí 15% (id=15 Lu, checkInDate=2026-12-21, daysBefore=1, totalPrice=400000 -> fee=60000)
curl.exe -i -X POST "http://localhost:8080/api/stays/15/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-29\"}'

# 3. Phí 30% (id=3 Lucky LARGE, checkInDate=2026-12-20, daysBefore=0, totalPrice=500000 -> fee=150000)
# Đồng thời kiểm chứng sức chứa tách riêng SMALL/LARGE: ngày 2026-12-26 đã có 4 đơn SMALL (id 6-9) nhưng LARGE vẫn còn trống -> thành công 200
curl.exe -i -X POST "http://localhost:8080/api/stays/3/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-26\"}'

# 4. Đổi đơn SMALL vào ngày 2026-12-26 đã đủ 4 đơn SMALL (id=11 Mun) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/11/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-26\"}'

# 5. Đổi quá 2 lần (id=10 Tom đã đổi 2 lần) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/10/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-29\"}'

# 6. Ngày mới sai (2026-02-31) -> 400
curl.exe -i -X POST "http://localhost:8080/api/stays/11/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-02-31\"}'

# 7. Đơn đã qua ngày nhận chuồng (id=12 Gau, checkInDate=2026-12-18 < TODAY) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/12/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-29\"}'

# 8. Xem lịch sử đổi lịch của đơn id=15
curl.exe -i "http://localhost:8080/api/stays/15/reschedules"
```

```text
CHƯA KIỂM THỬ - Dán kết quả chạy thật của bạn tại đây.
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Hoàn tất đơn và báo cáo)

**Trạng thái:** `CHƯA KIỂM THỬ` (chạy các lệnh sau và dán kết quả thực tế):

```powershell
# 1. Hoàn tất có PAW10 chạm trần 100.000 (id=14 Rex, nights=5, totalPrice=1250000 -> discount=100000, finalAmount=1150000)
curl.exe -i -X POST "http://localhost:8080/api/stays/14/complete" -H "Content-Type: application/json" -d '{\"loyaltyCode\":\"PAW10\"}'

# 2. Hoàn tất có PAW10 không chạm trần (id=16 Pi, nights=2, totalPrice=400000, totalFee=60000 -> discount=40000, finalAmount=420000)
curl.exe -i -X POST "http://localhost:8080/api/stays/16/complete" -H "Content-Type: application/json" -d '{\"loyaltyCode\":\"PAW10\"}'

# 3. Hoàn tất không nhập mã (id=12 Gau, totalPrice=750000 -> discount=0, finalAmount=750000)
curl.exe -i -X POST "http://localhost:8080/api/stays/12/complete" -H "Content-Type: application/json" -d '{}'

# 4. PAW10 cho đơn 1 đêm (id=13 Coco, nights=1) hoặc mã sai -> 400
curl.exe -i -X POST "http://localhost:8080/api/stays/13/complete" -H "Content-Type: application/json" -d '{\"loyaltyCode\":\"PAW10\"}'
curl.exe -i -X POST "http://localhost:8080/api/stays/13/complete" -H "Content-Type: application/json" -d '{\"loyaltyCode\":\"INVALID\"}'

# 5. Đơn chưa tới ngày nhận chuồng (id=17 Ben, 2026-12-30 > TODAY) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/17/complete" -H "Content-Type: application/json" -d '{}'

# 6. Đổi lịch hoặc huỷ sau khi COMPLETED (id=14) -> 409
curl.exe -i -X POST "http://localhost:8080/api/stays/14/cancel"
curl.exe -i -X POST "http://localhost:8080/api/stays/14/reschedule" -H "Content-Type: application/json" -d '{\"newDate\":\"2026-12-29\"}'

# 7. Báo cáo theo ngày (2026-12-19 và 2026-12-20)
curl.exe -i "http://localhost:8080/api/reports/daily?date=2026-12-19"
curl.exe -i "http://localhost:8080/api/reports/daily?date=2026-12-20"

# 8. Báo cáo thiếu ngày -> 400
curl.exe -i "http://localhost:8080/api/reports/daily"
```

```text
CHƯA KIỂM THỬ - Dán kết quả chạy thật của bạn tại đây.
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | Trong `StayService.cancelStay`: xoá kiểm tra `if (stay.getStatus() != StayStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled"); }` | Cho phép huỷ cả đơn đã `COMPLETED` hoặc đã `CANCELLED` (trả `200` và ghi đè `status = CANCELLED` thay vì trả `409`). **Ví dụ:** Gọi huỷ đơn `id=5` (Max, đang `COMPLETED` ngày `2026-12-17`, thực thu `500.000`) hoặc `id=4` (Kiki, đang `CANCELLED`) đều bị chuyển thành `CANCELLED`, làm mất trạng thái hoàn tất và sai lệch báo cáo doanh thu. | Giữ lại đoạn kiểm tra `if (stay.getStatus() != StayStatus.BOOKED)` và ném `ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled")` trước khi cập nhật `status`. |
| 2 | Trong `StayService.rescheduleStay`: `long daysBefore = ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate);` | Tính số ngày báo trước từ ngày nhận chuồng cũ đến ngày mới thay vì từ `TODAY` đến ngày nhận chuồng cũ, dẫn đến tính sai phí đổi lịch và bỏ lọt đơn đã quá hạn. **Ví dụ:** (a) Đơn `id=16` (Pi, ngày nhận `2026-12-17 < TODAY=2026-12-20`) nếu đổi sang `2026-12-25` ra `daysBefore = 8` nên vẫn đổi được với phí `0` thay vì bị chặn `409`; (b) Đơn `id=3` (Lucky, ngày nhận `2026-12-20 == TODAY`) đáng lẽ `daysBefore = 0` phải chịu phí `30%` (`150.000`), nhưng nếu đổi sang `2026-12-25` lại ra `daysBefore = 5` nên phí bị tính thành `0`. | Đổi thành `long daysBefore = ChronoUnit.DAYS.between(today, stay.getCheckInDate());`. |
| 3 | Trong `StayRepository` & `StayService.rescheduleStay`: `long usedCapacity = stayRepository.countByCheckInDateAndStatus(newDate, StayStatus.BOOKED);` | Đếm chung tất cả đơn `BOOKED` của ngày mới mà không tách theo `kennelType` (`SMALL` / `LARGE`), làm gộp sức chứa hai loại chuồng thành 4 thay vì 4 chỗ mỗi loại. **Ví dụ:** Ngày `2026-12-26` đã có 4 đơn `SMALL` (`id=6..9`: Su, Bi, Na, Xoai) và 0 đơn `LARGE`. Nếu đổi đơn `id=3` (Lucky, chuồng `LARGE`) sang `2026-12-26`, hàm đếm trả về `4` và chặn `409` dù chuồng `LARGE` ngày `2026-12-26` vẫn còn trống `4/4` chỗ. | Dùng `stayRepository.countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), StayStatus.BOOKED)` để kiểm tra sức chứa riêng theo loại chuồng của đơn, và bỏ phương thức `countByCheckInDateAndStatus`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

**Trạng thái:** `CHƯA KIỂM THỬ` (chạy các lệnh sau tại `starter-kit/` và `frontend/` rồi dán kết quả vào đây):

```text
git log --oneline
git diff --stat <commit-dau> HEAD
git status
npm --prefix pawcare-clinic/frontend run build
```

**Nhận xét phạm vi sửa:** Các thay đổi chỉ tập trung vào Backend (`model/RescheduleLog.java`, `repository/RescheduleLogRepository.java`, `repository/StayRepository.java`, `dto/RescheduleStayRequest.java`, `dto/CompleteStayRequest.java`, `service/StayService.java`, `controller/StayController.java`, `controller/ReportController.java`), Frontend (`frontend/src/api/staysApi.js`, `frontend/src/App.jsx`, `frontend/src/styles.css`), 3 tài liệu quy trình (`AGENTS.md`, `SPEC.md`, `PLAN.md`) và `submission.md`. Không chỉnh sửa `sample-agent.diff`, `database/init.sql`, `PAWCARE_TODAY=2026-12-20`, hay thêm thư viện ngoài.
