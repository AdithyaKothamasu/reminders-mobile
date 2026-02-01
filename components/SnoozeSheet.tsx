import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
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
import {
    calculateSnoozeMinutes,
    getSnoozeSettings,
    SnoozeIconName,
    SnoozeOption as StoredSnoozeOption,
} from '../lib/snooze-settings';
import { haptics } from '../utils/haptics';

const { height } = Dimensions.get('window');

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
    const [options, setOptions] = useState<StoredSnoozeOption[]>([]);

    // Load snooze options when sheet opens
    useEffect(() => {
        if (visible) {
            loadOptions();
        }
    }, [visible]);

    const loadOptions = async () => {
        const settings = await getSnoozeSettings();
        // Include all options, plus a Custom option at the end
        setOptions(settings.options);
    };

    const handleSelect = (option: StoredSnoozeOption) => {
        haptics.light();

        // Calculate actual minutes for special types
        const actualMinutes = calculateSnoozeMinutes(option.minutes);
        onSelect(actualMinutes);
        onClose();
    };

    const handleCustom = () => {
        haptics.light();
        onCustom();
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
                        {options.map((option, index) => (
                            <TouchableOpacity
                                key={option.id}
                                style={[
                                    styles.option,
                                    index < options.length && styles.optionBorder,
                                ]}
                                onPress={() => handleSelect(option)}
                            >
                                <Ionicons
                                    name={option.icon as SnoozeIconName}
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

                        {/* Custom option always at the end */}
                        <TouchableOpacity
                            style={styles.option}
                            onPress={handleCustom}
                        >
                            <Ionicons
                                name="create-outline"
                                size={24}
                                color={Colors.light.tint}
                            />
                            <Text style={styles.optionText}>Custom</Text>
                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color={Colors.light.textSecondary}
                            />
                        </TouchableOpacity>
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
