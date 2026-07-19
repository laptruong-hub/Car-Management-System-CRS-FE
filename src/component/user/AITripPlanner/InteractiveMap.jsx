import React from 'react';
import ReactMapGL, { Marker, NavigationControl, Source, Layer } from '@goongmaps/goong-map-react';
import { Map, AlertCircle } from 'lucide-react';

const InteractiveMap = ({ viewport, setViewport, markers, routeGeojson }) => {
  const GOONG_MAPTILES_KEY = import.meta.env.VITE_GOONG_MAPTILES_KEY;

  if (!GOONG_MAPTILES_KEY) {
    return (
      <div className="w-full h-full min-h-[400px] rounded-2xl overflow-hidden shadow-sm border border-gray-100 bg-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <Map className="w-16 h-16 text-gray-300 mb-4" />
        <h3 className="text-lg font-bold text-gray-700">Chưa Cấu Hình Bản Đồ</h3>
        <p className="text-gray-500 mt-2 max-w-md">
          Hệ thống cần <span className="font-semibold text-gray-700">VITE_GOONG_MAPTILES_KEY</span> trong file <code className="bg-gray-200 px-1 py-0.5 rounded">.env</code> để hiển thị bản đồ thực tế. 
        </p>
        <div className="mt-6 bg-blue-50 border border-blue-100 p-4 rounded-lg flex items-start text-left">
          <AlertCircle className="w-5 h-5 text-blue-500 mr-2 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-800">
            Nếu bạn đã có Key từ Goong Maps, vui lòng thêm nó vào file .env và khởi động lại Vite server. Nếu chưa, hãy bỏ qua thông báo này và tiếp tục test giao diện UI các phần khác.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[400px] rounded-2xl overflow-hidden shadow-sm border border-gray-100 bg-gray-50 relative">
      <ReactMapGL
        {...viewport}
        width="100%"
        height="100%"
        onViewportChange={(nextViewport) => setViewport(nextViewport)}
        goongApiAccessToken={GOONG_MAPTILES_KEY}
        mapStyle="https://tiles.goong.io/assets/goong_map_web.json"
      >
        <div style={{ position: 'absolute', right: 10, top: 10 }}>
          <NavigationControl />
        </div>
        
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

        {markers && markers.map((marker, index) => (
          <Marker 
            key={index} 
            latitude={marker.lat} 
            longitude={marker.lng} 
            offsetLeft={-16} 
            offsetTop={-32}
          >
            <div className="text-red-500 hover:text-red-600 transition-colors cursor-pointer" title={marker.title}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 drop-shadow-md" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            </div>
          </Marker>
        ))}
      </ReactMapGL>
    </div>
  );
};

export default InteractiveMap;
