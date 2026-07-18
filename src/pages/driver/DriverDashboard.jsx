import { useState, useEffect, useCallback } from "react";
import { Star, TrendingUp, Wallet, Clock, MapPin, Users, User, Award, Calendar, Loader2, AlertTriangle, MessageSquare } from "lucide-react";
import { getDriverByUserIdApi, getDriverBookingsApi, getDriverDashboardApi, getDriverFeedbacksApi } from "../../api/bookingApi";

export default function DriverDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [recentTrips, setRecentTrips] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [selectedEarningsPeriod, setSelectedEarningsPeriod] = useState("month");

  const userId = localStorage.getItem("userId");

  const formatCurrencyCompact = (value) => {
    if (!value) return "0 ₫";
    if (value >= 1000000) {
      return (value / 1000000).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " Tr";
    }
    if (value >= 1000) {
      return (value / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " K";
    }
    return value.toLocaleString("vi-VN") + " ₫";
  };

  const fetchData = useCallback(async () => {
    if (!userId) {
      setError("Không tìm thấy thông tin xác thực (userId). Vui lòng đăng nhập lại.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Lấy thông tin tài xế
      const profileRes = await getDriverByUserIdApi(userId);
      const driverProfile = profileRes.data?.data;
      if (!driverProfile || !driverProfile.id) {
        throw new Error("Chưa có hồ sơ tài xế.");
      }
      const profileId = driverProfile.id;

      // 2. Lấy dữ liệu thống kê từ backend API mới
      let stats = {};
      try {
        const statsRes = await getDriverDashboardApi(profileId);
        stats = statsRes.data?.data || {};
      } catch (err) {
        console.warn("Không thể lấy thống kê Dashboard tài xế:", err);
      }

      // 3. Lấy booking gần đây (nhiều hơn để tính trong tuần/tháng)
      const bookingsRes = await getDriverBookingsApi(profileId, null, 0, 200);
      const mine = bookingsRes.data?.data?.content || [];

      // 4. Lấy danh sách đánh giá
      try {
        const fbRes = await getDriverFeedbacksApi(profileId);
        setFeedbacks(fbRes.data?.data || []);
      } catch (err) {
        console.warn("Không thể lấy danh sách feedback:", err);
      }

      // Tính toán những trường mà backend chưa cung cấp sẵn (như ongoingTrips, expenses)
      let ongoingTrips = 0;
      let cancelledCount = 0;
      let todayEarnings = 0;
      let thisWeekEarnings = 0;
      const formattedRecentTrips = [];

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const dayOfWeek = now.getDay();
      const diffToMonday = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const startOfWeek = new Date(now.getFullYear(), now.getMonth(), diffToMonday).getTime();

      mine.forEach(booking => {
        if (booking.status === "IN_PROGRESS") ongoingTrips++;
        if (booking.status === "CANCELLED") cancelledCount++;

        if (booking.status === "COMPLETED") {
          const bookingDate = new Date(booking.createdAt);
          const bookingTime = bookingDate.getTime();
          
          if (bookingTime >= startOfToday) {
            todayEarnings += (booking.totalAmount || 0);
          }
          if (bookingTime >= startOfWeek) {
            thisWeekEarnings += (booking.totalAmount || 0);
          }
          formattedRecentTrips.push({
            id: booking.id,
            bookingCode: booking.bookingCode,
            date: bookingDate.toLocaleDateString("vi-VN"),
            from: "CRS Hub",
            to: booking.deliveryAddress || "Trả tại bãi",
            earnings: booking.totalAmount || 0,
            rating: 5, // Vẫn hardcode 5 ở list nếu chưa có detail, hoặc có thể lấy từ backend sau
            passenger: booking.userId,
            time: bookingDate.getTime() // Để sort
          });
        }
      });

      // Sort recent trips by newest first
      formattedRecentTrips.sort((a, b) => b.time - a.time);

      const backendTotalEarnings = stats.totalEarnings || 0;
      const backendThisMonthEarnings = stats.thisMonthEarnings || 0;

      setDashboardData({
        driverName: driverProfile.fullName || driverProfile.userId || "Tài xế",
        rating: stats.rating || 0.0,
        totalRating: stats.totalRating || 0,
        totalTrips: stats.totalTrips || 0,
        totalEarnings: backendTotalEarnings,
        thisMonthEarnings: backendThisMonthEarnings,
        thisWeekEarnings: thisWeekEarnings,
        todayEarnings: todayEarnings,
        totalExpenses: backendTotalEarnings * 0.2, // Giả sử chi phí xăng xe = 20% doanh thu
        thisMonthExpenses: backendThisMonthEarnings * 0.2,
        ongoingTrips: ongoingTrips,
        completedTrips: stats.completedTrips || 0,
        cancelledTrips: cancelledCount,
        averageRating: stats.rating || 0.0,
        acceptanceRate: stats.acceptanceRate || 100,
        cancellationRate: stats.cancellationRate || 0,
      });

      setRecentTrips(formattedRecentTrips.slice(0, 5));

    } catch (e) {
      console.error(e);
      setError(e.message === "Chưa có hồ sơ tài xế." ?
        "Tài khoản của bạn chưa được cấp hồ sơ lái xe. Vui lòng liên hệ Admin/Staff."
        : "Không thể tải dữ liệu Dashboard. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 py-16 flex flex-col items-center justify-center">
        <Loader2 size={32} className="animate-spin text-blue-500 mb-4" />
        <p className="text-gray-500">Đang tải dữ liệu dashboard...</p>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center gap-4 text-red-700">
          <AlertTriangle size={24} />
          <div>
            <h2 className="font-bold text-lg">Lỗi tải dữ liệu</h2>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8">
      {/* === HEADER === */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">
          Xin chào, {dashboardData.driverName}! 👋
        </h1>
        <p className="text-gray-600">Đây là dashboard cá nhân của bạn</p>
      </div>

      {/* === RATING & STATS CARDS (TOP 4 QUAN TRỌNG NHẤT) === */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Card Thu Nhập */}
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-50 rounded-full transition-transform group-hover:scale-110 -z-10"></div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <select 
                value={selectedEarningsPeriod}
                onChange={(e) => setSelectedEarningsPeriod(e.target.value)}
                className="text-gray-500 font-medium text-sm uppercase tracking-wider bg-transparent border-none outline-none cursor-pointer focus:ring-0 px-0 -ml-1"
              >
                <option value="today">Thu hôm nay</option>
                <option value="week">Thu tuần này</option>
                <option value="month">Thu tháng này</option>
                <option value="total">Tổng thu nhập</option>
              </select>
              <div className="p-2 bg-green-100/50 rounded-lg text-green-600 shrink-0">
                <TrendingUp size={20} />
              </div>
            </div>
            
            <div 
              className="text-4xl font-black text-green-600 tracking-tight"
              title={`${Number(
                selectedEarningsPeriod === 'today' ? dashboardData.todayEarnings :
                selectedEarningsPeriod === 'week' ? dashboardData.thisWeekEarnings :
                selectedEarningsPeriod === 'month' ? dashboardData.thisMonthEarnings :
                dashboardData.totalEarnings
              ).toLocaleString("vi-VN")} ₫`}
            >
              {formatCurrencyCompact(
                selectedEarningsPeriod === 'today' ? dashboardData.todayEarnings :
                selectedEarningsPeriod === 'week' ? dashboardData.thisWeekEarnings :
                selectedEarningsPeriod === 'month' ? dashboardData.thisMonthEarnings :
                dashboardData.totalEarnings
              )}
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500 font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
              Tổng thu:
            </p>
            <p className="text-sm font-bold text-gray-700">{formatCurrencyCompact(dashboardData.totalEarnings)}</p>
          </div>
        </div>

        {/* Chuyến đang chạy (Thông tin cần thiết để làm việc) */}
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-50 rounded-full transition-transform group-hover:scale-110 -z-10"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wider">Chuyến đang chạy</h3>
              <div className="p-2 bg-purple-100/50 rounded-lg text-purple-600">
                <Clock size={20} />
              </div>
            </div>
            <div className="text-4xl font-black text-gray-800 tracking-tight">
              {dashboardData.ongoingTrips}
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-4 font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            Booking đang diễn ra
          </p>
        </div>

        {/* Đánh giá trung bình */}
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-yellow-50 rounded-full transition-transform group-hover:scale-110 -z-10"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wider">Đánh giá trung bình</h3>
              <div className="p-2 bg-yellow-100/50 rounded-lg text-yellow-600">
                <Star size={20} className="fill-current" />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-4xl font-black text-gray-800 tracking-tight">{Number(dashboardData.rating).toFixed(1)}</span>
              <span className="text-gray-400 font-medium">/ 5.0</span>
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-4 font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400"></span>
            Từ {dashboardData.totalRating} chuyến đi
          </p>
        </div>

        {/* Tổng chuyến đi */}
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-50 rounded-full transition-transform group-hover:scale-110 -z-10"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-500 font-medium text-sm uppercase tracking-wider">Tổng chuyến đi</h3>
              <div className="p-2 bg-blue-100/50 rounded-lg text-blue-600">
                <MapPin size={20} />
              </div>
            </div>
            <div className="text-4xl font-black text-gray-800 tracking-tight">
              {dashboardData.totalTrips}
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-4 font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            {dashboardData.completedTrips} đã hoàn thành
          </p>
        </div>
      </div>

      {/* === RECENT TRIPS === */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Clock className="text-blue-500" /> Chuyến đã hoàn thành gần đây
          </h2>
          <a href="/driver/history" className="text-blue-500 hover:text-blue-700 font-medium transition text-sm">
            Xem tất cả lịch sử →
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Mã Booking</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Ngày</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Điểm đến</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Tiền cước</th>
              </tr>
            </thead>
            <tbody>
              {recentTrips.length === 0 && (
                <tr>
                  <td colSpan="4" className="text-center py-6 text-gray-500">Chưa có chuyến xe nào hoàn thành.</td>
                </tr>
              )}
              {recentTrips.map((trip) => (
                <tr key={trip.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                  <td className="py-4 px-4 font-medium text-blue-600">#{trip.id} {trip.bookingCode && <span className="text-xs text-gray-400 bg-gray-100 px-1 rounded ml-1">{trip.bookingCode}</span>}</td>
                  <td className="py-4 px-4 text-gray-700">{trip.date}</td>
                  <td className="py-4 px-4 text-gray-700">
                    <div className="flex items-center gap-1">
                      <MapPin size={14} className="text-gray-400" />
                      {trip.to}
                    </div>
                  </td>
                  <td className="py-4 px-4 font-semibold text-green-600">
                    +{(trip.earnings / 1000).toFixed(0)}K
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {/* === RECENT FEEDBACKS === */}
      <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow p-6 mb-8">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-6">
          <MessageSquare className="text-blue-500" /> Phản hồi từ khách hàng
        </h2>

        {feedbacks.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-gray-500 font-medium">Chưa có đánh giá nào từ khách hàng.</p>
            <p className="text-sm text-gray-400 mt-1">Hoàn thành thêm nhiều chuyến đi để nhận đánh giá nhé!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedbacks.slice(0, 6).map((fb) => (
              <div key={fb.id} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 hover:shadow-md transition duration-200">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                      <User size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">Chuyến xe #{fb.rentalUnitId}</p>
                      <p className="text-xs text-gray-500">{new Date(fb.createdAt).toLocaleDateString("vi-VN")}</p>
                    </div>
                  </div>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        className={star <= fb.rating ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200"}
                      />
                    ))}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-gray-100 text-sm text-gray-700 italic relative">
                  <div className="absolute -top-2 left-4 w-4 h-4 bg-white border-t border-l border-gray-100 rotate-45"></div>
                  <span className="relative z-10">"{fb.comment || "Khách hàng không để lại nhận xét."}"</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
