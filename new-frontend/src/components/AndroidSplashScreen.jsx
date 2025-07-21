import { useEffect, useState } from 'react';
import { useAuthContext } from '@/contexts/AuthContext';
import appConfig from '@/config/appConfig';

const AndroidSplashScreen = () => {
  const { isLoading } = useAuthContext();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Debug logging
    console.log('AndroidSplashScreen effect:', {
      isLoading,
      showSplashScreen: appConfig.android.showSplashScreen,
      isAndroid: window.Capacitor?.getPlatform?.() === 'android'
    });

    // Only show splash if configured and we're on Android
    if (!appConfig.android.showSplashScreen || window.Capacitor?.getPlatform?.() !== 'android') {
      console.log('AndroidSplashScreen: Not on Android or showSplashScreen disabled, hiding splash');
      setShowSplash(false);
      return;
    }

    // Wait for authentication to load
    if (isLoading) {
      console.log('AndroidSplashScreen: Still loading, showing splash');
      return;
    }

    // Hide splash after loading is complete
    console.log('AndroidSplashScreen: Loading complete, hiding splash');
    setShowSplash(false);
  }, [isLoading]);

  if (!showSplash || !appConfig.android.showSplashScreen || window.Capacitor?.getPlatform?.() !== 'android') {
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