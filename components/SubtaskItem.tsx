import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';

interface SubtaskItemProps {
    id: string;
    title: string;
    isCompleted: boolean;
    onToggle: () => void;
    onDelete: () => void;
    onUpdate?: (title: string) => void;
    isEditable?: boolean;
}

export function SubtaskItem({
    id,
    title,
    isCompleted,
    onToggle,
    onDelete,
    onUpdate,
    isEditable = true,
}: SubtaskItemProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const [isEditing, setIsEditing] = useState(false);
    const [editedTitle, setEditedTitle] = useState(title);
    const inputRef = useRef<TextInput>(null);

    const progress = useSharedValue(isCompleted ? 1 : 0);

    useEffect(() => {
        progress.value = withSpring(isCompleted ? 1 : 0, {
            damping: 15,
            stiffness: 150,
        });
    }, [isCompleted, progress]);

    useEffect(() => {
        setEditedTitle(title);
    }, [title]);

    const animatedCheckboxStyle = useAnimatedStyle(() => {
        const backgroundColor = interpolate(
            progress.value,
            [0, 1],
            [0, 1]
        );

        return {
            backgroundColor: backgroundColor === 1 ? colors.tint : 'transparent',
            borderColor: isCompleted ? colors.tint : colors.textSecondary,
        };
    });

    const animatedCheckStyle = useAnimatedStyle(() => {
        const scale = interpolate(progress.value, [0, 0.5, 1], [0, 1.2, 1]);
        const opacity = interpolate(progress.value, [0, 0.5, 1], [0, 1, 1]);

        return {
            transform: [{ scale }],
            opacity,
        };
    });

    const handleToggle = () => {
        haptics.light();
        onToggle();
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete();
    };

    const handleLongPress = () => {
        if (isEditable && onUpdate) {
            haptics.selection();
            setIsEditing(true);
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    };

    const handleSubmitEdit = () => {
        const trimmedTitle = editedTitle.trim();
        if (trimmedTitle && trimmedTitle !== title && onUpdate) {
            onUpdate(trimmedTitle);
        } else {
            setEditedTitle(title);
        }
        setIsEditing(false);
    };

    const handleBlur = () => {
        handleSubmitEdit();
    };

    return (
        <View style={[styles.container, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
            <HapticTouchable
                style={styles.checkbox}
                onPress={handleToggle}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                accessibilityLabel={`Subtask ${title}`}
                accessibilityHint={isCompleted ? 'Marks subtask as incomplete' : 'Marks subtask as complete'}
            >
                <Animated.View style={[styles.checkboxInner, animatedCheckboxStyle]}>
                    <Animated.View style={animatedCheckStyle}>
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </Animated.View>
                </Animated.View>
            </HapticTouchable>

            {isEditing ? (
                <TextInput
                    ref={inputRef}
                    style={[styles.input, { color: colors.text }]}
                    value={editedTitle}
                    onChangeText={setEditedTitle}
                    onSubmitEditing={handleSubmitEdit}
                    onBlur={handleBlur}
                    returnKeyType="done"
                    autoFocus
                />
            ) : (
                <HapticTouchable
                    style={styles.titleContainer}
                    onLongPress={handleLongPress}
                    delayLongPress={300}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Subtask ${title}`}
                    accessibilityHint="Long press to edit subtask"
                >
                    <Text
                        style={[
                            styles.title,
                            { color: colors.text },
                            isCompleted && styles.titleCompleted,
                        ]}
                        numberOfLines={2}
                    >
                        {title}
                    </Text>
                </HapticTouchable>
            )}

            <HapticTouchable
                style={styles.deleteButton}
                onPress={handleDelete}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`Delete subtask ${title}`}
                accessibilityHint="Removes this subtask"
            >
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </HapticTouchable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    checkbox: {
        width: 44,
        height: 44,
        marginRight: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxInner: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleContainer: {
        flex: 1,
    },
    title: {
        fontSize: 15,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
        opacity: 0.5,
    },
    input: {
        flex: 1,
        fontSize: 15,
        padding: 0,
    },
    deleteButton: {
        width: 44,
        height: 44,
        marginLeft: 4,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
