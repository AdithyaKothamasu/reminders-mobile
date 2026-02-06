import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface SkeletonProps {
    width: number | `${number}%`;
    height: number;
    borderRadius?: number;
    style?: ViewStyle;
}

export function Skeleton({
    width,
    height,
    borderRadius = 8,
    style,
}: SkeletonProps) {
    const reducedMotion = useReducedMotion();
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        if (reducedMotion) {
            opacity.value = 0.5;
            return;
        }

        opacity.value = withRepeat(
            withTiming(0.7, { duration: 800, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        );
    }, [opacity, reducedMotion]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    return (
        <Animated.View
            style={[
                styles.skeleton,
                { width, height, borderRadius },
                animatedStyle,
                style,
            ]}
        />
    );
}

// Pre-built skeleton components for common UI elements
export function SkeletonReminderItem() {
    return (
        <View style={styles.reminderItem}>
            <Skeleton width={22} height={22} borderRadius={11} />
            <View style={styles.reminderContent}>
                <Skeleton width="80%" height={16} />
                <Skeleton width="40%" height={12} />
            </View>
        </View>
    );
}

export function SkeletonSmartCard() {
    return (
        <View style={styles.smartCard}>
            <View style={styles.smartCardHeader}>
                <Skeleton width={36} height={36} borderRadius={18} />
                <Skeleton width={40} height={28} borderRadius={6} />
            </View>
            <Skeleton width={60} height={16} />
        </View>
    );
}

export function SkeletonListScreen() {
    return (
        <View style={styles.listScreen}>
            {/* Smart cards row */}
            <View style={styles.cardsRow}>
                <SkeletonSmartCard />
                <SkeletonSmartCard />
            </View>

            {/* Title */}
            <Skeleton width={150} height={24} style={{ marginBottom: 16 }} />

            {/* Reminder items */}
            {[...Array(5)].map((_, i) => (
                <SkeletonReminderItem key={i} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    skeleton: {
        backgroundColor: '#e5e7eb',
    },
    reminderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: 'rgba(255,255,255,0.6)',
        borderRadius: 14,
        marginBottom: 8,
        gap: 14,
    },
    reminderContent: {
        flex: 1,
        gap: 8,
    },
    smartCard: {
        flex: 1,
        padding: 16,
        backgroundColor: 'rgba(255,255,255,0.6)',
        borderRadius: 16,
    },
    smartCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    cardsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    listScreen: {
        padding: 16,
    },
});
