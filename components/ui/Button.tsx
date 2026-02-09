import React from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TextStyle,
    ViewStyle,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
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
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    // Dynamic colors based on theme
    const variantStyles = {
        primary: {
            container: {
                backgroundColor: isDark ? colors.text : colors.textInverse === '#FFFFFF' ? '#18181b' : colors.text,
            },
            text: {
                color: isDark ? colors.textInverse : '#FFFFFF',
            },
            loadingDotColor: isDark ? colors.textInverse : '#FFFFFF',
        },
        secondary: {
            container: {
                backgroundColor: 'transparent',
                borderWidth: 1.5,
                borderColor: colors.border,
            },
            text: {
                color: colors.text,
            },
            loadingDotColor: colors.text,
        },
        destructive: {
            container: {
                backgroundColor: colors.destructiveBackground,
                borderWidth: 1,
                borderColor: colors.destructiveBorder,
            },
            text: {
                color: colors.destructive,
            },
            loadingDotColor: colors.destructive,
        },
    };

    const currentVariant = variantStyles[variant];

    const buttonStyle: ViewStyle[] = [
        styles.button,
        styles[`button_${size}`],
        currentVariant.container as ViewStyle,
        disabled && styles.button_disabled,
        style,
    ].filter(Boolean) as ViewStyle[];

    const textStyles: TextStyle[] = [
        styles.text,
        styles[`text_${size}`],
        currentVariant.text as TextStyle,
        disabled && styles.text_disabled,
        textStyle,
    ].filter(Boolean) as TextStyle[];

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
                    color={currentVariant.loadingDotColor}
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
    text_disabled: {
        opacity: 0.5,
    },
});

