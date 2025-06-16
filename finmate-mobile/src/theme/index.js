import { Platform } from 'react-native';
import { DefaultTheme, configureFonts } from 'react-native-paper';

// Modern color palette with deep gradients
export const colors = {
  // Primary colors
  primary: {
    main: '#3366FF',
    light: '#5E8AFF',
    dark: '#0039CB',
    gradient: ['#3366FF', '#5E8AFF'],
    contrastText: '#FFFFFF',
  },
  // Secondary colors
  secondary: {
    main: '#FF3366',
    light: '#FF6B8B',
    dark: '#C80039',
    gradient: ['#FF3366', '#FF6B8B'],
    contrastText: '#FFFFFF',
  },
  // Accent colors for highlights and CTAs
  accent: {
    main: '#00D68F',
    light: '#66FFB5',
    dark: '#00A376',
    gradient: ['#00D68F', '#66FFB5'],
    contrastText: '#FFFFFF',
  },
  // Neutral colors for backgrounds, text, etc.
  neutral: {
    white: '#FFFFFF',
    light: '#F5F7FF',
    background: '#F0F2F5',
    border: '#E4E9F2',
    disabled: '#C5CEE0',
    placeholder: '#8F9BB3',
    text: {
      primary: '#222B45',
      secondary: '#8F9BB3',
      disabled: '#C5CEE0',
    },
  },
  // Status colors
  status: {
    success: '#00E096',
    info: '#0095FF',
    warning: '#FFAA00',
    error: '#FF3D71',
  },
  // Dark mode colors
  dark: {
    background: '#222B45',
    surface: '#151A30',
    border: '#323F61',
    text: {
      primary: '#FFFFFF',
      secondary: '#B7C0D8',
    },
  },
};

// Font configuration
const fontConfig = {
  ios: {
    regular: {
      fontFamily: 'System',
      fontWeight: '400',
    },
    medium: {
      fontFamily: 'System',
      fontWeight: '500',
    },
    light: {
      fontFamily: 'System',
      fontWeight: '300',
    },
    thin: {
      fontFamily: 'System',
      fontWeight: '100',
    },
    bold: {
      fontFamily: 'System',
      fontWeight: '700',
    },
  },
  android: {
    regular: {
      fontFamily: 'sans-serif',
      fontWeight: 'normal',
    },
    medium: {
      fontFamily: 'sans-serif-medium',
      fontWeight: 'normal',
    },
    light: {
      fontFamily: 'sans-serif-light',
      fontWeight: 'normal',
    },
    thin: {
      fontFamily: 'sans-serif-thin',
      fontWeight: 'normal',
    },
    bold: {
      fontFamily: 'sans-serif',
      fontWeight: 'bold',
    },
  },
};

// Spacing system
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Border radius
export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 999,
};

// Shadows for elevation
export const shadows = {
  small: Platform.select({
    ios: {
      shadowColor: colors.neutral.text.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
    },
    android: {
      elevation: 2,
    },
  }),
  medium: Platform.select({
    ios: {
      shadowColor: colors.neutral.text.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 6,
    },
    android: {
      elevation: 4,
    },
  }),
  large: Platform.select({
    ios: {
      shadowColor: colors.neutral.text.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
    },
    android: {
      elevation: 8,
    },
  }),
};

// Custom theme extending Paper's DefaultTheme
export const theme = {
  ...DefaultTheme,
  dark: false,
  roundness: borderRadius.md,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary.main,
    accent: colors.accent.main,
    background: colors.neutral.background,
    surface: colors.neutral.white,
    text: colors.neutral.text.primary,
    placeholder: colors.neutral.placeholder,
    disabled: colors.neutral.disabled,
    error: colors.status.error,
    notification: colors.status.info,
  },
  fonts: configureFonts(fontConfig),
};

// Dark theme
export const darkTheme = {
  ...DefaultTheme,
  dark: true,
  roundness: borderRadius.md,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary.main,
    accent: colors.accent.main,
    background: colors.dark.background,
    surface: colors.dark.surface,
    text: colors.dark.text.primary,
    placeholder: colors.dark.text.secondary,
    disabled: colors.neutral.disabled,
    error: colors.status.error,
    notification: colors.status.info,
  },
  fonts: configureFonts(fontConfig),
};

export default theme; 