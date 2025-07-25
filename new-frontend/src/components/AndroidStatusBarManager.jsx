import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import statusBarService from '@/services/statusBarService';

/**
 * This component manages the Android status bar during navigation
 * to prevent it from refreshing/flickering when changing routes
 */
const AndroidStatusBarManager = () => {
  const location = useLocation();
  const isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  
  // Effect to handle route changes
  useEffect(() => {
    if (!isAndroid) return;
    
    // When route changes, ensure the status bar stays stable
    // without hiding/showing which causes the flicker
    const theme = localStorage.getItem('theme') || 'light';
    
    // Use a minimal approach to maintain the status bar style without refreshing
    if (theme === 'dark') {
      statusBarService.setDarkStyle(false);
    } else {
      statusBarService.setLightStyle(false);
    }
    
    console.log('AndroidStatusBarManager: Maintained status bar on route change to:', location.pathname);
  }, [location.pathname, isAndroid]);
  
  // This component doesn't render anything
  return null;
};

export default AndroidStatusBarManager; 