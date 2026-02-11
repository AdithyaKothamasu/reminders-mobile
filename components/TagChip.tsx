import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';

interface TagChipProps {
    name: string;
    color?: string;
    icon?: string;
    selected?: boolean;
    showRemoveButton?: boolean;
    onPress?: () => void;
    onRemove?: () => void;
    size?: 'small' | 'regular';
}

// Default tag colors palette
export const TAG_COLORS = [
    '#FF3B30', // Red
    '#FF9500', // Orange
    '#FFCC00', // Yellow
    '#34C759', // Green
    '#00C7BE', // Teal
    '#007AFF', // Blue
    '#5856D6', // Indigo
    '#AF52DE', // Purple
    '#FF2D55', // Pink
    '#8E8E93', // Gray
];

/**
 * Gets a contrasting text color (black or white) based on the background color
 */
function getContrastColor(hexColor: string): string {
    // Remove # if present
    const hex = hexColor.replace('#', '');

    // Parse RGB values
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    return luminance > 0.5 ? '#000000' : '#FFFFFF';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TagChip({
    name,
    color = '#007AFF',
    icon,
    selected = false,
    showRemoveButton = false,
    onPress,
    onRemove,
    size = 'regular',
}: TagChipProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const isSmall = size === 'small';
    const ionIconName = icon?.startsWith('ion:')
        ? (icon.slice(4) as keyof typeof Ionicons.glyphMap)
        : undefined;

    // Animation values
    const scale = useSharedValue(1);
    const selectionProgress = useSharedValue(selected ? 1 : 0);
    const wasSelected = React.useRef(selected);

    useEffect(() => {
        // Animate selection change
        if (selected && !wasSelected.current) {
            // Pop effect when selecting
            scale.value = withSequence(
                withSpring(1.1, { damping: 10, stiffness: 300 }),
                withSpring(1, { damping: 15, stiffness: 200 })
            );
        }
        selectionProgress.value = withTiming(selected ? 1 : 0, { duration: 200 });
        wasSelected.current = selected;
    }, [selected, scale, selectionProgress]);

    const textColor = selected ? getContrastColor(color) : colors.text;
    const unselectedBg = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';

    const animatedContainerStyle = useAnimatedStyle(() => {
        const backgroundColor = interpolateColor(
            selectionProgress.value,
            [0, 1],
            [unselectedBg, color]
        );
        const borderColor = interpolateColor(
            selectionProgress.value,
            [0, 1],
            ['transparent', color]
        );

        return {
            backgroundColor,
            borderColor,
            transform: [{ scale: scale.value }],
        };
    });

    const handlePressIn = () => {
        scale.value = withSpring(0.95, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    const handlePress = () => {
        haptics.light();
        onPress?.();
    };

    const handleRemove = () => {
        haptics.light();
        onRemove?.();
    };

    const content = (
        <Animated.View
            style={[
                styles.container,
                isSmall && styles.containerSmall,
                animatedContainerStyle,
            ]}
        >
            {/* Icon or color dot when not selected */}
            {!selected && (
                ionIconName ? (
                    <Ionicons
                        name={ionIconName}
                        size={isSmall ? 12 : 14}
                        color={colors.textSecondary}
                    />
                ) : icon ? (
                    <Text style={[styles.iconEmoji, isSmall && styles.iconEmojiSmall]}>{icon}</Text>
                ) : (
                    <View style={[styles.colorDot, isSmall && styles.colorDotSmall, { backgroundColor: color }]} />
                )
            )}

            <Text
                style={[
                    styles.text,
                    isSmall && styles.textSmall,
                    { color: textColor },
                ]}
                numberOfLines={1}
            >
                {name}
            </Text>

            {showRemoveButton && (
                <Pressable
                    onPress={handleRemove}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove tag ${name}`}
                >
                    <Ionicons
                        name="close-circle"
                        size={isSmall ? 14 : 16}
                        color={selected ? textColor : colors.textSecondary}
                    />
                </Pressable>
            )}
        </Animated.View>
    );

    if (onPress) {
        return (
            <AnimatedPressable
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                accessibilityRole="button"
                accessibilityLabel={`Tag ${name}`}
            >
                {content}
            </AnimatedPressable>
        );
    }

    return content;
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        gap: 6,
    },
    containerSmall: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    colorDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    colorDotSmall: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    iconEmoji: {
        fontSize: 14,
        lineHeight: 14,
    },
    iconEmojiSmall: {
        fontSize: 12,
        lineHeight: 12,
    },
    text: {
        fontSize: 14,
        fontWeight: '500',
    },
    textSmall: {
        fontSize: 12,
    },
});
