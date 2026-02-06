import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    SlideInDown,
    SlideOutDown
} from 'react-native-reanimated';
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

    useEffect(() => {
        if (visible) {
            loadOptions();
        }
    }, [visible]);

    const loadOptions = async () => {
        const settings = await getSnoozeSettings();
        setOptions(settings.options);
    };

    const handleSelect = (option: StoredSnoozeOption) => {
        haptics.light();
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
                                activeOpacity={0.7}
                            >
                                <View style={styles.optionIconContainer}>
                                    <Ionicons
                                        name={option.icon as SnoozeIconName}
                                        size={20}
                                        color="#18181b"
                                    />
                                </View>
                                <Text style={styles.optionText}>{option.label}</Text>
                                <Ionicons
                                    name="chevron-forward"
                                    size={18}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>
                        ))}

                        {/* Custom option */}
                        <TouchableOpacity
                            style={styles.option}
                            onPress={handleCustom}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.optionIconContainer, styles.customIcon]}>
                                <Ionicons
                                    name="create-outline"
                                    size={20}
                                    color="#6b7280"
                                />
                            </View>
                            <Text style={styles.optionText}>Custom</Text>
                            <Ionicons
                                name="chevron-forward"
                                size={18}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={onClose}
                        activeOpacity={0.7}
                    >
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
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#f2f2f2',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 34,
        maxHeight: height * 0.7,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -8 },
                shadowOpacity: 0.1,
                shadowRadius: 24,
            },
            android: {
                elevation: 16,
            },
        }),
    },
    handle: {
        width: 40,
        height: 5,
        backgroundColor: '#d1d5db',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: '800',
        color: '#111827',
        textAlign: 'center',
        marginBottom: 24,
        letterSpacing: -0.5,
    },
    options: {
        paddingHorizontal: 20,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
    },
    optionBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    optionIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    customIcon: {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: '#e5e7eb',
        borderStyle: 'dashed',
    },
    optionText: {
        flex: 1,
        fontSize: 17,
        color: '#111827',
        fontWeight: '600',
    },
    cancelButton: {
        marginTop: 16,
        marginHorizontal: 20,
        paddingVertical: 16,
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 14,
    },
    cancelText: {
        fontSize: 17,
        color: '#6b7280',
        fontWeight: '600',
    },
});
