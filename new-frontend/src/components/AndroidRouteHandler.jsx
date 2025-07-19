import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import appConfig from '@/config/appConfig';

const AndroidRouteHandler = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();
  const hasRedirected = useRef(false);

  useEffect(() => {
    // Only apply Android-specific routing if configured
    if (!appConfig.android.skipLandingPage) return;

    // Don't redirect while authentication is loading
    if (isLoading) return;

    // Only redirect once on initial load
    if (hasRedirected.current) return;

    // Check if we're on the landing page (root path)
    if (location.pathname === '/') {
      hasRedirected.current = true;
      
      if (isAuthenticated) {
        // User is logged in, redirect to dashboard
        navigate('/dashboard', { replace: true });
      } else {
        // User is not logged in, redirect to auth
        navigate('/auth', { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, navigate, location.pathname]);

  return children;
};

export default AndroidRouteHandler; 