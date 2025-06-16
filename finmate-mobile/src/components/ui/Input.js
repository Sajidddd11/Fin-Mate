import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Text } from 'react-native-paper';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import { borderRadius, colors, spacing } from '../../theme';

const Input = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  error,
  touched,
  helperText,
  style,
  containerStyle,
  leftIcon,
  rightIcon,
  onBlur,
  onFocus,
  multiline = false,
  numberOfLines = 1,
  maxLength,
  disabled = false,
  ...rest
}) => {
  const [isFocused, setIsFocused] = useState(false);
  
  // Animation values
  const focusAnim = useSharedValue(0);
  const errorAnim = useSharedValue(0);
  
  // Handle focus and blur
  const handleFocus = (e) => {
    setIsFocused(true);
    focusAnim.value = withTiming(1, { duration: 200, easing: Easing.bezier(0.4, 0, 0.2, 1) });
    onFocus && onFocus(e);
  };
  
  const handleBlur = (e) => {
    setIsFocused(false);
    focusAnim.value = withTiming(0, { duration: 200, easing: Easing.bezier(0.4, 0, 0.2, 1) });
    onBlur && onBlur(e);
  };
  
  // Trigger error animation when error changes
  React.useEffect(() => {
    if (error && touched) {
      errorAnim.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 100 }),
        withTiming(1, { duration: 100 }),
      );
    }
  }, [error, touched]);
  
  // Animated styles
  const containerAnimStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: withDelay(
            0,
            withSequence(
              withTiming(error && touched ? -4 : 0, { duration: 50 }),
              withTiming(error && touched ? 4 : 0, { duration: 100 }),
              withTiming(error && touched ? -2 : 0, { duration: 100 }),
              withTiming(error && touched ? 0 : 0, { duration: 50 }),
            )
          ),
        },
      ],
    };
  }, [error, touched]);
  
  const borderAnimStyle = useAnimatedStyle(() => {
    let borderColor;
    
    if (error && touched) {
      borderColor = colors.status.error;
    } else if (isFocused) {
      borderColor = colors.primary.main;
    } else {
      borderColor = colors.neutral.border;
    }
    
    return {
      borderColor: withTiming(borderColor, { duration: 200 }),
      borderWidth: withTiming(isFocused ? 2 : 1, { duration: 200 }),
    };
  }, [isFocused, error, touched]);
  
  // Determine if we should show helper text or error
  const showError = error && touched;
  const showHelper = helperText && !showError;
  
  return (
    <Animated.View style={[styles.container, containerStyle, containerAnimStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      
      <Animated.View style={[styles.inputContainer, borderAnimStyle]}>
        {leftIcon && <View style={styles.iconContainer}>{leftIcon}</View>}
        
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={handleFocus}
          onBlur={handleBlur}
          multiline={multiline}
          numberOfLines={numberOfLines}
          maxLength={maxLength}
          editable={!disabled}
          style={[
            styles.input,
            {
              height: multiline ? numberOfLines * 20 + 16 : 56,
            },
            style,
          ]}
          placeholderTextColor={colors.neutral.placeholder}
          selectionColor={colors.primary.main}
          {...rest}
        />
        
        {rightIcon && <View style={styles.iconContainer}>{rightIcon}</View>}
      </Animated.View>
      
      {showError && (
        <Text style={styles.errorText}>{error}</Text>
      )}
      
      {showHelper && (
        <Text style={styles.helperText}>{helperText}</Text>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    width: '100%',
  },
  label: {
    fontSize: 14,
    marginBottom: spacing.xs,
    color: colors.neutral.text.primary,
    fontWeight: '500',
    fontFamily: 'Poppins-Medium',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral.white,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.neutral.text.primary,
    fontFamily: 'Poppins-Regular',
  },
  iconContainer: {
    paddingHorizontal: spacing.md,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: colors.status.error,
    fontSize: 12,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
    fontFamily: 'Poppins-Regular',
  },
  helperText: {
    color: colors.neutral.text.secondary,
    fontSize: 12,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
    fontFamily: 'Poppins-Regular',
  },
});

export default Input; 