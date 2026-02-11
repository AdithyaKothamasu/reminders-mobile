import { useReducedMotion } from '@/hooks/useReducedMotion';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type LoadingBlockProps = {
  width?: number;
  height?: number;
  borderRadius?: number;
  color?: string;
};

export function LoadingBlock({
  width = 160,
  height = 14,
  borderRadius = 8,
  color = 'rgba(107, 114, 128, 0.22)',
}: LoadingBlockProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(reducedMotion ? 1 : 0.45);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.9;
      return;
    }

    opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 750, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.45, { duration: 750, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    return { opacity: opacity.value };
  });

  return (
    <Animated.View
      style={[
        styles.block,
        animatedStyle,
        {
          width,
          height,
          borderRadius,
          backgroundColor: color,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  block: {
    overflow: 'hidden',
  },
});
