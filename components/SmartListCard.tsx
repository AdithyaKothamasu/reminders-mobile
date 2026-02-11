import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';

export type SmartListType = 'today' | 'scheduled' | 'recurring' | 'flagged' | 'all';

interface SmartListCardProps {
    type: SmartListType;
    count: number;
    onPress: () => void;
}

const SMART_LIST_CONFIG: Record<SmartListType, {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    gradient: [string, string];
}> = {
    today: {
        label: 'Today',
        icon: 'calendar',
        color: '#007AFF',
        gradient: ['#007AFF', '#0055B3'],
    },
    scheduled: {
        label: 'Scheduled',
        icon: 'time',
        color: '#FF9500',
        gradient: ['#FF9500', '#CC7700'],
    },
    recurring: {
        label: 'Recurring',
        icon: 'repeat',
        color: '#5856D6',
        gradient: ['#5856D6', '#4240A8'],
    },
    flagged: {
        label: 'Flagged',
        icon: 'flag',
        color: '#FF3B30',
        gradient: ['#FF3B30', '#CC2F26'],
    },
    all: {
        label: 'All',
        icon: 'file-tray-full',
        color: '#8E8E93',
        gradient: ['#8E8E93', '#6D6D71'],
    },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SmartListCard({ type, count, onPress }: SmartListCardProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';
    const config = SMART_LIST_CONFIG[type];

    // Animation values
    const scale = useSharedValue(1);
    const translateY = useSharedValue(0);

    // Count change animation
    const countScale = useSharedValue(1);
    const prevCount = useRef(count);

    useEffect(() => {
        if (prevCount.current !== count) {
            // Pop animation when count changes
            countScale.value = withSequence(
                withSpring(1.2, { damping: 10, stiffness: 300 }),
                withSpring(1, { damping: 15, stiffness: 200 })
            );
            prevCount.current = count;
        }
    }, [count, countScale]);

    const animatedCardStyle = useAnimatedStyle(() => ({
        transform: [
            { scale: scale.value },
            { translateY: translateY.value },
        ],
    }));

    const animatedCountStyle = useAnimatedStyle(() => ({
        transform: [{ scale: countScale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.96, { damping: 15, stiffness: 300 });
        translateY.value = withSpring(2, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
        translateY.value = withSpring(0, { damping: 15, stiffness: 200 });
    };

    const handlePress = () => {
        haptics.light();
        onPress();
    };

    return (
        <AnimatedPressable
            style={[
                styles.card,
                { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' },
                animatedCardStyle,
            ]}
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="button"
            accessibilityLabel={`${config.label} ${count} reminders`}
        >
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: config.color }]}>
                    <Ionicons name={config.icon} size={20} color="#FFFFFF" />
                </View>
                <Animated.Text style={[styles.count, { color: colors.text }, animatedCountStyle]}>
                    {count}
                </Animated.Text>
            </View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{config.label}</Text>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        minWidth: '45%',
        padding: 16,
        borderRadius: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    count: {
        fontSize: 28,
        fontWeight: '700',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
    },
});
