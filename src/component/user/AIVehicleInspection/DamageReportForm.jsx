import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Edit3, DollarSign, Send } from 'lucide-react';

const DamageReportForm = ({ image, result, onSubmit }) => {
  const [damages, setDamages] = useState(result.damages || []);
  const [notes, setNotes] = useState('');

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'HIGH': return 'bg-red-100 text-red-700 border-red-200';
      case 'MEDIUM': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'LOW': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getSeverityBorder = (severity) => {
    switch (severity) {
      case 'HIGH': return 'border-red-500';
      case 'MEDIUM': return 'border-orange-500';
      case 'LOW': return 'border-yellow-500';
      default: return 'border-gray-500';
    }
  };

  const removeDamage = (id) => {
    const updatedDamages = damages.filter(d => d.id !== id);
    setDamages(updatedDamages);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      damages,
      notes,
      isClean: damages.length === 0
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col overflow-hidden">
      <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
        <h2 className="text-lg font-bold flex items-center text-gray-800">
          <ShieldAlert className="w-5 h-5 mr-2 text-blue-600" />
          Kết quả Giám định AI
        </h2>
        <div className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-md flex items-center">
          Độ tin cậy: {result.confidence}%
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar flex flex-col lg:flex-row gap-6">
        
        {/* Left Col: Image with bounding boxes */}
        <div className="w-full lg:w-1/2 flex flex-col">
          <div className="relative bg-gray-900 rounded-xl overflow-hidden border border-gray-200" style={{ paddingBottom: '75%' }}>
            <div className="absolute inset-0">
              <img src={image} alt="Inspected" className="w-full h-full object-contain" />
              
              {/* Bounding Boxes */}
              {damages.map(damage => (
                <div 
                  key={damage.id}
                  className={`absolute border-2 ${getSeverityBorder(damage.severity)} bg-white/20 shadow-sm cursor-pointer hover:bg-white/40 transition-colors group`}
                  style={{
                    top: `${damage.coords.y}%`,
                    left: `${damage.coords.x}%`,
                    width: `${damage.coords.width}%`,
                    height: `${damage.coords.height}%`,
                  }}
                >
                  <div className="absolute -top-6 left-0 bg-black/75 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    {damage.type}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-3 text-sm text-gray-500 flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 mr-1 text-yellow-500" />
            Vui lòng kiểm tra lại các vùng khoanh đỏ bởi AI
          </div>
        </div>

        {/* Right Col: Damage List & Form */}
        <div className="w-full lg:w-1/2 flex flex-col">
          <h3 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">Chi tiết hư hỏng ({damages.length})</h3>
          
          {damages.length === 0 ? (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl border border-green-200 flex flex-col items-center justify-center flex-1">
              <CheckCircle2 className="w-12 h-12 mb-2 text-green-500" />
              <p className="font-bold">Không phát hiện hư hỏng mới!</p>
              <p className="text-sm mt-1 text-center">Tình trạng xe hoàn hảo so với lúc giao.</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {damages.map(damage => (
                <div key={damage.id} className="bg-white border border-gray-200 p-3 rounded-xl hover:shadow-sm transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getSeverityColor(damage.severity)}`}>
                        {damage.severity}
                      </span>
                      <span className="font-semibold text-gray-800 text-sm">{damage.type}</span>
                    </div>
                    <button onClick={() => removeDamage(damage.id)} className="text-gray-400 hover:text-red-500 text-xs font-medium">
                      Bỏ qua
                    </button>
                  </div>
                  
                  <div className="text-xs text-gray-600 mb-2">
                    <span className="font-medium">Vị trí:</span> {damage.location}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                <Edit3 size={14} className="mr-1" /> Ghi chú thêm (Nếu có)
              </label>
              <textarea 
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                rows="2"
                placeholder="Nhập ghi chú cho khách hàng..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              ></textarea>
            </div>

            <button 
              onClick={handleSubmit}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center shadow-sm"
            >
              <Send size={18} className="mr-2" />
              Xác Nhận & Gửi Yêu Cầu Trả Xe
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DamageReportForm;
