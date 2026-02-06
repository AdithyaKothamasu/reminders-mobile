import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';

interface ListItemProps {
    name: string;
    color: string;
    count?: number;
    icon?: string;
    isActive?: boolean;
    onPress: () => void;
}

export function ListItem({
    name,
    color,
    count = 0,
    icon,
    isActive = false,
    onPress,
}: ListItemProps) {
    return (
        <HapticTouchable
            style={[styles.container, isActive && styles.containerActive]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.left}>
                {icon ? (
                    <Ionicons name={icon as any} size={24} color={color} />
                ) : (
                    <View style={[styles.colorDot, { backgroundColor: color }]} />
                )}
                <Text style={[styles.name, isActive && styles.nameActive]}>{name}</Text>
            </View>

            {count > 0 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count}</Text>
                </View>
            )}
        </HapticTouchable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        backgroundColor: 'transparent',
        borderRadius: 8,
    },
    containerActive: {
        backgroundColor: Colors.light.background,
    },
    left: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    colorDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        marginRight: 12,
    },
    name: {
        fontSize: 17,
        color: Colors.light.text,
    },
    nameActive: {
        fontWeight: '600',
    },
    badge: {
        backgroundColor: Colors.light.border,
        borderRadius: 12,
        minWidth: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    badgeText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.light.text,
    },
});
