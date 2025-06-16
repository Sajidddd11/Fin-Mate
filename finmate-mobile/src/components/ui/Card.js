import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Card as PaperCard, Text } from 'react-native-paper';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { borderRadius, colors, shadows, spacing } from '../../theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedView = Animated.createAnimatedComponent(View);

const Card = ({
  children,
  style,
  onPress,
  glassmorphism = false,
  gradient = false,
  gradientColors,
  borderColor,
  elevation = 2,
  animated = true,
  title,
  subtitle,
  ...rest
}) => {
  // Animation for press and hover feedback
  const scale = useSharedValue(1);
  
  const handlePressIn = () => {
    if (animated && onPress) {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    }
  };
  
  const handlePressOut = () => {
    if (animated && onPress) {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    }
  };
  
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  // Determine the appropriate shadow based on elevation
  const getShadow = () => {
    switch (elevation) {
      case 0:
        return {};
      case 1:
        return shadows.small;
      case 2:
        return shadows.medium;
      case 3:
      default:
        return shadows.large;
    }
  };

  // Determine border style
  const borderStyle = borderColor ? {
    borderWidth: 1,
    borderColor: borderColor,
  } : {};

  // Render card content
  const renderContent = () => (
    <>
      {(title || subtitle) && (
        <View style={styles.headerContainer}>
          {title && <Text style={styles.title}>{title}</Text>}
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      )}
      {children}
    </>
  );

  // Glassmorphism card
  if (glassmorphism) {
    const Wrapper = onPress ? AnimatedTouchable : AnimatedView;
    
    return (
      <Wrapper
        style={[
          animatedStyle,
          styles.container,
          { borderRadius: borderRadius.lg },
          getShadow(),
          borderStyle,
          style,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <BlurView
          intensity={60}
          tint="light"
          style={[styles.blurContainer, { borderRadius: borderRadius.lg }]}
        >
          <View style={styles.glassContent}>
            {renderContent()}
          </View>
        </BlurView>
      </Wrapper>
    );
  }

  // Gradient card
  if (gradient) {
    const defaultGradientColors = gradientColors || ['#ffffff', '#f7f9fc'];
    const Wrapper = onPress ? AnimatedTouchable : AnimatedView;
    
    return (
      <Wrapper
        style={[
          animatedStyle,
          styles.container,
          { borderRadius: borderRadius.lg },
          getShadow(),
          borderStyle,
          style,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={defaultGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientContainer, { borderRadius: borderRadius.lg }]}
        >
          {renderContent()}
        </LinearGradient>
      </Wrapper>
    );
  }

  // Standard card
  const WrapperComponent = onPress ? PaperCard : View;
  const wrapperProps = onPress ? {
    onPress,
    onPressIn: handlePressIn,
    onPressOut: handlePressOut,
  } : {};

  return (
    <Animated.View style={[animatedStyle, { borderRadius: borderRadius.lg }]}>
      <WrapperComponent
        {...wrapperProps}
        style={[
          styles.standardCard,
          { borderRadius: borderRadius.lg },
          getShadow(),
          borderStyle,
          style,
        ]}
        {...rest}
      >
        {renderContent()}
      </WrapperComponent>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    margin: spacing.sm,
  },
  standardCard: {
    backgroundColor: colors.neutral.white,
    padding: spacing.md,
    margin: spacing.sm,
  },
  blurContainer: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  glassContent: {
    padding: spacing.md,
  },
  gradientContainer: {
    padding: spacing.md,
  },
  headerContainer: {
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.neutral.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.neutral.text.secondary,
  },
});

export default Card; 