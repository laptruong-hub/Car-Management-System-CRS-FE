import React, { useState, useEffect } from 'react';
import { User, Phone, Star, MapPin, MoreHorizontal, ShieldCheck, Mail, Edit } from 'lucide-react';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import { getAllDriversApi, updateDriverStatusApi } from '../../api/bookingApi';

const AdminDrivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const res = await getAllDriversApi();
      setDrivers(res.data?.data || []);
    } catch (error) {
      console.error("Lỗi khi tải danh sách tài xế:", error);
      Swal.fire('Lỗi', 'Không thể tải danh sách tài xế', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (driver) => {
    if (!driver.id) {
       Swal.fire('Chú ý', 'Tài xế này chưa có hồ sơ nghề nghiệp. Vui lòng cập nhật hồ sơ trước.', 'warning');
       return;
    }

    const { value: status } = await Swal.fire({
      title: `Cập nhật trạng thái`,
      text: `Chọn trạng thái mới cho tài xế ${driver.fullName}`,
      input: 'select',
      inputOptions: {
        'ACTIVE': 'Hoạt động (ACTIVE)',
        'INACTIVE': 'Tạm nghỉ (INACTIVE)',
        'BLOCKED': 'Khoá (BLOCKED)'
      },
      inputValue: driver.status,
      showCancelButton: true,
      confirmButtonText: 'Cập nhật',
      cancelButtonText: 'Hủy'
    });

    if (status) {
      try {
        await updateDriverStatusApi(driver.id, status);
        Swal.fire('Thành công', 'Đã cập nhật trạng thái', 'success');
        fetchDrivers(); // Tải lại danh sách
      } catch (error) {
        console.error(error);
        Swal.fire('Lỗi', 'Không thể cập nhật trạng thái', 'error');
      }
    }
  };

  const handleViewDetails = (driver) => {
    Swal.fire({
      title: driver.fullName || 'Chưa cập nhật tên',
      html: `
        <div class="text-left space-y-2 text-sm mt-4">
          <p class="flex items-center gap-2"><strong class="w-24">Email:</strong> ${driver.email || 'N/A'}</p>
          <p class="flex items-center gap-2"><strong class="w-24">SĐT:</strong> ${driver.phone || 'N/A'}</p>
          <p class="flex items-center gap-2"><strong class="w-24">Bằng lái:</strong> ${driver.licenseNumber || 'Chưa cập nhật'}</p>
          <p class="flex items-center gap-2"><strong class="w-24">Trạng thái:</strong> ${driver.status || 'N/A'}</p>
          <p class="flex items-center gap-2"><strong class="w-24">Đánh giá:</strong> ${driver.averageRating ? driver.averageRating.toFixed(1) : 0} ⭐</p>
          <p class="flex items-center gap-2"><strong class="w-24">Vị trí hiện tại:</strong> ${driver.currentLocation || 'Không xác định'}</p>
        </div>
      `,
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: 'Phân công việc',
      denyButtonText: 'Đổi trạng thái',
      cancelButtonText: 'Đóng',
      confirmButtonColor: '#10B981',
      denyButtonColor: '#3B82F6'
    }).then((result) => {
      if (result.isConfirmed) {
         if (driver.status !== 'ACTIVE') {
            Swal.fire('Không thể phân công', 'Tài xế này đang không hoạt động (INACTIVE) hoặc đã bị khoá (BLOCKED)!', 'error');
         } else {
            // Redirect tới trang quản lý đơn đặt để phân công
            Swal.fire('Điều hướng', 'Đang chuyển tới trang Quản lý Đặt xe để phân công công việc...', 'info').then(() => {
               navigate('/admin/bookings');
            });
         }
      } else if (result.isDenied) {
         handleUpdateStatus(driver);
      }
    });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700'; 
      case 'INACTIVE': return 'bg-gray-100 text-gray-500'; 
      case 'BLOCKED': return 'bg-red-100 text-red-700';    
      default: return 'bg-yellow-100 text-yellow-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Tài xế</h2>
        <button onClick={fetchDrivers} className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg font-medium hover:bg-blue-100 transition">
          Làm mới
        </button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Đang tải danh sách tài xế...</div>
        ) : drivers.length === 0 ? (
          <div className="p-8 text-center text-gray-500">Chưa có tài xế nào trên hệ thống.</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm uppercase">
              <tr>
                <th className="p-4">Tài xế</th>
                <th className="p-4">Liên hệ</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4">Đánh giá</th>
                <th className="p-4">Vị trí</th>
                <th className="p-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {drivers.map((drv) => {
                const isNew = !drv.id; // Nếu không có id tức là chưa tạo profile nghề nghiệp
                return (
                  <tr key={drv.userId} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleViewDetails(drv)}>
                    <td className="p-4 font-medium flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold uppercase">
                        {drv.fullName ? drv.fullName.charAt(0) : '?'}
                      </div>
                      <div>
                        <p className="text-gray-900">{drv.fullName || 'Chưa cập nhật'}</p>
                        <p className="text-xs text-gray-400">UID: {drv.userId.substring(0, 8)}...</p>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600 text-sm">
                      <div className="flex items-center gap-1"><Phone size={14}/> {drv.phone || 'N/A'}</div>
                      <div className="flex items-center gap-1 mt-1 text-gray-400"><Mail size={14}/> {drv.email}</div>
                    </td>
                    <td className="p-4">
                      {isNew ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">
                          NEW / NO PROFILE
                        </span>
                      ) : (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(drv.status)}`}>
                          {drv.status}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-yellow-500 font-medium text-sm flex items-center gap-1">
                      {drv.averageRating ? drv.averageRating.toFixed(1) : '0.0'} <Star size={14} fill="currentColor"/>
                    </td>
                    <td className="p-4 text-gray-500 text-sm">
                      <div className="flex items-center gap-1">
                        <MapPin size={14}/> {drv.currentLocation || 'N/A'}
                      </div>
                    </td>
                    <td className="p-4 text-right text-gray-400">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleUpdateStatus(drv); }} 
                        className="p-2 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                        title="Đổi trạng thái"
                      >
                        <Edit size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminDrivers;