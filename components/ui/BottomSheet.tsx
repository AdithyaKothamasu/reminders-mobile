import { useColorScheme } from '@/hooks/use-color-scheme';
import { BlurView } from 'expo-blur';
import React, { useCallback, useEffect, useState } from 'react';
import { Dimensions, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { Colors } from '../../constants/Colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
    visible: boolean;
    onClose: () => void;
    children: React.ReactNode;
    height?: number; // Explicit height
    snapPoints?: number[]; // Percentages, e.g. [0.5, 0.9]
    title?: string;
}

const SPRING_CONFIG = {
    damping: 50,
    stiffness: 200,
    overshootClamping: true, // Prevent shooting past the target
};

export const BottomSheet = ({
    visible,
    onClose,
    children,
    height,
}: BottomSheetProps) => {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const sheetHeight = height || SCREEN_HEIGHT * 0.8;
    const translateY = useSharedValue(SCREEN_HEIGHT);
    const opacity = useSharedValue(0);

    // We need to sync visibility state to handle close animation
    const [isVisible, setIsVisible] = useState(visible);

    const closeSheet = useCallback(() => {
        'worklet';
        translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 }, () => {
            runOnJS(setIsVisible)(false);
            runOnJS(onClose)();
        });
        opacity.value = withTiming(0, { duration: 250 });
    }, [onClose, translateY, opacity]);

    const openSheet = useCallback(() => {
        'worklet';
        setIsVisible(true);
        // Reset to initial position before animating in if needed, 
        // but spring handles from current position.
        translateY.value = withSpring(0, SPRING_CONFIG);
        opacity.value = withTiming(1, { duration: 200 });
    }, [translateY, opacity]);

    useEffect(() => {
        if (visible) {
            openSheet();
        } else {
            closeSheet();
        }
        // removing openSheet and closeSheet from deps to avoid re-triggering on prop changes like children updates
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const pan = Gesture.Pan()
        .onChange((event) => {
            if (event.translationY > 0) {
                translateY.value = event.translationY;
            }
        })
        .onFinalize((event) => {
            if (event.translationY > sheetHeight / 3 || event.velocityY > 1000) {
                closeSheet();
            } else {
                translateY.value = withSpring(0, SPRING_CONFIG);
            }
        });

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateY: translateY.value }],
        };
    });

    const backdropStyle = useAnimatedStyle(() => {
        return {
            opacity: opacity.value,
        };
    });

    if (!isVisible && !visible) return null;

    const sheetBackground = isDark ? '#2C2C2E' : '#F2F2F7';

    return (
        <Modal
            transparent
            visible={isVisible}
            animationType="none"
            onRequestClose={() => closeSheet()}
            statusBarTranslucent
        >
            <View style={styles.container}>
                {/* Backdrop */}
                <Animated.View style={[styles.backdrop, backdropStyle]}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => closeSheet()}>
                        {Platform.OS === 'ios' ? (
                            <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                        ) : (
                            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)' }]} />
                        )}
                    </Pressable>
                </Animated.View>

                {/* Sheet */}
                <GestureDetector gesture={pan}>
                    <Animated.View
                        style={[
                            styles.sheet,
                            {
                                backgroundColor: sheetBackground,
                                height: sheetHeight,
                            },
                            animatedStyle,
                        ]}
                    >
                        <View style={styles.handleContainer}>
                            <View style={[styles.handle, { backgroundColor: isDark ? '#48484A' : '#C7C7CC' }]} />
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
    sheet: {
        width: '100%',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
    },
    handleContainer: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    handle: {
        width: 36,
        height: 5,
        borderRadius: 2.5,
    },
});
