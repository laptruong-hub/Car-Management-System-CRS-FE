import React, { useState, useRef, useCallback } from 'react';
import { Camera, Upload, X, RefreshCw, CheckCircle2 } from 'lucide-react';

const CameraCapture = ({ onImageCaptured }) => {
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCameraMode, setIsCameraMode] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const startCamera = async () => {
    setIsCameraMode(true);
    setCapturedImage(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Lỗi khi mở camera:", err);
      alert("Không thể mở Camera. Vui lòng cấp quyền hoặc sử dụng chức năng tải ảnh lên.");
      setIsCameraMode(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraMode(false);
  };

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageUrl);
      stopCamera();
    }
  }, [stream]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetImage = () => {
    setCapturedImage(null);
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onImageCaptured(capturedImage);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold flex items-center text-gray-800">
          <Camera className="w-5 h-5 mr-2 text-blue-600" />
          Thu thập hình ảnh xe
        </h2>
        {isCameraMode && (
          <button onClick={stopCamera} className="p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-colors">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="flex-1 relative bg-gray-50 rounded-xl border-2 border-dashed border-gray-300 overflow-hidden flex flex-col items-center justify-center min-h-[350px]">
        
        {/* State 1: No Image, Not Camera Mode */}
        {!isCameraMode && !capturedImage && (
          <div className="text-center p-6">
            <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Camera size={32} />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Chụp hoặc Tải ảnh lên</h3>
            <p className="text-sm text-gray-500 mb-6 max-w-xs mx-auto">
              Chụp rõ nét các góc xe (đầu, đuôi, hông trái, hông phải) để AI phân tích chính xác nhất.
            </p>
            
            <div className="flex gap-4 justify-center">
              <button 
                onClick={startCamera}
                className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center shadow-sm"
              >
                <Camera size={18} className="mr-2" />
                Mở Camera
              </button>
              
              <label className="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center shadow-sm cursor-pointer">
                <Upload size={18} className="mr-2" />
                Tải ảnh lên
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        )}

        {/* State 2: Camera Active */}
        {isCameraMode && (
          <div className="absolute inset-0 bg-black flex flex-col">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            {/* Guide overlay */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-[80%] h-[70%] border-2 border-green-400 border-dashed opacity-50 rounded-lg relative">
                 <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded text-xs">
                    Căn chỉnh xe vào khung hình
                 </div>
              </div>
            </div>
            {/* Controls */}
            <div className="absolute bottom-6 left-0 right-0 flex justify-center">
              <button 
                onClick={capturePhoto}
                className="w-16 h-16 rounded-full bg-white border-4 border-gray-300 shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
              >
                <div className="w-12 h-12 rounded-full bg-white border border-gray-200"></div>
              </button>
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {/* State 3: Image Captured */}
        {capturedImage && (
          <div className="absolute inset-0 flex flex-col bg-black">
            <img 
              src={capturedImage} 
              alt="Captured vehicle" 
              className="w-full h-full object-contain"
            />
            
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex justify-center gap-4">
              <button 
                onClick={resetImage}
                className="px-4 py-2 bg-gray-700/80 text-white rounded-lg backdrop-blur hover:bg-gray-700 transition-colors flex items-center"
              >
                <RefreshCw size={18} className="mr-2" />
                Chụp lại
              </button>
              
              <button 
                onClick={handleConfirm}
                className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors flex items-center shadow-lg"
              >
                <CheckCircle2 size={18} className="mr-2" />
                Gửi AI Phân Tích
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
