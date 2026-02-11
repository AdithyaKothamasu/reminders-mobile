import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
    NativeSyntheticEvent,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TextInputFocusEventData,
    View,
} from 'react-native';
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { haptics } from '../utils/haptics';

interface SubtaskItemProps {
    id: string;
    title: string;
    isCompleted: boolean;
    onToggle: () => void;
    onDelete: () => void;
    onUpdate?: (title: string) => void;
    onInputFocus?: (event: NativeSyntheticEvent<TextInputFocusEventData>) => void;
    isEditable?: boolean;
}

export function SubtaskItem({
    title,
    isCompleted,
    onToggle,
    onDelete,
    onUpdate,
    onInputFocus,
    isEditable = true,
}: SubtaskItemProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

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
        const filled = interpolate(progress.value, [0, 1], [0, 1]);
        return {
            backgroundColor: filled === 1 ? colors.success : 'transparent',
            borderColor: isCompleted ? colors.success : colors.textTertiary,
            borderWidth: isCompleted ? 0 : 1.5,
        };
    });

    const animatedCheckStyle = useAnimatedStyle(() => {
        const scale = interpolate(progress.value, [0, 0.5, 1], [0, 1.15, 1]);
        const opacity = interpolate(progress.value, [0, 0.4, 1], [0, 1, 1]);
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

    return (
        <View style={[styles.container, { borderBottomColor: colors.separator }]}>
            {/* Checkbox */}
            <Pressable
                style={styles.checkboxHitArea}
                onPress={handleToggle}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                accessibilityLabel={`Subtask ${title}`}
            >
                <Animated.View style={[styles.checkbox, animatedCheckboxStyle]}>
                    <Animated.View style={animatedCheckStyle}>
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    </Animated.View>
                </Animated.View>
            </Pressable>

            {/* Title / Edit Input */}
            {isEditing ? (
                <TextInput
                    ref={inputRef}
                    style={[styles.editInput, { color: colors.text }]}
                    value={editedTitle}
                    onChangeText={setEditedTitle}
                    onSubmitEditing={handleSubmitEdit}
                    onBlur={handleSubmitEdit}
                    onFocus={onInputFocus}
                    returnKeyType="done"
                    autoFocus
                    selectionColor={colors.success}
                />
            ) : (
                <Pressable
                    style={styles.titleArea}
                    onPress={handleToggle}
                    onLongPress={handleLongPress}
                    delayLongPress={300}
                    accessibilityRole="button"
                    accessibilityHint="Tap to toggle, long press to edit"
                >
                    <Text
                        style={[
                            styles.title,
                            { color: colors.text },
                            isCompleted && [styles.titleCompleted, { color: colors.textTertiary }],
                        ]}
                        numberOfLines={2}
                    >
                        {title}
                    </Text>
                </Pressable>
            )}

            {/* Subtle delete */}
            <Pressable
                style={styles.deleteHitArea}
                onPress={handleDelete}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Delete subtask ${title}`}
            >
                <Ionicons name="close" size={16} color={colors.textTertiary} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    checkboxHitArea: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleArea: {
        flex: 1,
        paddingVertical: 2,
    },
    title: {
        fontSize: 16,
        fontWeight: '400',
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
    },
    editInput: {
        flex: 1,
        fontSize: 16,
        padding: 0,
        fontWeight: '400',
    },
    deleteHitArea: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 4,
        opacity: 0.6,
    },
});
