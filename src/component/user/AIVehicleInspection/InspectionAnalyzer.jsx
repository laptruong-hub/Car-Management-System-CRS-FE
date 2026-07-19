import React, { useState, useEffect } from 'react';
import { Scan, Search, Sparkles } from 'lucide-react';
import { analyzeDamageApi } from '../../../api/aiApi';

const InspectionAnalyzer = ({ image, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Khởi tạo AI Model...");

  useEffect(() => {
    let isMounted = true;
    const analyzeImage = async () => {
      setStatus("Đang tải ảnh lên máy chủ phân tích...");
      setProgress(20);
      try {
        const res = await analyzeDamageApi({ base64Image: image });
        if (isMounted) {
          setProgress(100);
          setStatus("Hoàn tất!");
          setTimeout(() => {
            onComplete(res.data);
          }, 800);
        }
      } catch (err) {
        console.error("AI Analysis failed:", err);
        if (isMounted) {
          setProgress(100);
          setStatus("Phân tích thất bại. Sử dụng dự phòng.");
          setTimeout(() => {
            onComplete({
              hasDamage: true,
              damages: [
                { id: 1, type: 'Lỗi AI', location: 'Không xác định', severity: 'LOW', coords: { x: 0, y: 0, width: 0, height: 0 } }
              ],
              confidence: 0
            });
          }, 800);
        }
      }
    };
    
    analyzeImage();
    
    // Simulate progress bar moving until response comes
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev < 90) return prev + 5;
        return prev;
      });
      setStatus(prev => {
        if (prev === "Đang tải ảnh lên máy chủ phân tích...") return "Nhận diện vùng ngoại thất xe (Computer Vision)...";
        if (prev === "Nhận diện vùng ngoại thất xe (Computer Vision)...") return "Quét các vết xước và móp méo...";
        if (prev === "Quét các vết xước và móp méo...") return "Đánh giá mức độ nghiêm trọng...";
        return "Tổng hợp kết quả...";
      });
    }, 1500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [image, onComplete]);

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col items-center justify-center min-h-[400px]">
      
      <div className="relative w-64 h-48 mb-8 bg-gray-900 rounded-lg overflow-hidden shadow-xl border border-gray-200">
        <img src={image} alt="Analyzing" className="w-full h-full object-contain opacity-60" />
        
        {/* Scanner line animation */}
        <div 
          className="absolute left-0 right-0 h-1 bg-green-400 shadow-[0_0_15px_3px_rgba(74,222,128,0.6)]"
          style={{
            top: `${progress}%`,
            transition: 'top 0.5s ease-out',
            opacity: progress === 100 ? 0 : 1
          }}
        />

        {/* Scan overlay grid */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        
        {/* Corner markers */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-blue-400"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-blue-400"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-blue-400"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-blue-400"></div>
      </div>

      <div className="text-center w-full max-w-md">
        <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center justify-center">
          <Sparkles className="w-5 h-5 mr-2 text-blue-500" />
          AI Đang Phân Tích
        </h3>
        
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
          <div 
            className="h-full bg-blue-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <p className="text-sm font-medium text-gray-600 h-6">
          {status}
        </p>
      </div>

    </div>
  );
};

export default InspectionAnalyzer;
