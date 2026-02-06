import { useReducedMotion } from '@/hooks/useReducedMotion';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type LoadingDotsProps = {
  color?: string;
  size?: number;
  dotSpacing?: number;
};

type DotProps = {
  color: string;
  size: number;
  delay: number;
  reducedMotion: boolean;
};

function Dot({ color, size, delay, reducedMotion }: DotProps) {
  const progress = useSharedValue(0.4);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }

    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(0.4, { duration: 320, easing: Easing.in(Easing.quad) })
        ),
        -1,
        false
      )
    );
  }, [delay, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: progress.value,
      transform: [{ translateY: reducedMotion ? 0 : (1 - progress.value) * -4 }],
    };
  });

  return <Animated.View style={[styles.dot, animatedStyle, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]} />;
}

export function LoadingDots({ color = '#6b7280', size = 8, dotSpacing = 8 }: LoadingDotsProps) {
  const reducedMotion = useReducedMotion();

  return (
    <View style={[styles.container, { gap: dotSpacing }]}>
      <Dot color={color} size={size} delay={0} reducedMotion={reducedMotion} />
      <Dot color={color} size={size} delay={120} reducedMotion={reducedMotion} />
      <Dot color={color} size={size} delay={240} reducedMotion={reducedMotion} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {},
});
