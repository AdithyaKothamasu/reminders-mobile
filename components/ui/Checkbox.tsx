import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { haptics } from '../../utils/haptics';
import { HapticTouchable } from './HapticTouchable';

interface CheckboxProps {
    checked: boolean;
    onToggle: () => void;
    color?: string;
    size?: number;
    accessibilityLabel?: string;
}

export function Checkbox({
    checked,
    onToggle,
    color = '#18181b',
    size = 22,
    accessibilityLabel,
}: CheckboxProps) {
    const progress = useSharedValue(checked ? 1 : 0);

    useEffect(() => {
        progress.value = withSpring(checked ? 1 : 0, {
            damping: 15,
            stiffness: 150,
        });
    }, [checked, progress]);

    const animatedContainerStyle = useAnimatedStyle(() => {
        const backgroundColor = interpolate(
            progress.value,
            [0, 1],
            [0, 1]
        );

        return {
            backgroundColor: backgroundColor === 1 ? color : 'transparent',
            borderColor: backgroundColor === 1 ? color : '#d1d5db',
        };
    });

    const animatedCheckStyle = useAnimatedStyle(() => {
        const scale = interpolate(progress.value, [0, 0.5, 1], [0, 1.2, 1]);
        const opacity = interpolate(progress.value, [0, 0.5, 1], [0, 1, 1]);

        return {
            transform: [{ scale }],
            opacity,
        };
    });

    const handlePress = () => {
        haptics.light();
        onToggle();
    };

    return (
        <HapticTouchable
            onPress={handlePress}
            activeOpacity={0.7}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={accessibilityLabel ?? 'Reminder completion'}
            accessibilityHint={checked ? 'Marks item as incomplete' : 'Marks item as complete'}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
            <Animated.View
                style={[
                    styles.container,
                    {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                    },
                    animatedContainerStyle,
                ]}
            >
                <Animated.View style={animatedCheckStyle}>
                    <Ionicons name="checkmark" size={size * 0.65} color="#FFFFFF" />
                </Animated.View>
            </Animated.View>
        </HapticTouchable>
    );
}

const styles = StyleSheet.create({
    container: {
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 2,
            },
            android: {
                elevation: 1,
            },
        }),
    },
});
