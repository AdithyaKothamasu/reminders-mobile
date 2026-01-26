import React from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TextStyle,
    TouchableOpacity,
    ViewStyle,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { haptics } from '../../utils/haptics';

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
    const handlePress = () => {
        haptics.light();
        onPress();
    };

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
        <TouchableOpacity
            style={buttonStyle}
            onPress={handlePress}
            disabled={disabled || loading}
            activeOpacity={0.7}
        >
            {loading ? (
                <ActivityIndicator
                    color={variant === 'primary' ? '#FFFFFF' : Colors.light.tint}
                />
            ) : (
                <Text style={textStyles}>{title}</Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    button_small: {
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    button_medium: {
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    button_large: {
        paddingHorizontal: 24,
        paddingVertical: 14,
    },
    button_primary: {
        backgroundColor: Colors.light.tint,
    },
    button_secondary: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: Colors.light.tint,
    },
    button_destructive: {
        backgroundColor: Colors.light.destructive,
    },
    button_disabled: {
        opacity: 0.5,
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
        fontSize: 18,
    },
    text_primary: {
        color: '#FFFFFF',
    },
    text_secondary: {
        color: Colors.light.tint,
    },
    text_destructive: {
        color: '#FFFFFF',
    },
    text_disabled: {
        opacity: 0.5,
    },
});
