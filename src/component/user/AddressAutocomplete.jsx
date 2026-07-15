import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, X } from 'lucide-react';

export default function AddressAutocomplete({ 
  label, 
  placeholder, 
  value, 
  onChange, 
  onLocationSelect 
}) {
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const timeoutRef = useRef(null);

  // Sync prop value
  useEffect(() => {
    if (value !== query && !showDropdown) {
      setQuery(value || '');
    }
  }, [value]);

  const searchPlaces = async (text) => {
    if (!text.trim()) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const apiKey = import.meta.env.VITE_GOONG_API_KEY;
      const res = await fetch(`https://rsapi.goong.io/Place/AutoComplete?api_key=${apiKey}&input=${encodeURIComponent(text)}`);
      const data = await res.json();
      if (data.status === 'OK') {
        setSuggestions(data.predictions);
      } else {
        setSuggestions([]);
      }
    } catch (err) {
      console.error(err);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const text = e.target.value;
    setQuery(text);
    onChange(text);
    setShowDropdown(true);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      searchPlaces(text);
    }, 500);
  };

  const handleSelect = async (place) => {
    setQuery(place.description);
    onChange(place.description);
    setShowDropdown(false);
    setLoading(true);

    try {
      const apiKey = import.meta.env.VITE_GOONG_API_KEY;
      const res = await fetch(`https://rsapi.goong.io/Place/Detail?place_id=${place.place_id}&api_key=${apiKey}`);
      const data = await res.json();
      if (data.status === 'OK' && data.result?.geometry?.location) {
        onLocationSelect({
          lat: data.result.geometry.location.lat,
          lng: data.result.geometry.location.lng,
          address: place.description
        });
      }
    } catch (err) {
      console.error('Failed to get place detail', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5">
        <MapPin size={14} /> {label} *
      </label>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          onFocus={() => { if (query) setShowDropdown(true); }}
          onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
          className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
        />
        {query && (
          <button 
            type="button"
            onClick={() => { setQuery(''); onChange(''); setSuggestions([]); onLocationSelect(null); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showDropdown && (suggestions.length > 0 || loading) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-auto">
          {loading ? (
            <div className="p-3 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Đang tìm kiếm...
            </div>
          ) : (
            suggestions.map(s => (
              <div 
                key={s.place_id} 
                onClick={() => handleSelect(s)}
                className="p-3 hover:bg-green-50 cursor-pointer border-b border-gray-50 last:border-0 text-sm"
              >
                <div className="font-medium text-gray-800">{s.structured_formatting.main_text}</div>
                <div className="text-xs text-gray-500">{s.structured_formatting.secondary_text}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
