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
            activeOpacity={0.85}
        >
            <Ionicons name="add" size={26} color="#FFFFFF" />
        </TouchableOpacity>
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
        backgroundColor: '#18181b', // Updated to match new design language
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
