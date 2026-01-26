import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Dimensions,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    SlideInDown,
    SlideOutDown
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';

const { height } = Dimensions.get('window');

interface SnoozeOption {
    label: string;
    minutes: number;
}

const SNOOZE_OPTIONS: SnoozeOption[] = [
    { label: '5 minutes', minutes: 5 },
    { label: '15 minutes', minutes: 15 },
    { label: '1 hour', minutes: 60 },
    { label: '3 hours', minutes: 180 },
    { label: 'Tomorrow 9 AM', minutes: -1 }, // Special case
    { label: 'Custom', minutes: -2 }, // Special case
];

interface SnoozeSheetProps {
    visible: boolean;
    onSelect: (minutes: number) => void;
    onCustom: () => void;
    onClose: () => void;
}

export function SnoozeSheet({
    visible,
    onSelect,
    onCustom,
    onClose,
}: SnoozeSheetProps) {
    const handleSelect = (option: SnoozeOption) => {
        haptics.light();

        if (option.minutes === -2) {
            onCustom();
        } else if (option.minutes === -1) {
            // Tomorrow at 9 AM
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(9, 0, 0, 0);
            const minutesUntilTomorrow = Math.floor(
                (tomorrow.getTime() - Date.now()) / (1000 * 60)
            );
            onSelect(minutesUntilTomorrow);
        } else {
            onSelect(option.minutes);
        }
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={onClose}
                />

                <Animated.View
                    entering={SlideInDown.springify().damping(15)}
                    exiting={SlideOutDown}
                    style={styles.sheet}
                >
                    <View style={styles.handle} />

                    <Text style={styles.title}>Snooze</Text>

                    <View style={styles.options}>
                        {SNOOZE_OPTIONS.map((option, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[
                                    styles.option,
                                    index < SNOOZE_OPTIONS.length - 1 && styles.optionBorder,
                                ]}
                                onPress={() => handleSelect(option)}
                            >
                                <Ionicons
                                    name={
                                        option.minutes === -2
                                            ? 'create-outline'
                                            : option.minutes === -1
                                                ? 'sunny-outline'
                                                : 'time-outline'
                                    }
                                    size={24}
                                    color={Colors.light.tint}
                                />
                                <Text style={styles.optionText}>{option.label}</Text>
                                <Ionicons
                                    name="chevron-forward"
                                    size={20}
                                    color={Colors.light.textSecondary}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: Colors.light.overlay,
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: Colors.light.cardBackground,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 34, // Safe area for home indicator
        maxHeight: height * 0.7,
    },
    handle: {
        width: 36,
        height: 4,
        backgroundColor: Colors.light.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 8,
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.light.text,
        textAlign: 'center',
        marginBottom: 20,
    },
    options: {
        paddingHorizontal: 20,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
    },
    optionBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
    },
    optionText: {
        flex: 1,
        fontSize: 17,
        color: Colors.light.text,
        marginLeft: 12,
    },
    cancelButton: {
        marginTop: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    cancelText: {
        fontSize: 17,
        color: Colors.light.tint,
        fontWeight: '600',
    },
});
