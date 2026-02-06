import React from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TextStyle,
    ViewStyle,
} from 'react-native';
import { HapticTouchable } from './HapticTouchable';
import { LoadingDots } from './LoadingDots';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'destructive';
    size?: 'small' | 'medium' | 'large';
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

export function Button({
    title,
    onPress,
    variant = 'primary',
    size = 'medium',
    loading = false,
    disabled = false,
    style,
    textStyle,
}: ButtonProps) {
    const buttonStyle = [
        styles.button,
        styles[`button_${size}`],
        styles[`button_${variant}`],
        disabled && styles.button_disabled,
        style,
    ];

    const textStyles = [
        styles.text,
        styles[`text_${size}`],
        styles[`text_${variant}`],
        disabled && styles.text_disabled,
        textStyle,
    ];

    return (
        <HapticTouchable
            style={buttonStyle}
            onPress={onPress}
            disabled={disabled || loading}
            activeOpacity={0.7}
            hapticEvent="light"
        >
            {loading ? (
                <LoadingDots
                    color={variant === 'secondary' ? '#18181b' : '#FFFFFF'}
                    size={6}
                    dotSpacing={6}
                />
            ) : (
                <Text style={textStyles}>{title}</Text>
            )}
        </HapticTouchable>
    );
}

const styles = StyleSheet.create({
    button: {
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    button_small: {
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    button_medium: {
        paddingHorizontal: 18,
        paddingVertical: 12,
    },
    button_large: {
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    button_primary: {
        backgroundColor: '#18181b',
    },
    button_secondary: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: '#e5e7eb',
    },
    button_destructive: {
        backgroundColor: '#fef2f2',
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    button_disabled: {
        opacity: 0.4,
    },
    text: {
        fontWeight: '600',
    },
    text_small: {
        fontSize: 14,
    },
    text_medium: {
        fontSize: 16,
    },
    text_large: {
        fontSize: 17,
    },
    text_primary: {
        color: '#FFFFFF',
    },
    text_secondary: {
        color: '#18181b',
    },
    text_destructive: {
        color: '#dc2626',
    },
    text_disabled: {
        opacity: 0.5,
    },
});
