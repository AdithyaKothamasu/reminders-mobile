import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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

export function SmartListCard({ type, count, onPress }: SmartListCardProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';
    const config = SMART_LIST_CONFIG[type];

    const handlePress = () => {
        haptics.light();
        onPress();
    };

    return (
        <TouchableOpacity
            style={[
                styles.card,
                { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' },
            ]}
            onPress={handlePress}
            activeOpacity={0.7}
        >
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: config.color }]}>
                    <Ionicons name={config.icon} size={20} color="#FFFFFF" />
                </View>
                <Text style={[styles.count, { color: colors.text }]}>{count}</Text>
            </View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{config.label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        minWidth: '45%',
        padding: 16,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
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
