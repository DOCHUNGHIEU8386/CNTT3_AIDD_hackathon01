import { useEffect, useState } from "react";
import {
  cancelStay,
  completeStay,
  createStay,
  fetchDailyReport,
  fetchHealth,
  fetchRescheduleHistory,
  fetchStays,
  rescheduleStay,
} from "./api/staysApi";

const INITIAL_FORM = {
  petName: "",
  ownerName: "",
  kennelType: "SMALL",
  checkInDate: "2026-12-24",
  nights: 2,
};

function formatMoney(value) {
  return (value || 0).toLocaleString("vi-VN");
}

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [banner, setBanner] = useState(null);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState("");

  const [completeTarget, setCompleteTarget] = useState(null);
  const [loyaltyCode, setLoyaltyCode] = useState("");

  const [historyStayId, setHistoryStayId] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);

  const [reportDate, setReportDate] = useState("2026-12-20");
  const [dailyReport, setDailyReport] = useState(null);

  async function refreshList(nextStatus = statusFilter, nextPetName = petNameFilter) {
    try {
      const [healthData, staysData] = await Promise.all([
        fetchHealth(),
        fetchStays({ status: nextStatus, petName: nextPetName }),
      ]);
      setToday(healthData.today);
      setStays(staysData.stays);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function loadReport(dateValue = reportDate) {
    try {
      const data = await fetchDailyReport(dateValue);
      setDailyReport(data);
    } catch (err) {
      setDailyReport(null);
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList("", "");
    loadReport("2026-12-20");
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createStay({ ...form, nights: Number(form.nights) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.stay.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCancel(stay) {
    try {
      const data = await cancelStay(stay.id);
      setBanner({ type: "ok", text: `Đã huỷ đơn #${data.stay.id} (${data.stay.petName})` });
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openReschedule(stay) {
    setCompleteTarget(null);
    setRescheduleTarget(stay);
    setNewDate(stay.checkInDate);
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!rescheduleTarget) return;
    try {
      const data = await rescheduleStay(rescheduleTarget.id, newDate);
      setBanner({
        type: "ok",
        text: `Đã đổi lịch đơn #${data.stay.id} sang ${data.stay.checkInDate}. Phí lần này: ${formatMoney(data.fee)} VND`,
      });
      setHistoryStayId(data.stay.id);
      setHistoryLogs(data.history || []);
      setRescheduleTarget(null);
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(stayId) {
    try {
      const data = await fetchRescheduleHistory(stayId);
      setHistoryStayId(stayId);
      setHistoryLogs(data.history || []);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openComplete(stay) {
    setRescheduleTarget(null);
    setCompleteTarget(stay);
    setLoyaltyCode("");
  }

  async function handleCompleteSubmit(event) {
    event.preventDefault();
    if (!completeTarget) return;
    try {
      const data = await completeStay(completeTarget.id, loyaltyCode);
      setBanner({
        type: "ok",
        text: `Đã hoàn tất đơn #${data.stay.id}. Giảm: ${formatMoney(data.stay.discount)} VND, Thực thu: ${formatMoney(data.stay.finalAmount)} VND`,
      });
      setCompleteTarget(null);
      setLoyaltyCode("");
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function handleResetFilters() {
    setStatusFilter("");
    setPetNameFilter("");
    refreshList("", "");
  }

  return (
    <div>
      <h1>PawCare - Quản lý lịch lưu trú thú cưng</h1>
      <div className="meta">Ngày hệ thống (TODAY): {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn lưu trú mới</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <input
            placeholder="Tên thú cưng"
            value={form.petName}
            onChange={(e) => setForm({ ...form, petName: e.target.value })}
            required
          />
          <input
            placeholder="Tên chủ nuôi"
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            required
          />
          <select
            value={form.kennelType}
            onChange={(e) => setForm({ ...form, kennelType: e.target.value })}
          >
            <option value="SMALL">Chuồng SMALL (200.000/đêm)</option>
            <option value="LARGE">Chuồng LARGE (250.000/đêm)</option>
          </select>
          <input
            type="date"
            value={form.checkInDate}
            onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
            required
          />
          <input
            type="number"
            min="1"
            max="30"
            value={form.nights}
            onChange={(e) => setForm({ ...form, nights: e.target.value })}
            required
          />
          <button type="submit">Đặt lịch</button>
        </form>
      </div>

      <div className="card">
        <h3>Danh sách đơn lưu trú</h3>
        <div className="filter-row">
          <input
            placeholder="Tìm theo tên thú cưng..."
            value={petNameFilter}
            onChange={(e) => setPetNameFilter(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="BOOKED">BOOKED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
          <button type="button" onClick={() => refreshList(statusFilter, petNameFilter)}>
            Lọc
          </button>
          <button type="button" className="secondary" onClick={handleResetFilters}>
            Xoá lọc
          </button>
        </div>

        {rescheduleTarget && (
          <div className="inline-panel">
            <strong>
              Đổi ngày nhận chuồng cho đơn #{rescheduleTarget.id} ({rescheduleTarget.petName}) - Ngày hiện tại:{" "}
              {rescheduleTarget.checkInDate}
            </strong>
            <form className="filter-row" style={{ marginTop: 8, marginBottom: 0 }} onSubmit={handleRescheduleSubmit}>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
              <button type="submit">Xác nhận đổi ngày</button>
              <button type="button" className="secondary" onClick={() => setRescheduleTarget(null)}>
                Đóng
              </button>
            </form>
          </div>
        )}

        {completeTarget && (
          <div className="inline-panel">
            <strong>
              Hoàn tất đơn #{completeTarget.id} ({completeTarget.petName}) - {completeTarget.nights} đêm
            </strong>
            <form className="filter-row" style={{ marginTop: 8, marginBottom: 0 }} onSubmit={handleCompleteSubmit}>
              <input
                placeholder="Mã ưu đãi (tùy chọn, VD: PAW10)"
                value={loyaltyCode}
                onChange={(e) => setLoyaltyCode(e.target.value)}
              />
              <button type="submit">Xác nhận hoàn tất</button>
              <button type="button" className="secondary" onClick={() => setCompleteTarget(null)}>
                Đóng
              </button>
            </form>
          </div>
        )}

        {historyStayId !== null && (
          <div className="inline-panel">
            <div className="filter-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <strong>Lịch sử đổi lịch của đơn #{historyStayId}</strong>
              <button type="button" className="secondary small" onClick={() => setHistoryStayId(null)}>
                Đóng lịch sử
              </button>
            </div>
            {historyLogs.length === 0 ? (
              <div>Đơn này chưa có lần đổi lịch nào được ghi nhận.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Lần</th>
                    <th>Ngày cũ</th>
                    <th>Ngày mới</th>
                    <th>Báo trước (ngày)</th>
                    <th>Phí (VND)</th>
                    <th>Ngày thực hiện</th>
                  </tr>
                </thead>
                <tbody>
                  {historyLogs.map((log, idx) => (
                    <tr key={log.id}>
                      <td>{idx + 1}</td>
                      <td>{log.oldDate}</td>
                      <td>{log.newDate}</td>
                      <td>{log.daysBefore}</td>
                      <td>{formatMoney(log.fee)}</td>
                      <td>{log.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Thú cưng</th>
              <th>Chủ nuôi</th>
              <th>Chuồng</th>
              <th>Ngày nhận</th>
              <th>Số đêm</th>
              <th>Tổng tiền</th>
              <th>Phí đổi</th>
              <th>Lần đổi</th>
              <th>Giảm giá</th>
              <th>Thực thu</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {stays.map((stay) => (
              <tr key={stay.id}>
                <td>{stay.id}</td>
                <td>{stay.petName}</td>
                <td>{stay.ownerName}</td>
                <td>{stay.kennelType}</td>
                <td>{stay.checkInDate}</td>
                <td>{stay.nights}</td>
                <td>{formatMoney(stay.totalPrice)}</td>
                <td>{formatMoney(stay.totalFee)}</td>
                <td>{stay.rescheduleCount || 0}</td>
                <td>{formatMoney(stay.discount)}</td>
                <td>{formatMoney(stay.finalAmount)}</td>
                <td>{stay.status}</td>
                <td>
                  <div className="actions-cell">
                    {stay.status === "BOOKED" && (
                      <>
                        <button type="button" className="small" onClick={() => openReschedule(stay)}>
                          Đổi ngày
                        </button>
                        <button type="button" className="small" onClick={() => openComplete(stay)}>
                          Hoàn tất
                        </button>
                        <button type="button" className="secondary small" onClick={() => handleCancel(stay)}>
                          Huỷ
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="secondary small"
                      onClick={() => handleViewHistory(stay.id)}
                    >
                      Lịch sử
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Báo cáo theo ngày</h3>
        <div className="filter-row">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
          <button type="button" onClick={() => loadReport(reportDate)}>
            Xem báo cáo
          </button>
        </div>
        {dailyReport && (
          <div className="report-grid">
            <div className="report-box">
              <strong>Công suất ngày {dailyReport.date} (BOOKED)</strong>
              <div>
                Chuồng SMALL: {dailyReport.capacity.smallBooked}/{dailyReport.capacity.maxPerType} (Còn trống:{" "}
                {dailyReport.capacity.smallAvailable})
              </div>
              <div>
                Chuồng LARGE: {dailyReport.capacity.largeBooked}/{dailyReport.capacity.maxPerType} (Còn trống:{" "}
                {dailyReport.capacity.largeAvailable})
              </div>
            </div>
            <div className="report-box">
              <strong>Doanh thu ngày {dailyReport.date} (COMPLETED)</strong>
              <div>Số đơn hoàn tất: {dailyReport.revenue.completedCount}</div>
              <div>Tổng tiền phòng (totalPrice): {formatMoney(dailyReport.revenue.totalPrice)} VND</div>
              <div>Tổng phí đổi (totalFee): {formatMoney(dailyReport.revenue.totalFee)} VND</div>
              <div>Tổng giảm giá (discount): {formatMoney(dailyReport.revenue.totalDiscount)} VND</div>
              <div>Tổng thực thu (finalAmount): {formatMoney(dailyReport.revenue.totalFinalAmount)} VND</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
