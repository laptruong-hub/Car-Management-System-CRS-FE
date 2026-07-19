import React, { useState } from 'react';
import TripInputForm from '../../component/user/AITripPlanner/TripInputForm';
import InteractiveMap from '../../component/user/AITripPlanner/InteractiveMap';
import CarRecommendations from '../../component/user/AITripPlanner/CarRecommendations';
import POIRecommendations from '../../component/user/AITripPlanner/POIRecommendations';
import { getVehiclesByStatusApi } from '../../api/vehicleApi';
import { getAiTripRecommendationApi } from '../../api/aiApi';

const decodePolyline = (encoded) => {
  let points = [];
  let index = 0, len = encoded.length;
  let lat = 0, lng = 0;
  while (index < len) {
    let b, shift = 0, result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    let dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;
    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    let dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;
    points.push([lng / 1e5, lat / 1e5]);
  }
  return points;
};

const AITripPlannerPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [tripData, setTripData] = useState(null);
  
  // Default viewport for the map (Hanoi)
  const [viewport, setViewport] = useState({
    latitude: 21.028511,
    longitude: 105.804817,
    zoom: 11
  });

  const handlePlanTrip = async (data) => {
    setIsLoading(true);
    let selectedCars = [];
    let startLat = 21.028511, startLng = 105.804817;
    let endLat = 22.3364, endLng = 103.8438;
    let distanceStr = "Đang tính...";
    let durationStr = "Đang tính...";
    let routeGeojson = null;
    
    let realCars = [];
    try {
      const res = await getVehiclesByStatusApi('AVAILABLE');
      realCars = res.data?.data?.content || res.data?.data || res.data || [];
    } catch (error) {
      console.error("Error fetching vehicles from DB:", error);
    }

    let distanceMeters = 0;
    try {
      const apiKey = import.meta.env.VITE_GOONG_API_KEY;
      if (apiKey) {
        const resOrigin = await fetch(`https://rsapi.goong.io/geocode?address=${encodeURIComponent(data.origin)}&api_key=${apiKey}`);
        const dataOrigin = await resOrigin.json();
        if (dataOrigin.results && dataOrigin.results.length > 0) {
          startLat = dataOrigin.results[0].geometry.location.lat;
          startLng = dataOrigin.results[0].geometry.location.lng;
        }

        const resDest = await fetch(`https://rsapi.goong.io/geocode?address=${encodeURIComponent(data.destination)}&api_key=${apiKey}`);
        const dataDest = await resDest.json();
        if (dataDest.results && dataDest.results.length > 0) {
          endLat = dataDest.results[0].geometry.location.lat;
          endLng = dataDest.results[0].geometry.location.lng;
        }

        const url = `https://rsapi.goong.io/Direction?origin=${startLat},${startLng}&destination=${endLat},${endLng}&vehicle=car&api_key=${apiKey}`;
        const responseDir = await fetch(url);
        const dataDir = await responseDir.json();
        
        if (dataDir.routes && dataDir.routes.length > 0) {
          const route = dataDir.routes[0];
          distanceMeters = route.legs[0].distance.value;
          distanceStr = route.legs[0].distance.text;
          durationStr = route.legs[0].duration.text;
          
          const encoded = route.overview_polyline.points;
          routeGeojson = {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: decodePolyline(encoded)
            }
          };
        }
      }
    } catch (e) {
      console.error("Geocoding/Direction Error:", e);
      distanceStr = "Không thể tính toán";
      durationStr = "Không thể tính toán";
    }

    // Call Real AI API
    let finalPois = [];
    try {
      const aiRequest = {
        origin: data.origin,
        destination: data.destination,
        purpose: "Du lịch", // Hoặc lấy từ form nếu có
        passengers: 4, // Tạm mặc định
        distance: distanceMeters / 1000.0,
        terrain: "Đường trường",
        selfDrive: true
      };
      
      const aiResponse = await getAiTripRecommendationApi(aiRequest);
      const aiData = aiResponse.data; // DTO AiRecommendationResponse
      
      if (aiData?.recommendedVehicles) {
        aiData.recommendedVehicles.forEach(rec => {
          const matchedCar = realCars.find(c => c.plateNumber === rec.plateNumber);
          if (matchedCar) {
            selectedCars.push({
              id: matchedCar.id,
              name: `${matchedCar.model?.name || 'Xe'} ${matchedCar.plateNumber || ''}`.trim(),
              type: matchedCar.model?.type || 'SUV',
              seats: matchedCar.model?.seats || 5,
              transmission: matchedCar.model?.transmission || 'Số tự động',
              price: '1.200.000đ',
              image: matchedCar.model?.imageUrl || "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=400",
              aiReason: rec.reason
            });
          }
        });
      }
      
      if (aiData?.pois) {
        finalPois = aiData.pois;
      }
    } catch (err) {
      console.error("Error calling AI API:", err);
      // Fallback nếu AI lỗi
      finalPois = [
        { name: `Đặc sản ${data.destination}`, type: "FOOD", description: "Những món ăn nổi tiếng không thể bỏ qua." },
        { name: `Điểm check-in ${data.destination}`, type: "SCENERY", description: "Phong cảnh thiên nhiên đẹp nhất khu vực." }
      ];
      if (realCars.length > 0) {
        selectedCars = realCars.slice(0, 2).map((car, index) => ({
          id: car.id,
          name: `${car.model?.name || 'Xe'} ${car.plateNumber || ''}`.trim(),
          type: car.model?.type || 'SUV',
          seats: car.model?.seats || 5,
          transmission: car.model?.transmission || 'Số tự động',
          price: '1.200.000đ',
          image: car.model?.imageUrl ? car.model.imageUrl : (index === 0 ? "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=400" : "https://images.unsplash.com/photo-1609521263047-f8f205293f24?auto=format&fit=crop&q=80&w=400"),
          aiReason: "Gợi ý tự động do lỗi kết nối AI."
        }));
      }
    }

    setTripData({
      route: { distance: distanceStr, duration: durationStr },
      routeGeojson,
      markers: [
        { lat: startLat, lng: startLng, title: data.origin }, 
        { lat: endLat, lng: endLng, title: data.destination }
      ],
      cars: selectedCars,
      pois: finalPois
    });

    setViewport({
      latitude: (startLat + endLat) / 2,
      longitude: (startLng + endLng) / 2,
      zoom: 7
    });
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">AI Trip Planner</h1>
          <p className="text-gray-500 mt-2 text-lg">Nhập điểm đến và để Trí tuệ nhân tạo thiết kế chuyến đi hoàn hảo cho bạn.</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Column - Forms & Results */}
          <div className="w-full lg:w-[45%] flex flex-col">
            <TripInputForm onSubmit={handlePlanTrip} isLoading={isLoading} />
            
            {tripData && (
              <div className="flex-1 overflow-y-auto pb-10 custom-scrollbar">
                <div className="mb-6 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Tổng quãng đường</p>
                    <p className="text-xl font-bold text-gray-900 mt-1">{tripData.route.distance}</p>
                  </div>
                  <div className="h-10 w-px bg-gray-200"></div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Thời gian di chuyển</p>
                    <p className="text-xl font-bold text-gray-900 mt-1">{tripData.route.duration}</p>
                  </div>
                </div>

                <CarRecommendations cars={tripData.cars} />
                <POIRecommendations pois={tripData.pois} />
              </div>
            )}
          </div>

          {/* Right Column - Map */}
          <div className="w-full lg:w-[55%] h-[500px] lg:h-[calc(100vh-200px)] sticky top-8 z-0">
            <InteractiveMap viewport={viewport} setViewport={setViewport} markers={tripData?.markers} routeGeojson={tripData?.routeGeojson} />
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
};

export default AITripPlannerPage;
