import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    WithSpringConfig,
} from 'react-native-reanimated';
import { haptics } from '../../utils/haptics';
import { HapticTouchable } from './HapticTouchable';

export interface SwipeAction {
    label: string;
    color: string;
    icon: ReactNode;
    onPress: () => void;
}

interface SwipeableRowProps {
    children: ReactNode;
    leftActions?: SwipeAction[];
    rightActions?: SwipeAction[];
    actionThreshold?: number;
}

export function SwipeableRow({
    children,
    leftActions = [],
    rightActions = [],
    actionThreshold = 75,
}: SwipeableRowProps) {
    const ACTION_WIDTH = 75;
    const translateX = useSharedValue(0);
    const hasTriggeredAction = useSharedValue(false);

    // Overdamped spring — snaps back without any bounce
    const NO_BOUNCE_SPRING: WithSpringConfig = {
        damping: 50,
        stiffness: 300,
        overshootClamping: true,
    };

    const closeRow = () => {
        translateX.value = withSpring(0, NO_BOUNCE_SPRING);
        hasTriggeredAction.value = false;
    };

    const panGesture = Gesture.Pan()
        .activeOffsetX([-16, 16])
        .failOffsetY([-12, 12])
        .onUpdate((event) => {
            const maxSwipe = 150;
            translateX.value = Math.max(
                -maxSwipe,
                Math.min(maxSwipe, event.translationX)
            );

            // Trigger haptic feedback when passing threshold
            if (Math.abs(translateX.value) > actionThreshold && !hasTriggeredAction.value) {
                hasTriggeredAction.value = true;
                runOnJS(haptics.light)();
            } else if (Math.abs(translateX.value) <= actionThreshold && hasTriggeredAction.value) {
                hasTriggeredAction.value = false;
            }
        })
        .onEnd(() => {
            const shouldOpenAction = Math.abs(translateX.value) > actionThreshold;

            if (shouldOpenAction) {
                const openingLeft = translateX.value > 0;
                const hasAction = openingLeft ? leftActions.length > 0 : rightActions.length > 0;
                translateX.value = withSpring(
                    hasAction ? (openingLeft ? ACTION_WIDTH : -ACTION_WIDTH) : 0,
                    NO_BOUNCE_SPRING,
                );
                hasTriggeredAction.value = false;
                return;
            }

            translateX.value = withSpring(0, NO_BOUNCE_SPRING);
            hasTriggeredAction.value = false;
        });

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: translateX.value }],
        };
    });

    const leftActionStyle = useAnimatedStyle(() => {
        const opacity = translateX.value > 0 ? 1 : 0;
        const scale = translateX.value > actionThreshold ? 1.1 : 1;

        return {
            opacity,
            transform: [{ scale }],
        };
    });

    const rightActionStyle = useAnimatedStyle(() => {
        const opacity = translateX.value < 0 ? 1 : 0;
        const scale = translateX.value < -actionThreshold ? 1.1 : 1;

        return {
            opacity,
            transform: [{ scale }],
        };
    });

    return (
        <View style={styles.container}>
            {/* Left actions */}
            {leftActions.length > 0 && (
                <Animated.View
                    style={[
                        styles.actionsContainer,
                        styles.leftActions,
                        { backgroundColor: leftActions[0].color },
                        leftActionStyle,
                    ]}
                >
                    <HapticTouchable
                        style={styles.actionButton}
                        onPress={() => {
                            haptics.medium();
                            leftActions[0].onPress();
                            closeRow();
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={leftActions[0].label}
                    >
                        {leftActions[0].icon}
                    </HapticTouchable>
                </Animated.View>
            )}

            {/* Right actions */}
            {rightActions.length > 0 && (
                <Animated.View
                    style={[
                        styles.actionsContainer,
                        styles.rightActions,
                        { backgroundColor: rightActions[0].color },
                        rightActionStyle,
                    ]}
                >
                    <HapticTouchable
                        style={styles.actionButton}
                        onPress={() => {
                            haptics.medium();
                            rightActions[0].onPress();
                            closeRow();
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={rightActions[0].label}
                    >
                        {rightActions[0].icon}
                    </HapticTouchable>
                </Animated.View>
            )}

            {/* Main content */}
            <GestureDetector gesture={panGesture}>
                <Animated.View style={animatedStyle}>{children}</Animated.View>
            </GestureDetector>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
    },
    actionsContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 75,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButton: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    leftActions: {
        left: 0,
    },
    rightActions: {
        right: 0,
    },
});
