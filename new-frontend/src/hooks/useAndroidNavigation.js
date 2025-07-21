import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import appConfig from '@/config/appConfig';

export const useAndroidNavigation = () => {
  const { isAuthenticated, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();
  const hasHandledInitialNavigation = useRef(false);
  const initialPath = useRef(location.pathname);

  useEffect(() => {
    // Debug logging
    console.log('useAndroidNavigation effect:', {
      isAuthenticated,
      isLoading,
      currentPath: location.pathname,
      initialPath: initialPath.current,
      hasHandledInitialNavigation: hasHandledInitialNavigation.current,
      skipLandingPage: appConfig.android.skipLandingPage,
      isAndroid: window.Capacitor?.getPlatform?.() === 'android'
    });

    // Only apply Android-specific routing if configured and we're actually on Android
    if (!appConfig.android.skipLandingPage || window.Capacitor?.getPlatform?.() !== 'android') {
      console.log('useAndroidNavigation: Not on Android or skipLandingPage disabled, skipping');
      return;
    }

    // Don't redirect while authentication is loading
    if (isLoading) {
      console.log('useAndroidNavigation: Still loading, waiting');
      return;
    }

    // Only handle initial navigation once and only if we're on the landing page
    if (hasHandledInitialNavigation.current || location.pathname !== '/') {
      console.log('useAndroidNavigation: Already handled navigation or not on landing page, skipping');
      return;
    }

    // Check if we're on the landing page (root path) and this is the initial load
    if (location.pathname === '/' && initialPath.current === '/') {
      console.log('useAndroidNavigation: On landing page, handling initial navigation');
      hasHandledInitialNavigation.current = true;
      
      if (isAuthenticated) {
        console.log('useAndroidNavigation: User authenticated, redirecting to dashboard');
        // User is logged in, redirect to dashboard
        navigate('/dashboard', { replace: true });
      } else {
        console.log('useAndroidNavigation: User not authenticated, redirecting to auth');
        // User is not logged in, redirect to auth
        navigate('/auth', { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, navigate, location.pathname]);

  return {
    hasHandledInitialNavigation: hasHandledInitialNavigation.current,
    isAndroid: window.Capacitor?.getPlatform?.() === 'android'
  };
}; 