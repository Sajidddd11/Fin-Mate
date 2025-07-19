import { useAndroidNavigation } from '@/hooks/useAndroidNavigation';

const AndroidRouteHandler = ({ children }) => {
  // Use the new hook for Android navigation
  const { hasHandledInitialNavigation, isAndroid } = useAndroidNavigation();

  // Debug logging
  console.log('AndroidRouteHandler render:', {
    hasHandledInitialNavigation,
    isAndroid
  });

  return children;
};

export default AndroidRouteHandler; 