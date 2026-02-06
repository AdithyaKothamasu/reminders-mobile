import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';

interface QuickAddBarProps {
    onAdd: (title: string) => void;
    placeholder?: string;
}

export function QuickAddBar({
    onAdd,
    placeholder = 'New Reminder',
}: QuickAddBarProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const [text, setText] = useState('');

    const handleAdd = () => {
        if (text.trim()) {
            haptics.light();
            onAdd(text.trim());
            setText('');
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={100}
        >
            <View
                style={[
                    styles.container,
                    {
                        backgroundColor: colors.cardBackground,
                        borderTopColor: colors.separator,
                    },
                ]}
            >
                <View style={[styles.inputContainer, { backgroundColor: colors.background }]}>
                    <Ionicons
                        name="add-circle-outline"
                        size={24}
                        color={colors.tint}
                        style={styles.icon}
                    />
                    <TextInput
                        style={[styles.input, { color: colors.text }]}
                        placeholder={placeholder}
                        placeholderTextColor={colors.textSecondary}
                        value={text}
                        onChangeText={setText}
                        onSubmitEditing={handleAdd}
                        returnKeyType="done"
                        blurOnSubmit={false}
                    />
                    {text.trim().length > 0 && (
                        <HapticTouchable onPress={handleAdd} activeOpacity={0.7}>
                            <Ionicons
                                name="arrow-up-circle"
                                size={28}
                                color={colors.tint}
                            />
                        </HapticTouchable>
                    )}
                </View>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    icon: {
        marginRight: 8,
    },
    input: {
        flex: 1,
        fontSize: 16,
        paddingVertical: 4,
    },
});
