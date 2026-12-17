# AGENTS.md – Quy ước dự án PawCare Clinic

## 1. Công nghệ & Kiến trúc
- **Backend**: Java 17, Spring Boot 3.3.5, Spring Data JPA, MySQL 8 (`mysql-connector-j`), Gradle Wrapper (`backend/gradlew.bat`), cổng `8080`.
- **Frontend**: React 18.3.1, Vite 5.4.10, cổng `5173` (proxy `/api` sang `http://localhost:8080`).
- **Database**: MySQL `pawcare_db`, khởi tạo từ `pawcare-clinic/database/init.sql`, cấu hình `spring.jpa.hibernate.ddl-auto=update`.
- **Không tự ý thêm thư viện ngoài** trừ khi thật sự cần thiết. Giữ nguyên cấu trúc package hiện tại (`config`, `controller`, `dto`, `exception`, `model`, `repository`, `service`).

## 2. Quy tắc bất biến
- **Ngày hệ thống (`TODAY`)**: Đọc từ `pawcare.today` (`PAWCARE_TODAY=2026-12-20` trong `.env`). Tuyệt đối **không** dùng `LocalDate.now()`, luôn dùng `stayService.getToday()`.
- **Không sửa các tệp gốc bị cấm**:
  - Không sửa `sample-agent.diff`.
  - Không sửa `pawcare-clinic/database/init.sql`.
  - Không sửa `PAWCARE_TODAY=2026-12-20`.
- **Tương thích `init.sql` gốc**: Khi giảng viên chạy lại `database/init.sql` (xoá toàn bộ `pawcare_db` và chỉ tạo bảng `stays`), Backend phải tự khởi động được bình thường. Do đó mọi bảng mới (như lịch sử đổi lịch) bắt buộc khai báo bằng JPA `@Entity` để `ddl-auto=update` tự tạo.

## 3. Quy ước đặt tên & Mã nguồn
- Mọi tên tệp, lớp, biến, hàm, bảng, cột mới viết bằng **tiếng Anh có nghĩa** (`RescheduleLog`, `reschedule_logs`, `RescheduleStayRequest`, `CompleteStayRequest`, `DailyReportResponse`).
- Giữ code đơn giản, rõ ràng, đúng nghiệp vụ, không over-engineering.
- Không phá vỡ hành vi hiện tại của `GET /api/health`, `GET /api/stays`, `POST /api/stays`.

## 4. Quy ước API & Xử lý lỗi
- Định dạng lỗi thống nhất: JSON `{ "error": "<message>" }` thông qua `ApiException` và `GlobalExceptionHandler`.
- Mã HTTP chuẩn:
  - `200 OK`: Truy vấn hoặc cập nhật (`cancel`, `reschedule`, `complete`) thành công.
  - `201 Created`: Tạo đơn mới thành công.
  - `400 Bad Request`: Dữ liệu đầu vào sai (ngày sai định dạng/không có thật, `newDate` trước `TODAY` hoặc trùng ngày cũ, `status` lọc không hợp lệ, mã ưu đãi sai hoặc `PAW10` cho đơn 1 đêm, thiếu/sai ngày báo cáo).
  - `404 Not Found`: Không tìm thấy đơn theo `id`.
  - `409 Conflict`: Vi phạm trạng thái hoặc quy tắc nghiệp vụ (huỷ/đổi lịch/hoàn tất đơn không ở trạng thái `BOOKED`, đổi lịch quá 2 lần, đã qua ngày nhận chuồng khi đổi lịch, chưa tới ngày nhận chuồng khi hoàn tất, hết sức chứa 4 đơn `BOOKED` cùng loại chuồng và ngày).
- **CORS**: `CorsConfig` cho phép `GET, POST, PUT, DELETE, OPTIONS` (không có `PATCH`). Dùng `POST` cho các action `/cancel`, `/reschedule`, `/complete`.
- **Làm tròn tiền**: Dùng `Math.round((double) totalPrice * rate)` (tránh chia nguyên `15 / 100 = 0`).

## 5. Quy ước Kiểm thử & Git
- Mọi bằng chứng trong `submission.md` phải từ kết quả chạy thật (`gradlew.bat`, `curl.exe`, `npm run build`, trình duyệt). Tuyệt đối không bịa kết quả.
- Khởi tạo Git tại `starter-kit/`, commit đầu tiên là `starter-kit` nguyên bản chưa sửa.
- Không commit `.env`, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
- Không push GitHub tự động.
