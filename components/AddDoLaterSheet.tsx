import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { haptics } from '../utils/haptics';
import { HapticTouchable } from './ui/HapticTouchable';

interface AddDoLaterSheetProps {
    visible: boolean;
    onClose: () => void;
    onSave: (data: { title: string; description?: string }) => void;
    /** If provided, the sheet opens in edit mode with pre-filled values */
    editItem?: { title: string; description?: string } | null;
}

export function AddDoLaterSheet({
    visible,
    onClose,
    onSave,
    editItem,
}: AddDoLaterSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const titleInputRef = useRef<TextInput>(null);

    const isEditing = !!editItem;

    // Pre-fill when editing
    useEffect(() => {
        if (visible) {
            if (editItem) {
                setTitle(editItem.title);
                setDescription(editItem.description || '');
            } else {
                setTitle('');
                setDescription('');
            }

            // Focus the title input after a short delay for the modal animation
            setTimeout(() => {
                titleInputRef.current?.focus();
            }, 300);
        }
    }, [visible, editItem]);

    const handleSave = useCallback(() => {
        const trimmedTitle = title.trim();
        if (!trimmedTitle) return;

        haptics.light();
        onSave({
            title: trimmedTitle,
            description: description.trim() || undefined,
        });

        setTitle('');
        setDescription('');
        onClose();
    }, [title, description, onSave, onClose]);

    const handleClose = useCallback(() => {
        Keyboard.dismiss();
        setTitle('');
        setDescription('');
        onClose();
    }, [onClose]);

    const canSave = title.trim().length > 0;

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                {/* Backdrop */}
                <Animated.View
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(150)}
                    style={styles.backdrop}
                >
                    <HapticTouchable
                        style={styles.backdropTouchable}
                        onPress={handleClose}
                        activeOpacity={1}
                    />
                </Animated.View>

                {/* Sheet */}
                <Animated.View
                    entering={SlideInDown.springify().damping(18)}
                    exiting={SlideOutDown.duration(200)}
                    style={[
                        styles.sheet,
                        {
                            backgroundColor: isDark ? colors.cardBackground : '#FFFFFF',
                            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                        },
                    ]}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <HapticTouchable onPress={handleClose} activeOpacity={0.7}>
                            <Text style={[styles.cancelButton, { color: colors.textSecondary }]}>
                                Cancel
                            </Text>
                        </HapticTouchable>
                        <Text style={[styles.headerTitle, { color: colors.text }]}>
                            {isEditing ? 'Edit Item' : 'Do Later'}
                        </Text>
                        <HapticTouchable
                            onPress={handleSave}
                            activeOpacity={0.7}
                            disabled={!canSave}
                        >
                            <Text
                                style={[
                                    styles.saveButton,
                                    { color: canSave ? colors.tint : colors.textTertiary },
                                ]}
                            >
                                {isEditing ? 'Save' : 'Add'}
                            </Text>
                        </HapticTouchable>
                    </View>

                    {/* Title Input */}
                    <TextInput
                        ref={titleInputRef}
                        style={[
                            styles.titleInput,
                            {
                                color: colors.text,
                                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                            },
                        ]}
                        placeholder="What do you want to do later?"
                        placeholderTextColor={colors.textTertiary}
                        value={title}
                        onChangeText={setTitle}
                        returnKeyType="next"
                        autoCapitalize="sentences"
                        maxLength={200}
                    />

                    {/* Description Input */}
                    <TextInput
                        style={[
                            styles.descriptionInput,
                            {
                                color: colors.text,
                                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                            },
                        ]}
                        placeholder="Description, link, or notes (optional)"
                        placeholderTextColor={colors.textTertiary}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        maxLength={2000}
                        autoCapitalize="sentences"
                    />

                    {/* Hint */}
                    <View style={styles.hintRow}>
                        <Ionicons name="link-outline" size={14} color={colors.textTertiary} />
                        <Text style={[styles.hintText, { color: colors.textTertiary }]}>
                            Paste links — they'll be tappable in the description.
                        </Text>
                    </View>
                </Animated.View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    backdropTouchable: {
        flex: 1,
    },
    sheet: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 34,
        borderWidth: 1,
        borderBottomWidth: 0,
        gap: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    cancelButton: {
        fontSize: 16,
        fontWeight: '400',
    },
    saveButton: {
        fontSize: 16,
        fontWeight: '600',
    },
    titleInput: {
        fontSize: 16,
        fontWeight: '500',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    descriptionInput: {
        fontSize: 14,
        fontWeight: '400',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        minHeight: 80,
    },
    hintRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 4,
    },
    hintText: {
        fontSize: 12,
        fontWeight: '400',
    },
});
