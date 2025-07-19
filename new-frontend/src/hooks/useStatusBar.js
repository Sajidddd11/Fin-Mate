import { useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import statusBarService from '@/services/statusBarService';

export const useStatusBar = () => {
  const { theme } = useTheme();

  useEffect(() => {
    // Update status bar style based on app theme
    if (theme === 'dark') {
      // For dark theme: light status bar icons on dark background
      statusBarService.setDarkStyle();
    } else {
      // For light theme: dark status bar icons on light background
      statusBarService.setLightStyle();
    }
  }, [theme]);

  return {
    showStatusBar: statusBarService.show,
    hideStatusBar: statusBarService.hide,
  };
}; 