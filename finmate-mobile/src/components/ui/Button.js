import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button as PaperButton, Text } from 'react-native-paper';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { borderRadius, colors, spacing } from '../../theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const Button = ({
  mode = 'contained',
  gradient = false,
  gradientColors,
  size = 'medium',
  rounded = false,
  icon,
  loading = false,
  disabled = false,
  onPress,
  style,
  labelStyle,
  children,
  ...rest
}) => {
  // Animation for press feedback
  const scale = useSharedValue(1);
  
  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 10, stiffness: 300 });
  };
  
  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 10, stiffness: 300 });
  };
  
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });
  
  // Determine button size
  const buttonSize = {
    small: {
      height: 36,
      paddingHorizontal: spacing.md,
    },
    medium: {
      height: 48,
      paddingHorizontal: spacing.lg,
    },
    large: {
      height: 56,
      paddingHorizontal: spacing.xl,
    },
  }[size];
  
  // Determine button radius
  const buttonRadius = rounded ? borderRadius.round : borderRadius.md;
  
  // Determine gradient colors based on mode and disabled state
  const getGradientColors = () => {
    if (disabled) {
      return [colors.neutral.disabled, colors.neutral.disabled];
    }
    
    if (gradientColors) {
      return gradientColors;
    }
    
    switch (mode) {
      case 'contained':
        return colors.primary.gradient;
      case 'outlined':
        return ['transparent', 'transparent'];
      case 'text':
        return ['transparent', 'transparent'];
      default:
        return colors.primary.gradient;
    }
  };
  
  // Render button with or without gradient
  if (gradient && mode === 'contained') {
    return (
      <AnimatedTouchable
        onPress={!disabled && onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.8}
        style={[animatedStyle, styles.container, { borderRadius: buttonRadius }]}
      >
        <LinearGradient
          colors={getGradientColors()}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.gradientButton,
            buttonSize,
            { borderRadius: buttonRadius },
            style,
          ]}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={[styles.gradientText, labelStyle]}>Loading...</Text>
            </View>
          ) : (
            <View style={styles.contentContainer}>
              {icon && <View style={styles.iconContainer}>{icon}</View>}
              <Text style={[styles.gradientText, labelStyle]}>{children}</Text>
            </View>
          )}
        </LinearGradient>
      </AnimatedTouchable>
    );
  }
  
  // Use Paper Button for non-gradient buttons
  return (
    <Animated.View style={[animatedStyle, { borderRadius: buttonRadius }]}>
      <PaperButton
        mode={mode}
        icon={icon}
        loading={loading}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.button,
          buttonSize,
          { borderRadius: buttonRadius },
          style,
        ]}
        labelStyle={[styles.label, labelStyle]}
        contentStyle={styles.content}
        {...rest}
      >
        {children}
      </PaperButton>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  button: {
    justifyContent: 'center',
    marginVertical: spacing.xs,
  },
  gradientButton: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  content: {
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: spacing.sm,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  gradientText: {
    color: colors.primary.contrastText,
    fontWeight: '600',
    fontSize: 16,
    letterSpacing: 0.5,
  },
});

export default Button; 