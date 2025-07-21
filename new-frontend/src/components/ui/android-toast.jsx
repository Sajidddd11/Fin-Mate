import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { CheckCircle, XCircle, Download, FileText } from 'lucide-react';

const AndroidToast = ({ message, type = 'success', isVisible, onClose }) => {
  const [isShowing, setIsShowing] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsShowing(true);
      const timer = setTimeout(() => {
        setIsShowing(false);
        setTimeout(() => onClose(), 300); // Wait for animation to complete
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  if (!isAndroid) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'download':
        return <Download className="h-5 w-5 text-blue-500" />;
      case 'file':
        return <FileText className="h-5 w-5 text-purple-500" />;
      default:
        return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'download':
        return 'bg-blue-50 border-blue-200';
      case 'file':
        return 'bg-purple-50 border-purple-200';
      default:
        return 'bg-green-50 border-green-200';
    }
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[9999]">
      <div
        className={`${getBgColor()} border rounded-lg shadow-lg p-4 transform transition-all duration-300 ${
          isShowing ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
        }`}
      >
        <div className="flex items-center space-x-3">
          {getIcon()}
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">{message}</p>
          </div>
          <button
            onClick={() => {
              setIsShowing(false);
              setTimeout(() => onClose(), 300);
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AndroidToast; 