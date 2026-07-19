import React from 'react';
import { Car, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CarRecommendations = ({ cars }) => {
  const navigate = useNavigate();

  if (!cars || cars.length === 0) return null;

  return (
    <div className="mb-6">
      <h3 className="text-lg font-bold mb-3 flex items-center text-gray-800">
        <Car className="w-5 h-5 mr-2 text-indigo-600" />
        Xe Đề Xuất Cho Chuyến Đi
      </h3>
      <div className="space-y-4">
        {cars.map((car, index) => (
          <div key={index} className="flex flex-col sm:flex-row bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
            <div className="sm:w-1/3 bg-gray-200 h-40 sm:h-auto relative">
              <img src={car.image || "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=400"} alt={car.name} className="w-full h-full object-cover absolute inset-0" />
            </div>
            <div className="p-4 sm:w-2/3 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-gray-900 text-lg">{car.name}</h4>
                  <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded font-semibold whitespace-nowrap ml-2">{car.price}/ngày</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">{car.type} • {car.seats} chỗ • {car.transmission}</p>
                
                <div className="mt-3 bg-indigo-50 border border-indigo-100 p-2.5 rounded-lg text-sm flex items-start">
                  <Zap className="w-4 h-4 text-amber-500 mr-2 mt-0.5 flex-shrink-0" />
                  <p className="text-indigo-900 leading-relaxed"><span className="font-semibold">Lý do:</span> {car.aiReason}</p>
                </div>
              </div>
              
              <button 
                onClick={() => navigate(`/user/vehicle/${car.id}`)}
                className="mt-4 w-full py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
              >
                Chọn Xe Này
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CarRecommendations;
