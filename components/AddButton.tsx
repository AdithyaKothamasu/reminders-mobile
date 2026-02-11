import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import {
    Platform,
    Pressable,
    StyleSheet,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { haptics } from '../utils/haptics';

interface AddButtonProps {
    onPress: () => void;
    isActive?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function AddButton({ onPress, isActive = false }: AddButtonProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);

    useEffect(() => {
        rotation.value = withSpring(isActive ? 45 : 0, {
            damping: 12,
            stiffness: 180,
        });
    }, [isActive, rotation]);

    const animatedIconStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}deg` }],
    }));

    const animatedButtonStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    const handlePress = () => {
        haptics.light();
        onPress();
    };

    return (
        <AnimatedPressable
            style={[
                styles.button,
                { backgroundColor: isDark ? '#FFFFFF' : '#18181b' },
                animatedButtonStyle,
            ]}
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="button"
            accessibilityLabel="Add new reminder"
        >
            <Animated.View style={animatedIconStyle}>
                <Ionicons name="add" size={28} color={isDark ? '#18181b' : '#FFFFFF'} />
            </Animated.View>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    button: {
        position: 'absolute',
        bottom: 104,
        right: 20,
        width: 52,
        height: 52,
        borderRadius: 26,
        
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 40,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.15,
                shadowRadius: 20,
            },
            android: {
                elevation: 8,
            },
        }),
    },
});
