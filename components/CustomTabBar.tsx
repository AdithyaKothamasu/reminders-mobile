import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface CustomTabBarProps extends BottomTabBarProps {
    onAddPress: () => void;
}

const TAB_ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
    index: { active: 'checkbox', inactive: 'checkbox-outline' },
    completed: { active: 'checkmark-circle', inactive: 'checkmark-circle-outline' },
    settings: { active: 'settings', inactive: 'settings-outline' },
};

const TAB_LABELS: Record<string, string> = {
    index: 'Reminders',
    completed: 'Completed',
    settings: 'Settings',
};

export function CustomTabBar({ state, descriptors, navigation, onAddPress }: CustomTabBarProps) {
    // Filter out hidden tabs
    const visibleRoutes = state.routes.filter((route) => {
        const { options } = descriptors[route.key];
        // Cast to handle expo-router's href option which extends BottomTabNavigationOptions
        return (options as { href?: string | null }).href !== null;
    });

    const activeIndex = visibleRoutes.findIndex(
        (route) => route.key === state.routes[state.index].key
    );

    return (
        <View style={styles.container}>
            {/* Tab Bar */}
            <View style={styles.tabBarWrapper}>
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
                ) : null}
                <View style={styles.tabBarOverlay} />

                {/* Tab Items */}
                <View style={styles.tabsContainer}>
                    {visibleRoutes.map((route, index) => {
                        const isFocused = activeIndex === index;
                        const iconConfig = TAB_ICONS[route.name] || { active: 'help', inactive: 'help-outline' };
                        const label = TAB_LABELS[route.name] || route.name;

                        const onPress = () => {
                            // Add light click vibration
                            if ('vibrate' in navigator) {
                                navigator.vibrate?.(10);
                            } else if (typeof window !== 'undefined' && 'Vibration' in window) {
                                (window as any).Vibration?.vibrate?.(10);
                            } else {
                                // React Native: use Haptic feedback if available
                                try {
                                    // eslint-disable-next-line @typescript-eslint/no-require-imports
                                    const Haptics = require('expo-haptics');
                                    Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle.Light);
                                } catch { }
                            }

                            const event = navigation.emit({
                                type: 'tabPress',
                                target: route.key,
                                canPreventDefault: true,
                            });

                            if (!isFocused && !event.defaultPrevented) {
                                navigation.navigate(route.name);
                            }
                        };

                        return (
                            <TouchableOpacity
                                key={route.key}
                                accessibilityRole="button"
                                accessibilityState={isFocused ? { selected: true } : {}}
                                onPress={onPress}
                                style={[styles.tabItem, isFocused && styles.tabItemActive]}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name={isFocused ? iconConfig.active : iconConfig.inactive}
                                    size={22}
                                    color={isFocused ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
                                />
                                <Text
                                    style={[
                                        styles.tabLabel,
                                        { color: isFocused ? '#FFFFFF' : 'rgba(255,255,255,0.5)' },
                                    ]}
                                >
                                    {label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {/* Add Button */}
            <TouchableOpacity
                style={styles.addButton}
                onPress={onAddPress}
                activeOpacity={0.7}
            >
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
                ) : null}
                <View style={styles.addButtonOverlay} />
                <Ionicons name="add" size={28} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 40,
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    tabBarWrapper: {
        flex: 1,
        height: 64,
        borderRadius: 32,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
                backgroundColor: 'rgba(35, 35, 40, 0.95)',
            },
        }),
    },
    tabBarOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(45, 45, 50, 0.85)',
    },
    tabsContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    tabItem: {
        width: 90,
        height: 50,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 24,
        paddingVertical: 8,
    },
    tabItemActive: {
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
    },
    tabLabel: {
        fontSize: 11,
        fontWeight: '500',
        marginTop: 4,
    },
    addButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
            },
            android: {
                elevation: 8,
                backgroundColor: 'rgba(45, 45, 50, 0.95)',
            },
        }),
    },
    addButtonOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(55, 55, 60, 0.85)',
    },
});
