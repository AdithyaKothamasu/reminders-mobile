import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/Colors';
import { HapticTouchable } from '@/components/ui/HapticTouchable';
import { BlurView } from 'expo-blur';
import React, { useCallback, useEffect, useState } from 'react';
import { Dimensions, Modal, Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  height?: number;
  snapPoints?: number[];
  title?: string;
  backgroundColor?: string;
}

const OPEN_TIMING = {
  duration: 340,
  easing: Easing.out(Easing.cubic),
};

const SNAP_SPRING = {
  damping: 20,
  stiffness: 280,
  mass: 0.9,
  overshootClamping: true,
};

export const BottomSheet = ({
  visible,
  onClose,
  children,
  height,
  backgroundColor,
}: BottomSheetProps) => {
  const reducedMotion = useReducedMotion();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const sheetHeight = height || SCREEN_HEIGHT * 0.95;
  const sheetBg = backgroundColor || colors.background;
  const handleBg = backgroundColor ? '#48484A' : colors.border;

  const translateY = useSharedValue(SCREEN_HEIGHT);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.98);

  const [isVisible, setIsVisible] = useState(visible);

  const animateIn = useCallback(() => {
    setIsVisible(true);

    if (reducedMotion) {
      translateY.value = 0;
      opacity.value = 1;
      scale.value = 1;
      return;
    }

    translateY.value = withTiming(0, OPEN_TIMING);
    opacity.value = withTiming(1, { duration: 200 });
    scale.value = withTiming(1, OPEN_TIMING);
  }, [opacity, reducedMotion, scale, translateY]);

  const animateOut = useCallback(
    (notifyParent: boolean) => {
      if (reducedMotion) {
        translateY.value = sheetHeight + 36;
        opacity.value = 0;
        scale.value = 0.98;
        setIsVisible(false);

        if (notifyParent) {
          onClose();
        }
        return;
      }

      translateY.value = withTiming(sheetHeight + 36, { duration: 220 }, () => {
        runOnJS(setIsVisible)(false);
        if (notifyParent) {
          runOnJS(onClose)();
        }
      });
      opacity.value = withTiming(0, { duration: 180 });
      scale.value = withTiming(0.98, { duration: 180 });
    },
    [onClose, opacity, reducedMotion, scale, sheetHeight, translateY]
  );

  const requestClose = useCallback(() => {
    animateOut(true);
  }, [animateOut]);

  useEffect(() => {
    if (visible) {
      animateIn();
      return;
    }

    if (isVisible) {
      animateOut(false);
    }
  }, [animateIn, animateOut, isVisible, visible]);

  const pan = Gesture.Pan()
    .onChange((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
      }
    })
    .onFinalize((event) => {
      const shouldDismiss =
        event.translationY > sheetHeight / 3 || event.velocityY > 1100;

      if (shouldDismiss) {
        runOnJS(requestClose)();
        return;
      }

      if (reducedMotion) {
        translateY.value = 0;
        return;
      }

      translateY.value = withSpring(0, SNAP_SPRING);
      scale.value = withSpring(1, SNAP_SPRING);
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }, { scale: scale.value }],
    };
  });

  const backdropStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  if (!isVisible && !visible) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="none"
      onRequestClose={requestClose}
      statusBarTranslucent
    >
      <View style={styles.container}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <HapticTouchable
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={requestClose}
          >
            {Platform.OS === 'ios' ? (
              <BlurView intensity={26} tint="dark" style={StyleSheet.absoluteFill} />
            ) : (
              <View style={[StyleSheet.absoluteFill, styles.androidBackdrop]} />
            )}
          </HapticTouchable>
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            style={[
              styles.sheet,
              {
                height: sheetHeight,
                backgroundColor: sheetBg,
              },
              animatedStyle,
            ]}
          >
            <View style={styles.handleContainer}>
              <View style={[styles.handle, { backgroundColor: handleBg }]} />
            </View>
            {children}
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  androidBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#d1d5db',
  },
});
