import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Animated, {
    Easing,
    useAnimatedProps,
    useDerivedValue,
    useSharedValue,
    withDelay,
    withTiming
} from 'react-native-reanimated';
import { Circle, Line, Path, Svg } from 'react-native-svg';
import { colors, spacing } from '../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Helper function for interpolation outside of the component
const customInterpolate = (value, inputRange, outputRange) => {
  'worklet';
  if (value <= inputRange[0]) return outputRange[0];
  if (value >= inputRange[1]) return outputRange[1];
  return outputRange[0] + (value - inputRange[0]) * (outputRange[1] - outputRange[0]) / (inputRange[1] - inputRange[0]);
};

const AnimatedChart = ({
  data = [],
  width = SCREEN_WIDTH - 32,
  height = 200,
  lineColor = colors.primary.main,
  fillColor = `${colors.primary.main}20`,
  showDots = true,
  showGrid = true,
  animated = true,
  style,
  labelFormatter = (value) => `$${value.toFixed(2)}`,
  dateFormatter = (date) => new Date(date).toLocaleDateString(),
}) => {
  // Animation progress value
  const progress = useSharedValue(0);

  // Calculate min and max values for scaling
  const minValue = data.length > 0 ? Math.min(...data.map(item => item.value)) : 0;
  const maxValue = data.length > 0 ? Math.max(...data.map(item => item.value)) : 100;
  const range = maxValue - minValue;
  
  // Add padding to the min/max values for better visualization
  const paddedMin = Math.max(0, minValue - range * 0.1);
  const paddedMax = maxValue + range * 0.1;
  
  // Start animation when component mounts
  useEffect(() => {
    if (animated) {
      progress.value = 0;
      progress.value = withTiming(1, {
        duration: 1500,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      });
    } else {
      progress.value = 1;
    }
  }, [data, animated]);

  // Generate path for the line chart
  const generateLinePath = () => {
    'worklet';
    if (data.length === 0) return '';
    
    const stepX = width / (data.length - 1 || 1);
    
    return data.map((point, index) => {
      const x = index * stepX;
      const y = height - customInterpolate(
        point.value,
        [paddedMin, paddedMax],
        [0, height]
      );
      return `${index === 0 ? 'M' : 'L'} ${x},${y}`;
    }).join(' ');
  };

  // Generate path for the area under the line
  const generateAreaPath = () => {
    'worklet';
    if (data.length === 0) return '';
    
    const stepX = width / (data.length - 1 || 1);
    let path = '';
    
    // Start at the bottom left
    path += `M 0,${height} `;
    
    // Draw line to each point
    data.forEach((point, index) => {
      const x = index * stepX;
      const y = height - customInterpolate(
        point.value,
        [paddedMin, paddedMax],
        [0, height]
      );
      path += `L ${x},${y} `;
    });
    
    // Draw line to bottom right and close path
    path += `L ${width},${height} L 0,${height} Z`;
    
    return path;
  };

  // Animated props for the line path
  const animatedLineProps = useAnimatedProps(() => {
    const linePath = generateLinePath();
    return {
      d: linePath,
      strokeDashoffset: withTiming(0, { duration: 1000 }),
    };
  }, [data, width, height, paddedMin, paddedMax]);

  // Animated props for the area path
  const animatedAreaProps = useAnimatedProps(() => {
    const areaPath = generateAreaPath();
    return {
      d: areaPath,
      fillOpacity: withTiming(0.3, { duration: 1000 }),
    };
  }, [data, width, height, paddedMin, paddedMax]);

  // Generate grid lines
  const renderGridLines = () => {
    if (!showGrid) return null;
    
    const horizontalLines = 5;
    const verticalLines = Math.min(7, data.length);
    const gridElements = [];
    
    // Horizontal grid lines
    for (let i = 0; i <= horizontalLines; i++) {
      const y = (height / horizontalLines) * i;
      gridElements.push(
        <Line
          key={`h-${i}`}
          x1={0}
          y1={y}
          x2={width}
          y2={y}
          stroke={colors.neutral.border}
          strokeWidth={0.5}
          strokeDasharray="3,3"
        />
      );
      
      // Add value labels on the left side
      const value = paddedMax - ((paddedMax - paddedMin) / horizontalLines) * i;
      gridElements.push(
        <Text
          key={`h-label-${i}`}
          style={[
            styles.gridLabel,
            {
              position: 'absolute',
              left: -35,
              top: y - 10,
              width: 30,
              textAlign: 'right',
            },
          ]}
        >
          {labelFormatter(value)}
        </Text>
      );
    }
    
    // Vertical grid lines
    if (data.length > 1) {
      const step = Math.max(1, Math.floor(data.length / verticalLines));
      for (let i = 0; i < data.length; i += step) {
        const x = (width / (data.length - 1)) * i;
        gridElements.push(
          <Line
            key={`v-${i}`}
            x1={x}
            y1={0}
            x2={x}
            y2={height}
            stroke={colors.neutral.border}
            strokeWidth={0.5}
            strokeDasharray="3,3"
          />
        );
        
        // Add date labels at the bottom
        if (data[i].date) {
          gridElements.push(
            <Text
              key={`v-label-${i}`}
              style={[
                styles.gridLabel,
                {
                  position: 'absolute',
                  bottom: -25,
                  left: x - 20,
                  width: 40,
                  textAlign: 'center',
                },
              ]}
            >
              {dateFormatter(data[i].date)}
            </Text>
          );
        }
      }
    }
    
    return gridElements;
  };

  // Generate data point dots
  const renderDots = () => {
    if (!showDots || data.length === 0) return null;
    
    const stepX = width / (data.length - 1 || 1);
    
    return data.map((point, index) => {
      const x = index * stepX;
      const y = height - customInterpolate(
        point.value,
        [paddedMin, paddedMax],
        [0, height]
      );
      
      return (
        <AnimatedCircle
          key={`dot-${index}`}
          cx={x}
          cy={y}
          r={4}
          fill="white"
          stroke={lineColor}
          strokeWidth={2}
          opacity={useDerivedValue(() => {
            return withDelay(
              index * 100,
              withTiming(progress.value, { duration: 300 })
            );
          })}
        />
      );
    });
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.chartContainer}>
        {renderGridLines()}
        <Svg width={width} height={height}>
          <AnimatedPath
            animatedProps={animatedAreaProps}
            fill={fillColor}
            fillOpacity={0.3}
          />
          <AnimatedPath
            animatedProps={animatedLineProps}
            stroke={lineColor}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={animated ? `${width * 2}, ${width * 2}` : "0"}
          />
          {renderDots()}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.md,
  },
  chartContainer: {
    position: 'relative',
    marginLeft: 40,
    marginBottom: 30,
  },
  gridLabel: {
    fontSize: 10,
    color: colors.neutral.text.secondary,
  },
});

export default AnimatedChart; 