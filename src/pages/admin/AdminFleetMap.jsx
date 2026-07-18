import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactMapGL, { Marker, Popup, Source, Layer } from '@goongmaps/goong-map-react';
import '@goongmaps/goong-js/dist/goong-js.css';
import { Battery, Zap, MapPin, RefreshCw, Navigation, Car } from 'lucide-react';
import { getAllVehiclesApi } from '../../api/vehicleApi';
import { getBookingByCodeApi } from '../../api/bookingApi';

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

const calculateBearing = (lat1, lng1, lat2, lng2) => {
    const toRad = (degree) => (degree * Math.PI) / 180;
    const toDeg = (rad) => (rad * 180) / Math.PI;

    const dLon = toRad(lng2 - lng1);
    const y = Math.sin(dLon) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
              Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
    const brng = toDeg(Math.atan2(y, x));
    return (brng + 360) % 360;
};

// Reverse geocoding using Goong API
const reverseGeocode = async (lat, lng) => {
    try {
        const apiKey = import.meta.env.VITE_GOONG_API_KEY;
        if (!apiKey) return 'Thiếu API Key Goong';

        const response = await fetch(
            `https://rsapi.goong.io/Geocode?latlng=${lat},${lng}&api_key=${apiKey}`,
            { headers: { 'Accept-Language': 'vi' } }
        );
        const data = await response.json();
        return data.results?.[0]?.formatted_address || 'Không xác định';
    } catch (error) {
        console.error('Geocoding error:', error);
        return 'Không thể xác định địa chỉ';
    }
};

