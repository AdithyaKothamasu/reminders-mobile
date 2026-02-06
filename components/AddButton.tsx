import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Platform,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';

interface AddButtonProps {
    onPress: () => void;
}

export function AddButton({ onPress }: AddButtonProps) {
    return (
        <TouchableOpacity
            style={styles.button}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        // Matching HTML: absolute bottom-[6.5rem] right-5 z-40 w-14 h-14 bg-red-700 rounded-full
        position: 'absolute',
        bottom: 104, // 6.5rem ≈ 104px (above the 72px dock + 24px bottom)
        right: 20, // right-5
        width: 56, // w-14
        height: 56, // h-14
        borderRadius: 28,
        backgroundColor: '#B91C1C', // bg-red-700
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 40,
        // Shadow matching HTML: shadow-[0_8px_30px_rgb(185,28,28,0.3)]
        ...Platform.select({
            ios: {
                shadowColor: 'rgb(185, 28, 28)',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 30,
            },
            android: {
                elevation: 8,
            },
        }),
    },
});
