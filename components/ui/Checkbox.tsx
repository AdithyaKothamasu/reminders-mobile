import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withSequence,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { haptics } from '../../utils/haptics';
import { HapticTouchable } from './HapticTouchable';

interface CheckboxProps {
    checked: boolean;
    onToggle: () => void;
    color?: string;
    size?: number;
    accessibilityLabel?: string;
    showCelebration?: boolean;
}

// Celebration particle component
function CelebrationParticle({
    delay,
    angle,
    color,
    size,
}: {
    delay: number;
    angle: number;
    color: string;
    size: number;
}) {
    const progress = useSharedValue(0);
    const radius = size * 1.2;

    useEffect(() => {
        progress.value = withDelay(
            delay,
            withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) })
        );
    }, [delay, progress]);

    const animatedStyle = useAnimatedStyle(() => {
        const translateX = interpolate(progress.value, [0, 1], [0, Math.cos(angle) * radius]);
        const translateY = interpolate(progress.value, [0, 1], [0, Math.sin(angle) * radius]);
        const scale = interpolate(progress.value, [0, 0.3, 1], [0, 1, 0.3]);
        const opacity = interpolate(progress.value, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

        return {
            transform: [{ translateX }, { translateY }, { scale }],
            opacity,
        };
    });

    return (
        <Animated.View
            style={[
                styles.particle,
                {
                    backgroundColor: color,
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                },
                animatedStyle,
            ]}
        />
    );
}

export function Checkbox({
    checked,
    onToggle,
    color = '#18181b',
    size = 22,
    accessibilityLabel,
    showCelebration = true,
}: CheckboxProps) {
    const progress = useSharedValue(checked ? 1 : 0);
    const celebrationTrigger = useSharedValue(0);
    const wasChecked = useRef(checked);
    const [showParticles, setShowParticles] = React.useState(false);

    useEffect(() => {
        // Animate the main checkbox
        progress.value = withSpring(checked ? 1 : 0, {
            damping: 12,
            stiffness: 180,
        });

        // Trigger celebration when checking (not unchecking)
        if (checked && !wasChecked.current && showCelebration) {
            setShowParticles(true);
            celebrationTrigger.value = withSequence(
                withTiming(1, { duration: 10 }),
                withDelay(500, withTiming(0, { duration: 10 }))
            );
            // Hide particles after animation
            setTimeout(() => setShowParticles(false), 600);
        }
        wasChecked.current = checked;
    }, [checked, progress, celebrationTrigger, showCelebration]);

    const animatedContainerStyle = useAnimatedStyle(() => {
        const backgroundColor = interpolateColor(
            progress.value,
            [0, 1],
            ['transparent', color]
        );
        const borderColor = interpolateColor(
            progress.value,
            [0, 1],
            ['#d1d5db', color]
        );
        const scale = interpolate(progress.value, [0, 0.5, 1], [1, 1.15, 1]);

        return {
            backgroundColor,
            borderColor,
            transform: [{ scale }],
        };
    });

    const animatedCheckStyle = useAnimatedStyle(() => {
        const scale = interpolate(progress.value, [0, 0.5, 1], [0, 1.3, 1]);
        const opacity = interpolate(progress.value, [0, 0.3, 1], [0, 1, 1]);
        const rotate = interpolate(progress.value, [0, 0.5, 1], [-45, 15, 0]);

        return {
            transform: [{ scale }, { rotate: `${rotate}deg` }],
            opacity,
        };
    });

    const handlePress = () => {
        // Use success haptic for completion
        if (!checked) {
            haptics.medium();
        } else {
            haptics.light();
        }
        onToggle();
    };

    // Generate particle angles (6 particles evenly distributed)
    const particleAngles = Array.from({ length: 6 }, (_, i) => (i * Math.PI * 2) / 6);

    return (
        <View style={styles.wrapper}>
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

            {/* Celebration particles */}
            {showParticles && showCelebration && (
                <View style={styles.particleContainer}>
                    {particleAngles.map((angle, i) => (
                        <CelebrationParticle
                            key={i}
                            delay={i * 30}
                            angle={angle}
                            color={color}
                            size={size}
                        />
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'relative',
    },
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
    particleContainer: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
    },
    particle: {
        position: 'absolute',
    },
});