const AdminFleetMap = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [addresses, setAddresses] = useState({});
    const [filter, setFilter] = useState('ALL');
    const [routeGeojson, setRouteGeojson] = useState(null);

    const prevPositionsRef = useRef({});

    const [viewport, setViewport] = useState({
        latitude: 10.84996,
        longitude: 106.771553,
        zoom: 12,
        bearing: 0,
        pitch: 0
    });

    // Fetch vehicles
    const fetchVehicles = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getAllVehiclesApi({ page: 0, size: 100 });
            let vehicleData = response.data.data.content || [];
            
            // Lọc chỉ lấy những xe đang chạy đơn (có currentBookingId)
            vehicleData = vehicleData.filter(v => v.currentBookingId && v.currentBookingId.trim() !== '');
            
            const newPositions = { ...prevPositionsRef.current };
            vehicleData.forEach(v => {
                if (v.currentState?.latitude && v.currentState?.longitude) {
                   const old = newPositions[v.id];
                   let bearing = old ? old.bearing : 0;
                   if (old && (old.lat !== v.currentState.latitude || old.lng !== v.currentState.longitude)) {
                      bearing = calculateBearing(old.lat, old.lng, v.currentState.latitude, v.currentState.longitude);
                   }
                   newPositions[v.id] = { lat: v.currentState.latitude, lng: v.currentState.longitude, bearing };
                }
            });
            prevPositionsRef.current = newPositions;
            setVehicles(vehicleData);
            
            // Tự động cập nhật thông tin trong popup của xe đang được chọn
            setSelectedVehicle(prev => {
                if (!prev) return null;
                const updated = vehicleData.find(v => v.id === prev.id);
                return updated || prev;
            });

            // Fetch addresses for vehicles with GPS data
            vehicleData.forEach(async (vehicle) => {
                if (vehicle.currentState?.latitude && vehicle.currentState?.longitude) {
                    if (!addresses[vehicle.id]) {
                        const address = await reverseGeocode(
                            vehicle.currentState.latitude,
                            vehicle.currentState.longitude
                        );
                        setAddresses(prev => ({ ...prev, [vehicle.id]: address }));
                    }
                }
            });
        } catch (error) {
            console.error('Error fetching vehicles:', error);
        } finally {
            setLoading(false);
        }
    }, [addresses]);

    // Initial fetch
    useEffect(() => {
        fetchVehicles();
    }, [fetchVehicles]);

    // Auto-refresh always enabled every 5 seconds
    useEffect(() => {
        const interval = setInterval(fetchVehicles, 5000);
        return () => clearInterval(interval);
    }, [fetchVehicles]);

    // Fetch route when vehicle is selected
    useEffect(() => {
        if (!selectedVehicle || !selectedVehicle.currentBookingId) {
            setRouteGeojson(null);
            return;
        }
        const fetchRoute = async () => {
            try {
                const bookingRes = await getBookingByCodeApi(selectedVehicle.currentBookingId);
                const booking = bookingRes.data.data;
                if (!booking.dropoffLatitude || !booking.dropoffLongitude) return;

                const startLat = booking.pickupLatitude || selectedVehicle.currentState?.latitude;
                const startLng = booking.pickupLongitude || selectedVehicle.currentState?.longitude;
                if (!startLat || !startLng) return;

                const apiKey = import.meta.env.VITE_GOONG_API_KEY;
                const url = `https://rsapi.goong.io/Direction?origin=${startLat},${startLng}&destination=${booking.dropoffLatitude},${booking.dropoffLongitude}&vehicle=car&api_key=${apiKey}`;

                const response = await fetch(url);
                const data = await response.json();
                if (data.routes && data.routes.length > 0) {
                    const encoded = data.routes[0].overview_polyline.points;
                    const coordinates = decodePolyline(encoded);

                    setRouteGeojson({
                        type: 'Feature',
                        properties: {},
                        geometry: {
                            type: 'LineString',
                            coordinates: coordinates
                        }
                    });
                }
            } catch (e) {
                console.error("Error fetching route", e);
            }
        };
        fetchRoute();
    }, [selectedVehicle]);

    // Filter vehicles
    const filteredVehicles = vehicles.filter(v => {
        if (filter === 'ALL') return true;
        if (filter === 'WITH_GPS') return v.currentState?.latitude && v.currentState?.longitude;
        return v.status === filter;
    });

    const getStatusLabel = (status) => {
        const labels = {
            AVAILABLE: 'Sẵn sàng',
            IN_USE: 'Đang dùng',
            MAINTENANCE: 'Bảo trì',
            CHARGING: 'Đang sạc',
        };
        return labels[status] || status;
    };

    const getStatusColor = (status) => {
        const colors = {
            AVAILABLE: 'bg-green-500',
            IN_USE: 'bg-blue-500',
            MAINTENANCE: 'bg-red-500',
            CHARGING: 'bg-yellow-500',
        };
        return colors[status] || 'bg-gray-500';
    };

    return (
        <div className="h-full flex flex-col">
            {/* Header Controls */}
            <div className="bg-white p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4 z-10 relative">
                <div className="flex items-center gap-4">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        <Navigation className="text-blue-600" size={24} />
                        GPS Tracking - Theo dõi vị trí xe
                    </h2>
                    <span className="text-sm text-gray-500">
                        {filteredVehicles.filter(v => v.currentState?.latitude).length}/{vehicles.length} xe có GPS
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {/* Filter dropdown */}
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                        <option value="ALL">Tất cả xe</option>
                        <option value="WITH_GPS">Chỉ xe có GPS</option>
                        <option value="AVAILABLE">🟢 Sẵn sàng</option>
                        <option value="IN_USE">🔵 Đang dùng</option>
                        <option value="CHARGING">🟡 Đang sạc</option>
                        <option value="MAINTENANCE">🔴 Bảo trì</option>
                    </select>

                    {/* Manual refresh */}
                    <button
                        onClick={fetchVehicles}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700 transition disabled:opacity-50"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Map Container */}
            <div className="flex-1 relative rounded-b-xl overflow-hidden bg-gray-100 min-h-[500px]">
                <ReactMapGL
                    {...viewport}
                    width="100%"
                    height="100%"
                    goongApiAccessToken={import.meta.env.VITE_GOONG_MAPTILES_KEY}
                    mapStyle="https://tiles.goong.io/assets/goong_map_web.json"
                    onViewportChange={(nextViewport) => setViewport(nextViewport)}
                >
                    {routeGeojson && (
                        <Source id="route-source" type="geojson" data={routeGeojson}>
                            <Layer
                                id="route-layer"
                                type="line"
                                layout={{
                                    'line-join': 'round',
                                    'line-cap': 'round'
                                }}
                                paint={{
                                    'line-color': '#3b82f6',
                                    'line-width': 5,
                                    'line-opacity': 0.8
                                }}
                            />
                        </Source>
                    )}

                    {filteredVehicles.map((vehicle) => {
                        if (!vehicle.currentState?.latitude || !vehicle.currentState?.longitude) {
                            return null;
                        }

                        const bearing = prevPositionsRef.current[vehicle.id]?.bearing || 0;
                        const batteryLevel = vehicle.currentState.batteryLevel || 0;
                        
                        const statusColors = {
                          AVAILABLE: '#22c55e',
                          IN_USE: '#3b82f6',
                          MAINTENANCE: '#ef4444',
                          CHARGING: '#eab308',
                        };
                        const color = statusColors[vehicle.status] || '#6b7280';
                        const batteryColor = batteryLevel < 20 ? '#ef4444' : (batteryLevel < 50 ? '#eab308' : '#22c55e');

                        return (
                            <Marker
                                key={vehicle.id}
                                latitude={vehicle.currentState.latitude}
                                longitude={vehicle.currentState.longitude}
                                offsetLeft={-20}
                                offsetTop={-20}
                            >
                                <div 
                                  className="cursor-pointer transition-transform duration-500 ease-linear"
                                  onClick={() => setSelectedVehicle(vehicle)}
                                  style={{ transform: `rotate(${bearing}deg)` }}
                                >
                                  <div style={{
                                    width: '40px', height: '40px',
                                    background: color,
                                    borderRadius: '50% 50% 50% 0',
                                    border: '3px solid white',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                  }}>
                                    <span style={{ transform: 'rotate(-45deg)', color: 'white', fontSize: '16px' }}>🚗</span>
                                  </div>
                                  <div style={{
                                    position: 'absolute', top: '-8px', right: '-8px',
                                    background: batteryColor,
                                    border: '2px solid white', borderRadius: '8px',
                                    padding: '2px 4px', fontSize: '10px', fontWeight: 'bold',
                                    color: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                                    transform: `rotate(-${bearing}deg)` // Giữ pin không bị xoay lộn ngược
                                  }}>
                                    {batteryLevel}%
                                  </div>
                                </div>
                            </Marker>
                        );
                    })}

                    {selectedVehicle && (
                        <Popup
                            latitude={selectedVehicle.currentState.latitude}
                            longitude={selectedVehicle.currentState.longitude}
                            closeButton={true}
                            closeOnClick={false}
                            onClose={() => setSelectedVehicle(null)}
                            anchor="top"
                            offsetTop={20}
                        >
                            <div className="p-2 min-w-[280px]">
                                {/* Header */}
                                <div className="flex items-center gap-2 mb-3">
                                    <Car className="text-blue-600" size={20} />
                                    <div>
                                        <h3 className="font-bold text-gray-800">
                                            {selectedVehicle.model?.name || 'Unknown Model'}
                                        </h3>
                                        <p className="text-sm text-gray-500">{selectedVehicle.plateNumber}</p>
                                    </div>
                                    <span className={`ml-auto px-2 py-1 text-xs font-bold text-white rounded ${getStatusColor(selectedVehicle.status)}`}>
                                        {getStatusLabel(selectedVehicle.status)}
                                    </span>
                                </div>

                                {/* Battery & Speed */}
                                <div className="flex items-center gap-4 mb-3">
                                    <div className="flex items-center gap-1">
                                        <Battery
                                            size={16}
                                            className={selectedVehicle.currentState.batteryLevel < 20 ? 'text-red-500' : 'text-green-500'}
                                        />
                                        <span className="font-medium">{selectedVehicle.currentState.batteryLevel}%</span>
                                        {selectedVehicle.currentState.isCharging && (
                                            <Zap size={14} className="text-yellow-500 animate-pulse" />
                                        )}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        🚀 {selectedVehicle.currentState.speedKmh?.toFixed(1) || 0} km/h
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        📏 {selectedVehicle.odometerKm?.toFixed(0) || 0} km
                                    </div>
                                </div>

                                {/* GPS Coordinates */}
                                <div className="bg-gray-50 rounded-lg p-2 mb-2">
                                    <div className="flex items-start gap-2">
                                        <MapPin size={16} className="text-red-500 mt-0.5" />
                                        <div className="text-xs">
                                            <div className="font-mono text-gray-700">
                                                {selectedVehicle.currentState.latitude.toFixed(6)}, {selectedVehicle.currentState.longitude.toFixed(6)}
                                            </div>
                                            <div className="text-gray-500 mt-1">
                                                {addresses[selectedVehicle.id] || 'Đang tải địa chỉ...'}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Last Update */}
                                <div className="text-xs text-gray-400 text-right">
                                    Cập nhật: {selectedVehicle.currentState.lastUpdatedAt
                                        ? new Date(selectedVehicle.currentState.lastUpdatedAt).toLocaleString('vi-VN')
                                        : 'N/A'
                                    }
                                </div>
                            </div>
                        </Popup>
                    )}
                </ReactMapGL>

                {/* Legend */}
                <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 z-10">
                    <h4 className="font-bold text-sm text-gray-700 mb-2">Chú thích</h4>
                    <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-green-500"></span>
                            <span>Sẵn sàng ({vehicles.filter(v => v.status === 'AVAILABLE').length})</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                            <span>Đang dùng ({vehicles.filter(v => v.status === 'IN_USE').length})</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                            <span>Đang sạc ({vehicles.filter(v => v.status === 'CHARGING').length})</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-red-500"></span>
                            <span>Bảo trì ({vehicles.filter(v => v.status === 'MAINTENANCE').length})</span>
                        </div>
                    </div>
                </div>

                {/* Loading overlay */}
                {loading && !autoRefresh && (
                    <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-lg">
                            <RefreshCw className="animate-spin text-blue-600" size={20} />
                            <span>Đang tải dữ liệu...</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Vehicle List Sidebar (Optional - shows when no vehicle selected) */}
            <div className="bg-white border-t border-gray-200 p-3 z-10 relative">
                <div className="flex gap-2 overflow-x-auto pb-2">
                    {filteredVehicles.slice(0, 10).map((vehicle) => (
                        <div
                            key={vehicle.id}
                            onClick={() => {
                                setSelectedVehicle(vehicle);
                                setViewport({
                                    ...viewport,
                                    latitude: vehicle.currentState.latitude,
                                    longitude: vehicle.currentState.longitude,
                                    zoom: 16
                                });
                            }}
                            className={`flex-shrink-0 p-2 rounded-lg border cursor-pointer transition hover:shadow-md ${selectedVehicle?.id === vehicle.id
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 bg-gray-50'
                                }`}
                        >
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${getStatusColor(vehicle.status)}`}></span>
                                <span className="font-medium text-sm">{vehicle.plateNumber}</span>
                                {vehicle.currentState?.batteryLevel && (
                                    <span className="text-xs text-gray-500">{vehicle.currentState.batteryLevel}%</span>
                                )}
                                {!vehicle.currentState?.latitude && (
                                    <span className="text-xs text-red-500">No GPS</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AdminFleetMap;
