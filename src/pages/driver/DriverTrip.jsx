import { useState, useEffect, useCallback, useRef } from "react";
import {
  Clock, CheckCircle, X, AlertCircle, MapPin, User, Phone,
  Navigation, Play, StopCircle, LogIn, LogOut, Loader2,
  AlertTriangle, RefreshCw, Car,
} from "lucide-react";
import {
  getDriverByUserIdApi,
  getDriverBookingsApi,
  driverPickupConfirmedApi,
  driverCompleteTripApi,
} from "../../api/bookingApi";

// ─── Helpers ───────────────────────────────────────────────────────────────
const fmtDate = (s) =>
  s ? new Date(s).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "—";

const fmtMoney = (n) =>
  n != null ? Number(n).toLocaleString("vi-VN") + " ₫" : "—";

// ─── Modal nhập Odometer ───────────────────────────────────────────────────
function OdometerModal({ title, unit, onConfirm, onClose }) {
  const [odoMeter, setOdoMeter] = useState("");
  const [condition, setCondition] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!odoMeter || isNaN(Number(odoMeter)) || Number(odoMeter) < 0) {
      setError("Vui lòng nhập số km đồng hồ hợp lệ.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onConfirm({ odoMeter: Number(odoMeter), condition });
      onClose();
    } catch (e) {
      setError(e.response?.data?.message || "Thao tác thất bại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500 mt-1">Xe #{unit.vehicleId}</p>
        </div>
        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
              <AlertTriangle size={16} /> {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Số km đồng hồ tại thời điểm hiện tại *
            </label>
            <input
              type="number"
              min={0}
              value={odoMeter}
              onChange={(e) => setOdoMeter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Ví dụ: 52340"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tình trạng xe (tuỳ chọn)
            </label>
            <textarea
              rows={3}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Mô tả tình trạng xe: lốp, đèn, vết xước..."
            />
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-sm font-medium"
          >
            Huỷ
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition text-sm font-medium flex items-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Trip Card ─────────────────────────────────────────────────────────────
function TripCard({ booking, driverProfileId, onRefresh }) {
  const [modal, setModal] = useState(null); // "pickup" | "complete"
  const [activeUnit, setActiveUnit] = useState(null);

  // Lấy đơn vị xe đầu tiên (các booking có tài xế chỉ có 1 xe)
  const unit = booking.rentalUnits?.[0] || null;

  const handlePickup = async (formData) => {
    await driverPickupConfirmedApi(booking.id, {
      rentalUnitId: unit.id,
      type: "PICKUP",
      odoMeter: formData.odoMeter,
      condition: formData.condition,
    });
    onRefresh();
  };

  const handleComplete = async (formData) => {
    await driverCompleteTripApi(booking.id, {
      rentalUnitId: unit.id,
      type: "RETURN",
      odoMeter: formData.odoMeter,
      condition: formData.condition,
    });
    onRefresh();
  };

  const openPickup = () => { setActiveUnit(unit); setModal("pickup"); };
  const openComplete = () => { setActiveUnit(unit); setModal("complete"); };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow p-6 hover:shadow-md transition">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Trip info */}
          <div className="md:col-span-2 space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  #{booking.id}
                  {booking.bookingCode && (
                    <span className="ml-2 text-xs font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {booking.bookingCode}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Tạo lúc: {fmtDate(booking.createdAt)}</p>
              </div>
              <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${booking.status === "CONFIRMED"
                ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                : booking.status === "IN_PROGRESS"
                  ? "bg-blue-100 text-blue-700 border-blue-200 animate-pulse"
                  : "bg-green-100 text-green-700 border-green-200"
                }`}>
                {booking.status === "CONFIRMED" ? "Chờ đón khách" :
                  booking.status === "IN_PROGRESS" ? "🟢 Đang thực hiện" : "✅ Hoàn thành"}
              </span>
            </div>

            {/* Customer, Route & Earnings info */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
               {/* Lộ trình */}
               <div className="mb-4">
                 <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Navigation size={13}/> Lộ trình di chuyển</p>
                 <div className="flex items-start gap-3 text-sm text-gray-700">
                    <div className="mt-0.5 flex flex-col items-center">
                      <div className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-[10px]">A</div>
                      <div className="w-0.5 h-6 bg-gray-200 my-1"></div>
                      <div className="w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center font-bold text-[10px]">B</div>
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                       <div className="mb-3">
                         <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Địa chỉ đi</p>
                         <p className="font-medium text-gray-800 mt-0.5">CRS Hub - Bãi đỗ xe trung tâm</p>
                       </div>
                       <div>
                         <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Địa chỉ đến</p>
                         <p className="font-medium text-gray-800 mt-0.5">{booking.deliveryAddress || "CRS Hub - Bãi đỗ xe trung tâm (Khách tự lấy trả)"}</p>
                       </div>
                    </div>
                 </div>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-200 pt-4">
                 {/* Khách hàng */}
                 <div>
                   <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5"><User size={13}/> Khách hàng</p>
                   <p className="font-medium text-gray-800 text-sm truncate" title={booking.customerName || booking.userId}>{booking.customerName || booking.userId}</p>
                   {booking.customerPhone && <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1"><Phone size={10}/> {booking.customerPhone}</p>}
                   {booking.customerEmail && <p className="text-xs text-gray-500 truncate mt-0.5">{booking.customerEmail}</p>}
                 </div>

                 {/* Cước phí & Đánh giá */}
                 <div>
                   <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Thu nhập (Cước phí)</p>
                   <p className="font-bold text-green-600 text-lg leading-none">{fmtMoney(booking.totalAmount)}</p>
                   {unit && unit.hasFeedback && (
                     <p className="text-xs text-yellow-600 font-medium bg-yellow-50 px-2 py-0.5 rounded-full inline-block mt-2 border border-yellow-100">
                       ⭐ Khách đã đánh giá
                     </p>
                   )}
                 </div>
               </div>
            </div>

            {/* Rental units */}
            {unit && (
              <div className="text-sm space-y-1.5">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Chi tiết xe</p>
                <div className="border border-gray-200 rounded-xl px-4 py-3 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-gray-700">
                      <Car size={15} className="text-gray-400" /> Xe #{unit.vehicleId}
                    </span>
                    <span className="text-xs text-gray-500">
                      {fmtDate(unit.startTime)} → {fmtDate(unit.endTime)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 justify-center">
            {booking.status === "CONFIRMED" && (
              <button
                onClick={openPickup}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-semibold text-sm shadow-sm"
              >
                <CheckCircle size={18} />
                Xác nhận đón khách
              </button>
            )}
            {booking.status === "IN_PROGRESS" && (
              <button
                onClick={openComplete}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-semibold text-sm shadow-sm"
              >
                <StopCircle size={18} />
                Hoàn thành chuyến
              </button>
            )}
            {booking.status === "COMPLETED" && (
              <div className="px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-center text-sm font-semibold">
                ✅ Chuyến đã hoàn thành
              </div>
            )}
          </div>
        </div>
      </div>

      {modal === "pickup" && activeUnit && (
        <OdometerModal
          title="Xác nhận đón khách"
          unit={activeUnit}
          onConfirm={handlePickup}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "complete" && activeUnit && (
        <OdometerModal
          title="Hoàn thành chuyến đi"
          unit={activeUnit}
          onConfirm={handleComplete}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────
const TABS = [
  { key: "CONFIRMED", label: "Chờ đón khách", icon: "📋" },
  { key: "IN_PROGRESS", label: "Đang thực hiện", icon: "🚗" },
  { key: "COMPLETED", label: "Đã hoàn thành", icon: "✅" },
];

export default function DriverTrip() {
  const [activeTab, setActiveTab] = useState("CONFIRMED");
  const [dataMap, setDataMap] = useState({ CONFIRMED: [], IN_PROGRESS: [], COMPLETED: [] });
  const [counts, setCounts] = useState({ CONFIRMED: 0, IN_PROGRESS: 0, COMPLETED: 0 });
  const [driverProfileId, setDriverProfileId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [flashMsg, setFlashMsg] = useState("");

  // Dùng ref để cache profileId, tránh double-fetch do driverProfileId trong deps
  const profileIdRef = useRef(null);

  const userId = localStorage.getItem("userId");

  const flash = (msg) => {
    setFlashMsg(msg);
    setTimeout(() => setFlashMsg(""), 3000);
  };

  // Fetch bookings assigned to this driver
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Lấy profile tài xế — chỉ gọi IAM 1 lần, cache vào ref
      let profileId = profileIdRef.current;
      if (!profileId && userId) {
        try {
          const profileRes = await getDriverByUserIdApi(userId);
          profileId = profileRes.data?.data?.id;
          if (profileId) {
            profileIdRef.current = profileId;
            setDriverProfileId(profileId);
          }
        } catch (e) {
          console.warn("[DriverTrip] Không tìm thấy profile tài xế cho userId:", userId);
        }
      }

      if (!profileId) {
        setDataMap({ CONFIRMED: [], IN_PROGRESS: [], COMPLETED: [] });
        setError("Tài khoản chưa có hồ sơ tài xế. Vui lòng liên hệ quản trị viên.");
        return;
      }

      // 2. Lấy booking của tài xế theo tab đang chọn
      const [confRes, progRes, compRes] = await Promise.all([
        getDriverBookingsApi(profileId, "CONFIRMED", 0, 50),
        getDriverBookingsApi(profileId, "IN_PROGRESS", 0, 50),
        getDriverBookingsApi(profileId, "COMPLETED", 0, 50)
      ]);

      const fetchedDataMap = {
        CONFIRMED: confRes.data?.data?.content || [],
        IN_PROGRESS: progRes.data?.data?.content || [],
        COMPLETED: compRes.data?.data?.content || []
      };

      const countsMap = {
        CONFIRMED: confRes.data?.data?.totalElements ?? fetchedDataMap.CONFIRMED.length,
        IN_PROGRESS: progRes.data?.data?.totalElements ?? fetchedDataMap.IN_PROGRESS.length,
        COMPLETED: compRes.data?.data?.totalElements ?? fetchedDataMap.COMPLETED.length
      };

      setCounts(countsMap);
      setDataMap(fetchedDataMap);
    } catch (e) {
      console.error("[DriverTrip] Lỗi fetch bookings:", e);
      setError("Không thể tải danh sách chuyến. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, [userId]); // activeTab removed from deps to prevent re-fetch just on tab switch, but wait, we DO want to re-fetch on tab switch to keep it fresh, so let's keep it, or actually we can keep it if we want stale-while-revalidate.
  
  // Actually, keeping activeTab in deps is fine, it will background refresh when tab changes.
  // Wait, let's just make sure we define bookings here:
  const bookings = dataMap[activeTab] || [];

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);


  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* === HEADER === */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Quản lý chuyến đi</h1>
          <p className="text-gray-600">Theo dõi và xử lý các chuyến xe được phân công.</p>
        </div>
        <button
          onClick={fetchBookings}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition font-semibold shadow-sm"
        >
          <RefreshCw size={18} className={loading ? "animate-spin text-blue-500" : "text-blue-500"} />
          Làm mới
        </button>
      </div>

      {/* Flash message */}
      {flashMsg && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 font-medium text-sm">
          <CheckCircle size={18} /> {flashMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-3 text-sm font-semibold transition whitespace-nowrap ${activeTab === t.key
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-gray-500 hover:text-gray-800"
              }`}
          >
            {t.icon} {t.label}
            {!loading && (
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${activeTab === t.key ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
                }`}>
                {counts[t.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {error ? (
        <div className="flex flex-col items-center py-20 gap-4 text-center">
          <AlertTriangle size={40} className="text-red-400" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchBookings}
            className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm"
          >
            Thử lại
          </button>
        </div>
      ) : loading && bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="animate-spin text-blue-500" size={36} />
          <p className="text-gray-500 text-sm">Đang tải danh sách chuyến...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 bg-gray-50 rounded-2xl relative">
          {loading && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 rounded-2xl">
               <Loader2 className="animate-spin text-blue-500" size={28} />
            </div>
          )}
          <AlertCircle size={40} className="text-gray-300" />
          <p className="text-gray-500 font-medium">Không có chuyến đi nào trong mục này.</p>
          {activeTab !== "COMPLETED" && (
            <p className="text-sm text-gray-400">
              Chuyến đã hoàn thành? Chọn tab{" "}
              <button
                onClick={() => setActiveTab("COMPLETED")}
                className="text-blue-500 underline hover:text-blue-700 font-medium"
              >
                ✅ Đã hoàn thành
              </button>
            </p>
          )}
        </div>
      ) : (
        <div className={`space-y-4 relative transition-opacity duration-200 ${loading ? "opacity-60 pointer-events-none" : "opacity-100"}`}>
          {bookings.map((b) => (
            <TripCard
              key={b.id}
              booking={b}
              driverProfileId={driverProfileId}
              onRefresh={fetchBookings}
            />
          ))}
        </div>
      )}
    </div>
  );
}
