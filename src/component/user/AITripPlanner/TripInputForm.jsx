import React, { useState } from 'react';
import { MapPin, Navigation, Loader2, Calendar } from 'lucide-react';
import AddressAutocomplete from '../AddressAutocomplete';

const TripInputForm = ({ onSubmit, isLoading }) => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ origin, destination, startDate, endDate });
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6">
      <h2 className="text-xl font-bold mb-4 flex items-center text-gray-800">
        <Navigation className="w-5 h-5 mr-2 text-blue-600" />
        Lên Kế Hoạch Chuyến Đi
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <AddressAutocomplete
            label="Điểm xuất phát"
            placeholder="Nhập điểm bắt đầu..."
            value={origin}
            onChange={(val) => setOrigin(val)}
            onLocationSelect={(loc) => {
              if (loc) setOrigin(loc.address);
            }}
          />
        </div>

        <div>
          <AddressAutocomplete
            label="Điểm đến"
            placeholder="Nhập điểm đến..."
            value={destination}
            onChange={(val) => setDestination(val)}
            onLocationSelect={(loc) => {
              if (loc) setDestination(loc.address);
            }}
          />
        </div>

        <div className="flex space-x-4">
          <div className="w-1/2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày đi</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="date"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-700"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="w-1/2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày về</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="date"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-700"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                required
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all mt-2 ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" />
              Đang phân tích lộ trình...
            </>
          ) : (
            'Tạo Lịch Trình Với AI'
          )}
        </button>
      </form>
    </div>
  );
};

export default TripInputForm;
