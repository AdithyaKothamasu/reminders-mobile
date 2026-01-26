import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { haptics } from '../../utils/haptics';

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
    const translateX = useSharedValue(0);
    const hasTriggeredAction = useSharedValue(false);

    const panGesture = Gesture.Pan()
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
            const shouldTriggerAction = Math.abs(translateX.value) > actionThreshold;

            if (shouldTriggerAction) {
                const direction = translateX.value > 0 ? 'left' : 'right';
                const actions = direction === 'left' ? leftActions : rightActions;

                if (actions.length > 0) {
                    runOnJS(haptics.medium)();
                    runOnJS(actions[0].onPress)();
                }
            }

            translateX.value = withSpring(0, {
                damping: 15,
                stiffness: 150,
            });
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
                    {leftActions[0].icon}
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
                    {rightActions[0].icon}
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
    leftActions: {
        left: 0,
    },
    rightActions: {
        right: 0,
    },
});
