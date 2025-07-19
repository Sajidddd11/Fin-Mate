import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import appConfig from '@/config/appConfig';

const AndroidSplashScreen = () => {
  const { isAuthenticated, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Only show splash if configured
    if (!appConfig.android.showSplashScreen) {
      setShowSplash(false);
      return;
    }

    // Wait for authentication to load
    if (isLoading) return;

    // Add a small delay for smooth transition
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/auth', { replace: true });
      }
      setShowSplash(false);
    }, 500); // 500ms delay for smooth transition

    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading, navigate]);

  if (!showSplash || !appConfig.android.showSplashScreen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-finmate-primary via-finmate-secondary to-finmate-accent">
      <div className="text-center text-white">
        {/* App Logo/Icon */}
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl font-bold text-finmate-primary">$</span>
          </div>
          <h1 className="text-2xl font-bold mb-2">Fin-Mate</h1>
          <p className="text-sm opacity-80">Your Financial Companion</p>
        </div>
        
        {/* Loading Spinner */}
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto"></div>
      </div>
    </div>
  );
};

export default AndroidSplashScreen; 