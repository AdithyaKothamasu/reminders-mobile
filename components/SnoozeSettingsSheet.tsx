/**
 * SnoozeSettingsSheet - Premium feature for customizing snooze options
 * Allows users to add, remove, and configure which snooze options appear in notifications
 */

import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';
import { setupDynamicNotificationCategories } from '../lib/notifications';
import {
    generateSnoozeId,
    getSnoozeIcon,
    getSnoozeSettings,
    resetSnoozeSettings,
    saveSnoozeSettings,
    SNOOZE_PRESETS,
    SnoozeOption,
    SnoozeSettings
} from '../lib/snooze-settings';
import { haptics } from '../utils/haptics';
import { BottomSheet } from './ui/BottomSheet';

interface SnoozeSettingsSheetProps {
    visible: boolean;
    onClose: () => void;
}

export function SnoozeSettingsSheet({ visible, onClose }: SnoozeSettingsSheetProps) {
    const [settings, setSettings] = useState<SnoozeSettings | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [customMinutes, setCustomMinutes] = useState('');

    // Load settings on mount
    useEffect(() => {
        if (visible) {
            loadSettings();
        }
    }, [visible]);

    const loadSettings = async () => {
        const loaded = await getSnoozeSettings();
        setSettings(loaded);
    };

    const handleSave = async (newSettings: SnoozeSettings) => {
        await saveSnoozeSettings(newSettings);
        setSettings(newSettings);

        // Update notification categories with new settings
        await setupDynamicNotificationCategories(newSettings.options);
    };

    const toggleOption = useCallback(async (optionId: string) => {
        if (!settings) return;

        const enabledCount = settings.options.filter(o => o.isEnabled).length;
        const option = settings.options.find(o => o.id === optionId);

        if (!option) return;

        // If enabling and already at max 3, show alert
        if (!option.isEnabled && enabledCount >= 3) {
            Alert.alert(
                'Maximum Reached',
                'iOS allows only 3 snooze options in notifications. Please disable another option first.',
                [{ text: 'OK' }]
            );
            return;
        }

        haptics.light();
        const updated: SnoozeSettings = {
            ...settings,
            options: settings.options.map(o =>
                o.id === optionId ? { ...o, isEnabled: !o.isEnabled } : o
            ),
        };
        await handleSave(updated);
    }, [settings]);

    const removeOption = useCallback(async (optionId: string) => {
        if (!settings) return;

        haptics.light();
        const updated: SnoozeSettings = {
            ...settings,
            options: settings.options.filter(o => o.id !== optionId),
        };
        await handleSave(updated);
    }, [settings]);

    const addPresetOption = useCallback(async (preset: { label: string; minutes: number }) => {
        if (!settings) return;

        const id = generateSnoozeId(preset.minutes);

        // Check if already exists
        if (settings.options.some(o => o.id === id)) {
            Alert.alert('Already Added', 'This snooze option already exists.');
            return;
        }

        haptics.light();
        const newOption: SnoozeOption = {
            id,
            label: preset.label,
            minutes: preset.minutes,
            icon: getSnoozeIcon(preset.minutes),
            isEnabled: false,
        };

        const updated: SnoozeSettings = {
            ...settings,
            options: [...settings.options, newOption],
        };
        await handleSave(updated);
        setShowAddModal(false);
    }, [settings]);

    const addCustomMinutes = useCallback(async () => {
        const mins = parseInt(customMinutes, 10);
        if (isNaN(mins) || mins <= 0) {
            Alert.alert('Invalid', 'Please enter a valid number of minutes.');
            return;
        }

        await addPresetOption({ label: `${mins} minutes`, minutes: mins });
        setCustomMinutes('');
    }, [customMinutes, addPresetOption]);

    const handleReset = useCallback(async () => {
        Alert.alert(
            'Reset to Defaults',
            'This will reset all snooze options to their default values. Continue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: async () => {
                        haptics.light();
                        const defaults = await resetSnoozeSettings();
                        setSettings(defaults);
                        await setupDynamicNotificationCategories(defaults.options);
                    },
                },
            ]
        );
    }, []);

    const formatDuration = (minutes: number): string => {
        if (minutes === -1) return 'Tomorrow 9 AM';
        if (minutes === -2) return 'This evening 6 PM';
        if (minutes < 60) return `${minutes} min`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (mins === 0) return `${hours} hr`;
        return `${hours} hr ${mins} min`;
    };

    const enabledCount = settings?.options.filter(o => o.isEnabled).length ?? 0;

    // Render main content or add modal content based on state
    const renderContent = () => {
        if (showAddModal) {
            return (
                <View style={styles.content}>
                    <View style={styles.header}>
                        <HapticTouchable onPress={() => {
                            setShowAddModal(false);
                            setCustomMinutes('');
                        }}>
                            <Text style={styles.cancelText}>Back</Text>
                        </HapticTouchable>
                        <Text style={styles.title}>Add Snooze Option</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* Custom input at the top so keyboard doesn't cover it */}
                    <View style={styles.customInputRow}>
                        <TextInput
                            style={styles.customInput}
                            placeholder="Enter minutes (e.g., 45)"
                            placeholderTextColor={Colors.light.textSecondary}
                            keyboardType="number-pad"
                            value={customMinutes}
                            onChangeText={setCustomMinutes}
                        />
                        <HapticTouchable
                            style={[styles.customAddButton, !customMinutes && styles.customAddButtonDisabled]}
                            onPress={addCustomMinutes}
                            disabled={!customMinutes}
                        >
                            <Text style={styles.customAddText}>Add</Text>
                        </HapticTouchable>
                    </View>

                    <Text style={styles.presetsLabel}>Or choose a preset:</Text>

                    <ScrollView style={styles.presetsList} showsVerticalScrollIndicator={false}>
                        {SNOOZE_PRESETS.map((preset, index) => {
                            const exists = settings?.options.some(
                                o => o.id === generateSnoozeId(preset.minutes)
                            );
                            return (
                                <HapticTouchable
                                    key={index}
                                    style={[styles.presetRow, exists && styles.presetDisabled]}
                                    onPress={() => !exists && addPresetOption(preset)}
                                    disabled={exists}
                                >
                                    <Ionicons
                                        name={getSnoozeIcon(preset.minutes)}
                                        size={20}
                                        color={exists ? Colors.light.textSecondary : Colors.light.tint}
                                    />
                                    <Text style={[styles.presetLabel, exists && styles.presetLabelDisabled]}>
                                        {preset.label}
                                    </Text>
                                    {exists && (
                                        <Text style={styles.presetAdded}>Added</Text>
                                    )}
                                </HapticTouchable>
                            );
                        })}
                    </ScrollView>
                </View>
            );
        }

        return (
            <View style={styles.content}>
                <View style={styles.header}>
                    <HapticTouchable onPress={onClose}>
                        <Text style={styles.cancelText}>Done</Text>
                    </HapticTouchable>
                    <Text style={styles.title}>Customize Snooze</Text>
                    <View style={{ width: 40 }} />
                </View>

                <Text style={styles.subtitle}>
                    Select up to 3 options for notification actions ({enabledCount}/3 selected)
                </Text>

                <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
                    {settings?.options.map((option) => (
                        <View key={option.id} style={styles.optionRow}>
                            <View style={styles.optionIcon}>
                                <Ionicons name={option.icon} size={22} color={Colors.light.tint} />
                            </View>
                            <View style={styles.optionInfo}>
                                <Text style={styles.optionLabel}>{option.label}</Text>
                                {option.minutes > 0 && (
                                    <Text style={styles.optionDuration}>
                                        {formatDuration(option.minutes)}
                                    </Text>
                                )}
                            </View>
                            <Switch
                                value={option.isEnabled}
                                onValueChange={() => toggleOption(option.id)}
                                trackColor={{ false: Colors.light.border, true: Colors.light.tint }}
                            />
                            <HapticTouchable
                                onPress={() => removeOption(option.id)}
                                style={styles.deleteButton}
                            >
                                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                            </HapticTouchable>
                        </View>
                    ))}
                </ScrollView>

                <HapticTouchable
                    style={styles.addButton}
                    onPress={() => setShowAddModal(true)}
                >
                    <Ionicons name="add-circle" size={24} color={Colors.light.tint} />
                    <Text style={styles.addButtonText}>Add Snooze Option</Text>
                </HapticTouchable>

                <HapticTouchable
                    style={styles.resetButton}
                    onPress={handleReset}
                >
                    <Text style={styles.resetButtonText}>Reset to Defaults</Text>
                </HapticTouchable>
            </View>
        );
    };

    return (
        <BottomSheet visible={visible} onClose={onClose}>
            {renderContent()}
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: Colors.light.text,
    },
    cancelText: {
        fontSize: 17,
        color: Colors.light.tint,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.light.textSecondary,
        marginTop: 16,
        marginBottom: 12,
    },
    optionsList: {
        flex: 1,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
    },
    optionIcon: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: Colors.light.background,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    optionInfo: {
        flex: 1,
    },
    optionLabel: {
        fontSize: 16,
        color: Colors.light.text,
        fontWeight: '500',
    },
    optionDuration: {
        fontSize: 13,
        color: Colors.light.textSecondary,
        marginTop: 2,
    },
    deleteButton: {
        padding: 8,
        marginLeft: 8,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        marginTop: 16,
        marginBottom: 20,
        backgroundColor: Colors.light.background,
        borderRadius: 12,
    },
    addButtonText: {
        fontSize: 16,
        color: Colors.light.tint,
        fontWeight: '600',
        marginLeft: 8,
    },
    resetButton: {
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 20,
    },
    resetButtonText: {
        fontSize: 14,
        color: Colors.light.textSecondary,
    },
    presetsList: {
        flex: 1,
        marginTop: 16,
    },
    presetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
    },
    presetDisabled: {
        opacity: 0.5,
    },
    presetLabel: {
        fontSize: 16,
        color: Colors.light.text,
        marginLeft: 12,
        flex: 1,
    },
    presetLabelDisabled: {
        color: Colors.light.textSecondary,
    },
    presetAdded: {
        fontSize: 13,
        color: Colors.light.textSecondary,
    },
    presetsLabel: {
        fontSize: 14,
        color: Colors.light.textSecondary,
        marginBottom: 8,
    },
    customInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        marginBottom: 12,
        gap: 12,
    },
    customInput: {
        flex: 1,
        height: 44,
        backgroundColor: Colors.light.background,
        borderRadius: 10,
        paddingHorizontal: 16,
        fontSize: 16,
        color: Colors.light.text,
    },
    customAddButton: {
        backgroundColor: Colors.light.tint,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 10,
    },
    customAddButtonDisabled: {
        opacity: 0.5,
    },
    customAddText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
});
