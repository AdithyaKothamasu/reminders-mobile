import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
    visible: boolean;
    message: string;
    type?: ToastType;
    icon?: keyof typeof Ionicons.glyphMap;
    duration?: number;
    onHide?: () => void;
}

const TOAST_ICONS: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
    success: 'checkmark-circle',
    error: 'close-circle',
    warning: 'warning',
    info: 'information-circle',
};

const TOAST_COLORS: Record<ToastType, string> = {
    success: '#22c55e',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',
};

export function Toast({
    visible,
    message,
    type = 'success',
    icon,
    duration = 3000,
    onHide,
}: ToastProps) {
    const insets = useSafeAreaInsets();
    const translateY = useSharedValue(-100);
    const opacity = useSharedValue(0);
    const scale = useSharedValue(0.9);

    useEffect(() => {
        if (visible) {
            // Animate in
            translateY.value = withSpring(0, { damping: 18, stiffness: 200 });
            opacity.value = withTiming(1, { duration: 200 });
            scale.value = withSpring(1, { damping: 15, stiffness: 200 });

            // Auto-hide after duration
            if (duration > 0 && onHide) {
                const timeout = setTimeout(() => {
                    onHide();
                }, duration);
                return () => clearTimeout(timeout);
            }
        } else {
            // Animate out
            translateY.value = withTiming(-100, { duration: 200 });
            opacity.value = withTiming(0, { duration: 150 });
            scale.value = withTiming(0.9, { duration: 150 });
        }
    }, [visible, duration, onHide, translateY, opacity, scale]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: translateY.value },
            { scale: scale.value },
        ],
        opacity: opacity.value,
    }));

    const toastIcon = icon || TOAST_ICONS[type];
    const toastColor = TOAST_COLORS[type];

    if (!visible && opacity.value === 0) {
        return null;
    }

    return (
        <Animated.View
            style={[
                styles.container,
                { top: insets.top + 8 },
                animatedStyle,
            ]}
            pointerEvents="box-none"
        >
            <View style={styles.toast}>
                {Platform.OS === 'ios' && (
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                )}
                <View style={styles.backgroundOverlay} />
                <View style={styles.content}>
                    <View style={[styles.iconContainer, { backgroundColor: toastColor }]}>
                        <Ionicons name={toastIcon} size={18} color="#FFFFFF" />
                    </View>
                    <Text style={styles.message} numberOfLines={2}>
                        {message}
                    </Text>
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 16,
        right: 16,
        alignItems: 'center',
        zIndex: 9999,
    },
    toast: {
        borderRadius: 16,
        overflow: 'hidden',
        maxWidth: 360,
        width: '100%',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.15,
                shadowRadius: 24,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    backgroundOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: Platform.OS === 'ios'
            ? 'rgba(255, 255, 255, 0.85)'
            : 'rgba(255, 255, 255, 0.98)',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        gap: 12,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    message: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#111827',
    },
});
