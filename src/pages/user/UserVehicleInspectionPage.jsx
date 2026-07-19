import React, { useState } from 'react';
import { ShieldCheck, ChevronRight, CheckCircle2 } from 'lucide-react';
import CameraCapture from '../../component/user/AIVehicleInspection/CameraCapture';
import InspectionAnalyzer from '../../component/user/AIVehicleInspection/InspectionAnalyzer';
import DamageReportForm from '../../component/user/AIVehicleInspection/DamageReportForm';

const UserVehicleInspectionPage = () => {
  const [step, setStep] = useState(1);
  const [capturedImage, setCapturedImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [reportGenerated, setReportGenerated] = useState(false);

  const handleImageCaptured = (img) => {
    setCapturedImage(img);
    setStep(2);
  };

  const handleAnalysisComplete = (result) => {
    setAnalysisResult(result);
    setStep(3);
  };

  const handleReportSubmit = (reportData) => {
    console.log("Final Report Submitted:", reportData);
    setReportGenerated(true);
  };

  const resetInspection = () => {
    setStep(1);
    setCapturedImage(null);
    setAnalysisResult(null);
    setReportGenerated(false);
  };

  const steps = [
    { id: 1, name: 'Chụp ảnh' },
    { id: 2, name: 'AI Phân tích' },
    { id: 3, name: 'Báo cáo' }
  ];

  return (
    <div className="p-4 lg:p-8 bg-gray-50 min-h-screen">
      
      {/* Header & Breadcrumb */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <ShieldCheck className="w-8 h-8 mr-3 text-blue-600" />
          AI Vehicle Inspection (Giám Định Xe)
        </h1>
        <p className="text-gray-500 mt-2 text-sm">
          Tự động phân tích hình ảnh để phát hiện hư hỏng khi nhận lại xe từ khách hàng.
        </p>
      </div>

      {/* Progress Stepper */}
      {!reportGenerated && (
        <div className="mb-8 flex items-center max-w-3xl">
          {steps.map((s, idx) => (
            <React.Fragment key={s.id}>
              <div className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                  step === s.id ? 'bg-blue-600 text-white shadow-md' :
                  step > s.id ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {step > s.id ? <CheckCircle2 size={16} /> : s.id}
                </div>
                <span className={`ml-2 text-sm font-medium ${step >= s.id ? 'text-gray-900' : 'text-gray-400'}`}>
                  {s.name}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-4 ${step > s.id ? 'bg-green-500' : 'bg-gray-200'}`}></div>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main Content Area */}
      <div className="max-w-4xl h-[600px]">
        {reportGenerated ? (
          <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col items-center justify-center text-center">
            <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={48} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Yêu cầu trả xe thành công!</h2>
            <p className="text-gray-500 mb-8 max-w-md">
              Cảm ơn bạn đã sử dụng dịch vụ. Hình ảnh giám định và tình trạng xe đã được gửi đến nhân viên để xác nhận bước cuối.
            </p>
            <button 
              onClick={() => window.location.href = '/user/booking'}
              className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
            >
              Về danh sách đặt xe
            </button>
          </div>
        ) : (
          <>
            {step === 1 && <CameraCapture onImageCaptured={handleImageCaptured} />}
            {step === 2 && <InspectionAnalyzer image={capturedImage} onComplete={handleAnalysisComplete} />}
            {step === 3 && <DamageReportForm image={capturedImage} result={analysisResult} onSubmit={handleReportSubmit} />}
          </>
        )}
      </div>

    </div>
  );
};

export default UserVehicleInspectionPage;
