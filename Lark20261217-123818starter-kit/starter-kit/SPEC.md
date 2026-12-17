# SPEC.md – Đặc tả nghiệp vụ PawCare Clinic

## 1. Quy ước nền hệ thống
- `TODAY = 2026-12-20` (đọc từ `PAWCARE_TODAY`).
- Giá chuồng: `SMALL = 200.000 VND/đêm`, `LARGE = 250.000 VND/đêm`.
- Sức chứa: tối đa **4** đơn `BOOKED` cho mỗi loại chuồng (`SMALL` và `LARGE` đếm riêng) trong cùng một ngày `check_in_date`.

---

## 2. Đặc tả chức năng

### 4.1. Lọc theo tên và huỷ đơn
1. **Lọc danh sách đơn `GET /api/stays?status=&petName=`**
   - `status` (tùy chọn): nếu rỗng/không truyền -> lấy tất cả; nếu khác `BOOKED | CANCELLED | COMPLETED` -> `400 Bad Request`.
   - `petName` (tùy chọn): trim khoảng trắng hai đầu; nếu khác rỗng -> lọc gần đúng không phân biệt chữ hoa/thường (`pet.getPetName().toLowerCase().contains(trimmed.toLowerCase())`).
   - Kết hợp đồng thời `status` và `petName`, giữ nguyên thứ tự `id` tăng dần.
   - Response `200`: `{ "stays": [...] }`.
2. **Huỷ đơn `POST /api/stays/{id}/cancel`**
   - Không tìm thấy `id` -> `404`.
   - Trạng thái hiện tại là `CANCELLED` hoặc `COMPLETED` -> `409`.
   - Chỉ đơn `BOOKED` mới huỷ được: đổi `status = CANCELLED`, **không xoá dòng** trong MySQL.
   - Response `200`: `{ "stay": { ... } }`.
3. **Giao diện React**:
   - Thêm ô nhập tìm tên thú cưng cạnh ô chọn `status`, dùng chung nút `Lọc` (hoặc lọc trực tiếp khi bấm).
   - Thêm nút `Huỷ` cho từng đơn trên bảng.

### 4.2. Đổi ngày nhận chuồng có tính phí và lưu lịch sử
1. **Đổi lịch `POST /api/stays/{id}/reschedule`**
   - Body: `{ "newDate": "YYYY-MM-DD" }`.
   - Kiểm tra `id`: không tồn tại -> `404`.
   - Kiểm tra trạng thái: không phải `BOOKED` -> `409`.
   - Kiểm tra `newDate`: đúng định dạng `YYYY-MM-DD` và là ngày lịch hợp lệ (`parseStrictDate`), khác `stay.checkInDate`, và `!newDate.isBefore(TODAY)` -> sai trả `400`.
   - Kiểm tra số lần đổi: `rescheduleCount >= 2` -> `409`.
   - Tính `daysBefore = ChronoUnit.DAYS.between(TODAY, stay.getCheckInDate())`:
     - `daysBefore < 0` (đã qua ngày nhận chuồng cũ) -> `409`.
     - `daysBefore == 0` -> `fee = Math.round(totalPrice * 0.30)`.
     - `daysBefore == 1 || daysBefore == 2` -> `fee = Math.round(totalPrice * 0.15)`.
     - `daysBefore >= 3` -> `fee = 0`.
   - Kiểm tra sức chứa ngày mới: `countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), BOOKED) >= 4` -> `409`.
   - Cập nhật `stay`: `checkInDate = newDate`, `rescheduleCount += 1`, `totalFee += fee`.
   - Lưu bản ghi vào bảng `reschedule_logs` (`stay_id`, `old_date`, `new_date`, `days_before`, `fee`, `created_at = TODAY`).
   - Response `200`: `{ "stay": ..., "fee": <int>, "history": [...] }` (danh sách lịch sử sắp xếp tăng dần theo `id`).
2. **Xem lịch sử `GET /api/stays/{id}/reschedules`**
   - Không tìm thấy `id` -> `404`.
   - Response `200`: `{ "stayId": id, "history": [...] }`.
3. **Giao diện React**:
   - Nút `Đổi ngày` cho đơn (cho phép nhập `newDate` và xác nhận).
   - Nút/khu vực `Lịch sử` để xem danh sách các lần đổi lịch của từng đơn (tải lại trang vẫn còn dữ liệu từ MySQL).

