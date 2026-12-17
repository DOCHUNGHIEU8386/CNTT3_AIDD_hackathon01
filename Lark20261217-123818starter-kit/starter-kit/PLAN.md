# PLAN.md – Kế hoạch thực hiện PawCare Clinic

## Thứ tự thực hiện & Tiêu chí kiểm chứng

### Bước 0: Tài liệu quy trình & Git gốc
- **Công việc**: Khởi tạo Git tại `starter-kit/`, commit nguyên trạng starter-kit; tạo `AGENTS.md`, `SPEC.md`, `PLAN.md`.
- **Kiểm chứng**: `git log --oneline` có commit đầu là starter-kit nguyên bản; `git status` không theo dõi `.env`, `node_modules/`, `build/`, `.gradle/`.

### Bước 1: Chức năng 4.1 – Lọc theo tên và huỷ đơn
- **Backend**:
  - Sửa `StayService.listStays(status, petName)`: bắt `IllegalArgumentException` khi `StayStatus.valueOf` sai để ném `400`; lọc `petName` trim + lowercase contains.
  - Cập nhật `StayController.listStays` nhận `@RequestParam(required = false) String status, @RequestParam(required = false) String petName`.
  - Thêm `StayService.cancelStay(id)` và `POST /api/stays/{id}/cancel` (`404`, `409`, `200`).
- **Frontend**:
  - Cập nhật `staysApi.js`: `fetchStays({ status, petName })`, `cancelStay(id)`.
  - Cập nhật `App.jsx`: thêm ô nhập tìm tên thú cưng và nút `Huỷ`.
- **Kiểm chứng**:
  - `GET /api/stays?petName=%20milo%20` trả về đơn Milo.
  - `GET /api/stays?status=UNKNOWN` trả HTTP `400`.
  - `POST /api/stays/1/cancel` (hoặc đơn `BOOKED`) trả `200`, `status=CANCELLED`, dòng vẫn còn trong DB.
  - `POST /api/stays/4/cancel` (`CANCELLED`) và `POST /api/stays/5/cancel` (`COMPLETED`) trả `409`.
  - `POST /api/stays/999/cancel` trả `404`.

### Bước 2: Chức năng 4.2 – Đổi ngày nhận chuồng và lưu lịch sử
- **Backend & MySQL**:
  - Tạo entity `RescheduleLog` (bảng `reschedule_logs`) và `RescheduleLogRepository`.
  - Tạo `RescheduleStayRequest` DTO.
  - Thêm `StayService.rescheduleStay(id, newDate)` và `StayService.getRescheduleHistory(id)`.
  - Thêm `POST /api/stays/{id}/reschedule` và `GET /api/stays/{id}/reschedules` vào `StayController`.
- **Frontend**:
  - Cập nhật `staysApi.js`: `rescheduleStay(id, newDate)`, `fetchRescheduleHistory(id)`.
  - Cập nhật `App.jsx`: thêm nút `Đổi ngày` (form/inline modal nhập ngày mới) và nút/bảng xem lịch sử đổi lịch.
- **Kiểm chứng**:
  - Phí `0` (báo trước >= 3 ngày), phí `15%` (1–2 ngày), phí `30%` (0 ngày).
  - Đã qua ngày nhận chuồng -> `409`; quá 2 lần -> `409`; ngày mới sai/trước TODAY/trùng ngày cũ -> `400`.
  - Đủ 4 đơn `SMALL` ở `2026-12-26` -> `SMALL` bị `409`, `LARGE` đổi vào `2026-12-26` vẫn thành công.
  - Kiểm tra bảng `reschedule_logs` trong MySQL và tải lại trang React vẫn xem được lịch sử.

### Bước 3: Chức năng 4.3 – Hoàn tất đơn và báo cáo theo ngày
- **Backend**:
  - Thêm `CompleteStayRequest` DTO.
  - Thêm `StayService.completeStay(id, request)` và `POST /api/stays/{id}/complete`.
  - Thêm `StayRepository` query cho `completedDate` & `status` (hoặc `findByCheckInDateAndStatus` / `findByCompletedDateAndStatus`).
  - Tạo `ReportController` (`GET /api/reports/daily?date=YYYY-MM-DD`) và `StayService.getDailyReport(rawDate)`.
- **Frontend**:
  - Cập nhật `staysApi.js`: `completeStay(id, loyaltyCode)`, `fetchDailyReport(date)`.
  - Cập nhật `App.jsx`: thêm nút `Hoàn tất` (có ô nhập `loyaltyCode`), hiển thị giảm giá/thực thu, thêm thẻ `Báo cáo theo ngày`.
- **Kiểm chứng**:
  - `PAW10` giảm 10% (`nights >= 2`), chạm trần `100.000`, không mã -> `discount = 0`.
  - Mã sai hoặc `PAW10` cho đơn 1 đêm -> `400`; chưa tới ngày nhận chuồng -> `409`.
  - Sau `COMPLETED`, gọi `cancel` hoặc `reschedule` -> `409`.
  - `GET /api/reports/daily?date=2026-12-19` trả đúng công suất và 4 số tiền; thiếu/sai ngày -> `400`.

### Bước 4: Phản biện, kiểm thử tổng thể & hoàn thiện `submission.md`
- Phân tích 3 lỗi trong `sample-agent.diff` vào bảng mục 5 của `submission.md`.
- Chạy `gradlew.bat test` / `bootRun`, `npm run build`, kiểm thử các API và giao diện thực tế.
- Ghi kết quả thật vào `submission.md` (ghi rõ `CHƯA KIỂM THỬ` nếu ca nào chưa chạy được).
