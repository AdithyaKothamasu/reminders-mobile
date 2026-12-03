import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Linking,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, {
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import type { DoLaterItem as DoLaterItemType } from '../lib/do-later-storage';
import { haptics } from '../utils/haptics';
import { Checkbox } from './ui/Checkbox';
import { SwipeableRow, SwipeAction } from './ui/SwipeableRow';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Simple URL regex for auto-linking in description
const URL_REGEX = /https?:\/\/[^\s<]+/g;

/**
 * Renders description text with auto-detected links made tappable.
 */
function LinkedDescription({ text, color }: { text: string; color: string }) {
    const parts: { text: string; isLink: boolean }[] = [];
    let lastIndex = 0;

    const matches = [...text.matchAll(URL_REGEX)];
    for (const match of matches) {
        const start = match.index!;
        if (start > lastIndex) {
            parts.push({ text: text.slice(lastIndex, start), isLink: false });
        }
        parts.push({ text: match[0], isLink: true });
        lastIndex = start + match[0].length;
    }
    if (lastIndex < text.length) {
        parts.push({ text: text.slice(lastIndex), isLink: false });
    }

    const handleLinkPress = (url: string) => {
        haptics.light();
        Linking.openURL(url).catch((err) =>
            console.error('Failed to open URL:', err)
        );
    };

    return (
        <Text style={[styles.description, { color }]}>
            {parts.map((part, i) =>
                part.isLink ? (
                    <Text
                        key={i}
                        style={styles.link}
                        onPress={() => handleLinkPress(part.text)}
                    >
                        {part.text}
                    </Text>
                ) : (
                    <Text key={i}>{part.text}</Text>
                )
            )}
        </Text>
    );
}

interface DoLaterItemProps {
    item: DoLaterItemType;
    onToggleComplete: (id: string) => void;
    onPress: (item: DoLaterItemType) => void;
    onDelete: (id: string) => void;
    index?: number;
}

export function DoLaterItemCard({
    item,
    onToggleComplete,
    onPress,
    onDelete,
    index = 0,
}: DoLaterItemProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    // Press animation
    const scale = useSharedValue(1);

    // Pending completion with 2s delay (matching ReminderCard behavior)
    const [pendingComplete, setPendingComplete] = useState(false);
    const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const visuallyChecked = item.isCompleted || pendingComplete;

    const cardOpacity = useSharedValue(visuallyChecked ? 0.5 : 1);

    useEffect(() => {
        cardOpacity.value = withTiming(visuallyChecked ? 0.5 : 1, { duration: 250 });
    }, [visuallyChecked, cardOpacity]);

    useEffect(() => {
        return () => {
            if (pendingTimer.current) clearTimeout(pendingTimer.current);
        };
    }, []);

    const handlePress = () => {
        haptics.light();
        onPress(item);
    };

    const handleToggleComplete = useCallback(() => {
        if (item.isCompleted) {
            onToggleComplete(item.id);
            return;
        }

        if (pendingComplete) {
            if (pendingTimer.current) clearTimeout(pendingTimer.current);
            pendingTimer.current = null;
            setPendingComplete(false);
            return;
        }

        setPendingComplete(true);
        pendingTimer.current = setTimeout(() => {
            onToggleComplete(item.id);
            pendingTimer.current = null;
        }, 2000);
    }, [item, pendingComplete, onToggleComplete]);

    const handleDelete = () => {
        haptics.medium();
        onDelete(item.id);
    };

    const handlePressIn = () => {
        scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    const animatedCardStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: cardOpacity.value,
    }));

    const rightActions: SwipeAction[] = [
        {
            label: 'Delete',
            color: colors.destructive,
            icon: <Ionicons name="trash-outline" size={20} color="#FFFFFF" />,
            onPress: handleDelete,
        },
    ];

    return (
        <Animated.View
            entering={FadeIn.delay(index * 50).duration(300).springify().damping(18)}
            exiting={FadeOut.duration(200)}
        >
            <SwipeableRow rightActions={rightActions}>
                <AnimatedPressable
                    style={[
                        styles.card,
                        {
                            backgroundColor: isDark ? colors.cardBackground : '#FFFFFF',
                        },
                        animatedCardStyle,
                    ]}
                    onPress={handlePress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    accessibilityRole="button"
                    accessibilityLabel={`Do Later: ${item.title}`}
                    accessibilityHint="Opens item details"
                >
                    {/* Row 1: Checkbox + Title */}
                    <View style={styles.topRow}>
                        <View style={styles.checkboxArea}>
                            <Checkbox
                                checked={visuallyChecked}
                                onToggle={handleToggleComplete}
                                color={colors.tint}
                                size={20}
                                accessibilityLabel={`Mark ${item.title} as ${visuallyChecked ? 'incomplete' : 'complete'}`}
                            />
                        </View>

                        <View style={styles.titleArea}>
                            <Text
                                style={[
                                    styles.title,
                                    { color: colors.text },
                                    visuallyChecked
                                        ? [styles.titleCompleted, { color: colors.textTertiary }]
                                        : undefined,
                                ]}
                            >
                                {item.title}
                            </Text>
                        </View>
                    </View>

                    {/* Row 2: Description with auto-linked URLs */}
                    {item.description && !visuallyChecked ? (
                        <View style={styles.descriptionRow}>
                            <LinkedDescription
                                text={item.description}
                                color={colors.textSecondary}
                            />
                        </View>
                    ) : null}
                </AnimatedPressable>
            </SwipeableRow>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 14,
        borderCurve: 'continuous',
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 10,
        gap: 6,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
            },
            android: {
                elevation: 1,
            },
        }),
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    checkboxArea: {
        paddingTop: 1,
    },
    titleArea: {
        flex: 1,
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        lineHeight: 20,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
    },
    descriptionRow: {
        paddingLeft: 30, // align with title (checkbox width + gap)
    },
    description: {
        fontSize: 13,
        fontWeight: '400',
        lineHeight: 18,
    },
    link: {
        color: '#007AFF',
        textDecorationLine: 'underline',
    },
});
