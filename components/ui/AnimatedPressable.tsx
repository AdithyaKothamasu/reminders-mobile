import React from 'react';
import { Pressable, ViewStyle } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { haptics } from '../../utils/haptics';

interface AnimatedPressableProps {
    children: React.ReactNode;
    onPress: () => void;
    style?: ViewStyle | ViewStyle[];
    scaleValue?: number;
    disabled?: boolean;
    accessibilityLabel?: string;
    accessibilityRole?: 'button' | 'link' | 'checkbox' | 'none';
    accessibilityHint?: string;
    hapticFeedback?: boolean;
}

const AnimatedPressableComponent = Animated.createAnimatedComponent(Pressable);

/**
 * A pressable component with built-in scale animation for micro-interaction feedback.
 * Use this for cards, list items, and interactive elements that should feel tactile.
 */
export function AnimatedPressable({
    children,
    onPress,
    style,
    scaleValue = 0.97,
    disabled = false,
    accessibilityLabel,
    accessibilityRole = 'button',
    accessibilityHint,
    hapticFeedback = true,
}: AnimatedPressableProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        if (!disabled) {
            scale.value = withSpring(scaleValue, { damping: 15, stiffness: 300 });
        }
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    const handlePress = () => {
        if (!disabled) {
            if (hapticFeedback) {
                haptics.light();
            }
            onPress();
        }
    };

    return (
        <AnimatedPressableComponent
            style={[animatedStyle, style]}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            disabled={disabled}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityState={{ disabled }}
        >
            {children}
        </AnimatedPressableComponent>
    );
}
