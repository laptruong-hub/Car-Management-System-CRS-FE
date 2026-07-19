import React from 'react';
import { Coffee, Map, Camera, Utensils } from 'lucide-react';

const POIRecommendations = ({ pois }) => {
  if (!pois || pois.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'FOOD': return <Utensils className="w-4 h-4 text-orange-500" />;
      case 'CAFE': return <Coffee className="w-4 h-4 text-amber-700" />;
      case 'SCENERY': return <Camera className="w-4 h-4 text-emerald-500" />;
      default: return <Map className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="mb-6">
      <h3 className="text-lg font-bold mb-4 flex items-center text-gray-800">
        <Map className="w-5 h-5 mr-2 text-emerald-600" />
        Địa Điểm Gợi Ý
      </h3>
      <div className="flex flex-col space-y-3">
        {pois.map((poi, index) => (
          <div key={index} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-start hover:shadow-md transition-shadow cursor-pointer relative overflow-hidden group">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="p-2.5 bg-emerald-50/50 text-emerald-600 rounded-lg mr-4 flex-shrink-0 group-hover:bg-emerald-100 transition-colors">
              {getIcon(poi.type)}
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 text-sm mb-1">{poi.name}</h4>
              <p className="text-sm text-gray-600 leading-relaxed">{poi.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default POIRecommendations;
