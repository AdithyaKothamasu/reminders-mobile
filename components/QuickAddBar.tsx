import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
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
            <View style={styles.container}>
                <View style={styles.inputContainer}>
                    <Ionicons
                        name="add-circle-outline"
                        size={24}
                        color={Colors.light.tint}
                        style={styles.icon}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder={placeholder}
                        placeholderTextColor={Colors.light.textSecondary}
                        value={text}
                        onChangeText={setText}
                        onSubmitEditing={handleAdd}
                        returnKeyType="done"
                        blurOnSubmit={false}
                    />
                    {text.trim().length > 0 && (
                        <TouchableOpacity onPress={handleAdd} activeOpacity={0.7}>
                            <Ionicons
                                name="arrow-up-circle"
                                size={28}
                                color={Colors.light.tint}
                            />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.light.cardBackground,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: Colors.light.separator,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.light.background,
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
        color: Colors.light.text,
        paddingVertical: 4,
    },
});