### 4.3. Hoàn tất đơn (có mã ưu đãi) và báo cáo theo ngày
1. **Hoàn tất đơn `POST /api/stays/{id}/complete`**
   - Body (tùy chọn): `{ "loyaltyCode": "..." }`.
   - Không tìm thấy `id` -> `404`.
   - Trạng thái không phải `BOOKED` -> `409`.
   - Chưa tới ngày nhận chuồng (`stay.getCheckInDate().isAfter(TODAY)`) -> `409`.
   - Xử lý `loyaltyCode`:
     - Null hoặc blank -> `discount = 0`.
     - Trim hai đầu; nếu bằng `"PAW10"`:
       - Nếu `nights < 2` -> `400`.
       - Nếu `nights >= 2` -> `discount = (int) Math.min(100000L, Math.round(totalPrice * 0.10))`.
     - Mã khác `"PAW10"` -> `400`.
   - Tính `finalAmount = totalPrice + totalFee - discount`.
   - Cập nhật `discount`, `finalAmount`, `status = COMPLETED`, `completedDate = TODAY`.
   - Response `200`: `{ "stay": ... }`.
   - Đơn sau khi `COMPLETED` không thể huỷ hay đổi lịch (`409`).
2. **Báo cáo theo ngày `GET /api/reports/daily?date=YYYY-MM-DD`**
   - Thiếu `date` hoặc `date` không đúng `YYYY-MM-DD` / không phải ngày hợp lệ -> `400`.
   - Công suất ngày `D` (đếm các đơn `BOOKED` có `checkInDate == D`):
     - `smallBooked`, `smallAvailable = 4 - smallBooked`
     - `largeBooked`, `largeAvailable = 4 - largeBooked`
   - Doanh thu ngày `D` (từ các đơn `COMPLETED` có `completedDate == D`):
     - `completedCount`
     - `totalPrice`, `totalFee`, `totalDiscount`, `totalFinalAmount`
   - Response `200`: `{ "date": D, "capacity": { ... }, "revenue": { ... } }`.
3. **Giao diện React**:
   - Nút `Hoàn tất` cho đơn (cho phép nhập mã ưu đãi tùy chọn).
   - Khu vực `Báo cáo theo ngày` (chọn ngày `D`, mặc định `TODAY`, hiển thị công suất `SMALL`/`LARGE` kèm chỗ trống và 5 chỉ số doanh thu).

---

## 3. Trường hợp biên (Edge Cases)
1. `GET /api/stays?petName=%20%20milo%20%20` -> vẫn tìm thấy đơn `Milo` (`id=1`).
2. `GET /api/stays?status=UNKNOWN` -> `400` (`{ "error": "..." }`), không trả `500`.
3. Đổi lịch với `newDate = 2026-02-31` hoặc `2026-12-19` (trước `TODAY`) hoặc trùng `checkInDate` hiện tại -> `400`.
4. Đổi lịch đơn đã qua ngày nhận chuồng (`id=12`, `Gau`, `2026-12-18 < TODAY`) -> `409`.
5. Đổi lịch đúng ngày nhận chuồng (`id=3`, `Lucky`, `2026-12-20 == TODAY`, `daysBefore = 0`) -> phí `30%` của `500.000 = 150.000`.
6. Đổi lịch trước 1–2 ngày (`id=15`, `Lu`, `2026-12-21`, `daysBefore = 1`; `id=2`, `Bong`, `2026-12-22`, `daysBefore = 2`) -> phí `15%`.
7. Đổi lịch trước >= 3 ngày (`id=1`, `Milo`, `2026-12-25`, `daysBefore = 5`) -> phí `0`.
8. Đổi lịch sang ngày `2026-12-26`: ngày này đã có 4 đơn `SMALL` (`Su, Bi, Na, Xoai`), nên đơn `SMALL` đổi sang -> `409`, nhưng đơn `LARGE` đổi sang `2026-12-26` -> thành công (`SMALL` và `LARGE` đếm riêng).
9. Đơn `id=10` (`Tom`) đã `rescheduleCount = 2` -> đổi thêm lần nữa trả `409`.
10. Hoàn tất đơn có `totalPrice = 1.250.000`, `nights = 5` (`id=14`, `Rex`) với `PAW10`: 10% là `125.000`, chạm trần tối đa `100.000` -> `discount = 100.000`, `finalAmount = 1.150.000`.
11. Hoàn tất đơn 1 đêm (`id=13`, `Coco`, `nights = 1`) với `PAW10` -> `400`.
12. Hoàn tất đơn chưa tới ngày nhận chuồng (`id=1`, `Milo`, `2026-12-25 > TODAY`) -> `409`.
13. Báo cáo ngày không truyền `date` hoặc `date=2026-02-30` -> `400`.

---

## 4. Phạm vi không làm (Out of Scope)
- Không thêm xác thực/đăng nhập người dùng.
- Không sửa giá chuồng (`200.000` / `250.000`), sức chứa (`4`), hoặc `PAWCARE_TODAY=2026-12-20`.
- Không sửa `database/init.sql` và `sample-agent.diff`.
- Không hỗ trợ xoá cứng bản ghi trong MySQL.
- Không cài thêm thư viện UI bên ngoài (Material UI, Tailwind, Axios...).
