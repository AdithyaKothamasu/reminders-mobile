import { haptics, HapticEvent } from '@/utils/haptics';
import React from 'react';
import { GestureResponderEvent, TouchableOpacity, TouchableOpacityProps } from 'react-native';

type HapticTouchableProps = TouchableOpacityProps & {
  hapticEvent?: HapticEvent | 'none';
  hapticTrigger?: 'pressIn' | 'press';
};

export function HapticTouchable({
  hapticEvent = 'light',
  hapticTrigger = 'pressIn',
  onPress,
  onPressIn,
  accessible,
  accessibilityRole,
  ...props
}: HapticTouchableProps) {
  const triggerHaptic = () => {
    if (hapticEvent === 'none') {
      return;
    }

    haptics[hapticEvent]();
  };

  const handlePressIn = (event: GestureResponderEvent) => {
    if (hapticTrigger === 'pressIn') {
      triggerHaptic();
    }

    onPressIn?.(event);
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (hapticTrigger === 'press') {
      triggerHaptic();
    }

    onPress?.(event);
  };

  return (
    <TouchableOpacity
      {...props}
      accessible={accessible ?? Boolean(onPress || onPressIn)}
      accessibilityRole={accessibilityRole ?? (onPress ? 'button' : undefined)}
      onPressIn={handlePressIn}
      onPress={handlePress}
    />
  );
}
