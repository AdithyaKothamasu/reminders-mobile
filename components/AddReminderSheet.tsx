import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Keyboard,
    LayoutAnimation,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    UIManager,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { LocalSubtask } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { RecurrenceConfig } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import { getRecurrenceLabel } from '../utils/recurrence-utils';
import { RecurrenceSettingsSheet } from './RecurrenceSettingsSheet';
import { useSubscriptionContext } from './SubscriptionProvider';
import { SubtaskList } from './SubtaskList';
import { TagSelector } from './TagSelector';
import { BottomSheet } from './ui/BottomSheet';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

interface AddReminderSheetProps {
    visible: boolean;
    onClose: () => void;
    onSave: (data: { title: string; notes?: string; dueAt?: number; priority?: PriorityLevel; recurrence?: RecurrenceConfig; tagIds?: Id<'tags'>[]; subtasks?: { title: string; isCompleted: boolean }[] }) => void;
}

const priorityOptions: { value: PriorityLevel; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: '#6b7280' },
    { value: 'medium', label: 'Medium', color: '#3b82f6' },
    { value: 'high', label: 'High', color: '#f59e0b' },
    { value: 'urgent', label: 'Urgent', color: '#dc2626' },
];

export function AddReminderSheet({ visible, onClose, onSave }: AddReminderSheetProps) {
    const router = useRouter();
    const { isPremium } = useSubscriptionContext();

    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [priority, setPriority] = useState<PriorityLevel>('low');

    const [dateEnabled, setDateEnabled] = useState(false);
    const [timeEnabled, setTimeEnabled] = useState(false);

    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [dueTime, setDueTime] = useState<Date | null>(null);

    const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
    const [recurrence, setRecurrence] = useState<RecurrenceConfig | null>(null);
    const [showRecurrenceSheet, setShowRecurrenceSheet] = useState(false);

    const [selectedTagIds, setSelectedTagIds] = useState<Id<'tags'>[]>([]);
    const [subtasks, setSubtasks] = useState<LocalSubtask[]>([]);

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const handleDateToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setDateEnabled(value);

        if (value) {
            setDueDate(new Date());
            setShowDatePicker(true);
            setShowTimePicker(false);
        } else {
            setDueDate(null);
            setShowDatePicker(false);
        }
    };

    const handleTimeToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setTimeEnabled(value);

        if (value) {
            setDueTime(new Date());
            setShowTimePicker(true);
            setShowDatePicker(false);
            if (!dateEnabled) {
                setDueDate(new Date());
            }
        } else {
            setDueTime(null);
            setShowTimePicker(false);
        }
    };

    const toggleDatePicker = () => {
        if (!dateEnabled) return;
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowDatePicker(!showDatePicker);
        setShowTimePicker(false);
    };

    const toggleTimePicker = () => {
        if (!timeEnabled) return;
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowTimePicker(!showTimePicker);
        setShowDatePicker(false);
    };

    const handleDateChange = (_event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueDate(selectedDate);
        }
    };

    const handleTimeChange = (_event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueTime(selectedDate);
        }
    };

    const handleRecurrenceToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setRecurrenceEnabled(value);

        if (value) {
            setShowRecurrenceSheet(true);
        } else {
            setRecurrence(null);
        }
    };

    const handleRecurrenceSave = (config: RecurrenceConfig) => {
        setRecurrence(config);
        setRecurrenceEnabled(true);
        setShowRecurrenceSheet(false);
    };

    const handleRecurrenceClose = () => {
        setShowRecurrenceSheet(false);
        if (!recurrence) {
            setRecurrenceEnabled(false);
        }
    };

    const handleSave = () => {
        if (!title.trim()) return;

        haptics.success();

        let combinedDueAt: number | undefined;

        if (timeEnabled && dueTime) {
            const dateToUse = dueDate || new Date();
            const combined = new Date(dateToUse);
            combined.setHours(dueTime.getHours(), dueTime.getMinutes(), 0, 0);
            combinedDueAt = combined.getTime();
        } else if (dateEnabled && dueDate) {
            const combined = new Date(dueDate);
            combined.setHours(9, 0, 0, 0);
            combinedDueAt = combined.getTime();
        }

        onSave({
            title: title.trim(),
            notes: notes.trim() || undefined,
            dueAt: combinedDueAt,
            priority,
            recurrence: recurrenceEnabled ? recurrence ?? undefined : undefined,
            tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
            subtasks: subtasks.length > 0 ? subtasks.map(s => ({ title: s.title, isCompleted: s.isCompleted })) : undefined,
        });

        resetForm();
        onClose();
    };

    const resetForm = () => {
        setTitle('');
        setNotes('');
        setPriority('low');
        setDateEnabled(false);
        setTimeEnabled(false);
        setDueDate(null);
        setDueTime(null);
        setShowDatePicker(false);
        setShowTimePicker(false);
        setRecurrenceEnabled(false);
        setRecurrence(null);
        setShowRecurrenceSheet(false);
        setSelectedTagIds([]);
        setSubtasks([]);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const formatDate = (date: Date) => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow';
        }
        return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <BottomSheet visible={visible} onClose={handleClose}>
            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={handleClose} style={styles.headerButton}>
                    <Text style={styles.cancelButton}>Cancel</Text>
                </HapticTouchable>
                <Text style={styles.headerTitle}>New Reminder</Text>
                <HapticTouchable
                    onPress={handleSave}
                    disabled={!title.trim()}
                    style={styles.headerButton}
                >
                    <Text style={[
                        styles.saveButton,
                        !title.trim() && styles.saveButtonDisabled
                    ]}>
                        Add
                    </Text>
                </HapticTouchable>
            </View>

            <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                {/* Title & Notes Card */}
                <View style={styles.inputCard}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.inputCardContent}>
                        <TextInput
                            style={styles.titleInput}
                            placeholder="Title"
                            placeholderTextColor="#9ca3af"
                            value={title}
                            onChangeText={setTitle}
                            autoFocus
                        />
                        <View style={styles.separator} />
                        <TextInput
                            style={styles.notesInput}
                            placeholder="Notes"
                            placeholderTextColor="#9ca3af"
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                            numberOfLines={3}
                        />
                    </View>
                </View>

                {/* Priority Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Priority</Text>
                    <View style={styles.priorityContainer}>
                        {priorityOptions.map((option) => (
                            <HapticTouchable
                                key={option.value}
                                style={[
                                    styles.priorityButton,
                                    priority === option.value && { backgroundColor: option.color },
                                ]}
                                onPress={() => {
                                    haptics.light();
                                    setPriority(option.value);
                                }}
                                activeOpacity={0.7}
                            >
                                <Text style={[
                                    styles.priorityButtonText,
                                    { color: priority === option.value ? '#FFFFFF' : '#111827' }
                                ]}>
                                    {option.label}
                                </Text>
                            </HapticTouchable>
                        ))}
                    </View>
                </View>

                {/* Date & Time Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Due Date & Time</Text>
                    <View style={styles.dateTimeColumn}>
                        {/* Date Accordion */}
                        <View style={styles.accordionCard}>
                            {Platform.OS === 'ios' && (
                                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                            )}
                            <View style={styles.accordionContent}>
                                <View style={styles.accordionHeader}>
                                    <HapticTouchable
                                        style={styles.accordionTouchable}
                                        onPress={toggleDatePicker}
                                        activeOpacity={dateEnabled ? 0.7 : 1}
                                        disabled={!dateEnabled}
                                    >
                                        <View style={styles.accordionLabelRow}>
                                            <View style={[styles.iconContainer, { backgroundColor: '#3b82f6' }]}>
                                                <Ionicons name="calendar" size={16} color="#FFFFFF" />
                                            </View>
                                            <Text style={styles.accordionLabel}>Date</Text>
                                        </View>
                                        <Text style={[
                                            styles.accordionValue,
                                            dateEnabled && dueDate && styles.accordionValueActive
                                        ]}>
                                            {dateEnabled && dueDate ? formatDate(dueDate) : 'Off'}
                                        </Text>
                                    </HapticTouchable>
                                    <Switch
                                        value={dateEnabled}
                                        onValueChange={handleDateToggle}
                                        trackColor={{ false: '#e5e7eb', true: '#18181b' }}
                                        thumbColor="#FFFFFF"
                                    />
                                </View>

                                {showDatePicker && dateEnabled && (
                                    <View style={styles.pickerContainer}>
                                        <DateTimePicker
                                            value={dueDate || new Date()}
                                            mode="date"
                                            display="spinner"
                                            onChange={handleDateChange}
                                            minimumDate={new Date()}
                                            textColor="#111827"
                                            style={styles.picker}
                                        />
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* Time Accordion */}
                        <View style={styles.accordionCard}>
                            {Platform.OS === 'ios' && (
                                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                            )}
                            <View style={styles.accordionContent}>
                                <View style={styles.accordionHeader}>
                                    <HapticTouchable
                                        style={styles.accordionTouchable}
                                        onPress={toggleTimePicker}
                                        activeOpacity={timeEnabled ? 0.7 : 1}
                                        disabled={!timeEnabled}
                                    >
                                        <View style={styles.accordionLabelRow}>
                                            <View style={[styles.iconContainer, { backgroundColor: '#8b5cf6' }]}>
                                                <Ionicons name="time" size={16} color="#FFFFFF" />
                                            </View>
                                            <Text style={styles.accordionLabel}>Time</Text>
                                        </View>
                                        <Text style={[
                                            styles.accordionValue,
                                            timeEnabled && dueTime && styles.accordionValueActive
                                        ]}>
                                            {timeEnabled && dueTime ? formatTime(dueTime) : 'Off'}
                                        </Text>
                                    </HapticTouchable>
                                    <Switch
                                        value={timeEnabled}
                                        onValueChange={handleTimeToggle}
                                        trackColor={{ false: '#e5e7eb', true: '#18181b' }}
                                        thumbColor="#FFFFFF"
                                    />
                                </View>

                                {showTimePicker && timeEnabled && (
                                    <View style={styles.pickerContainer}>
                                        <DateTimePicker
                                            value={dueTime || new Date()}
                                            mode="time"
                                            display="spinner"
                                            onChange={handleTimeChange}
                                            textColor="#111827"
                                            style={styles.picker}
                                        />
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Recurrence Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Repeat</Text>
                    <View style={styles.accordionCard}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={styles.accordionContent}>
                            <View style={styles.accordionHeader}>
                                <HapticTouchable
                                    style={styles.accordionTouchable}
                                    onPress={() => {
                                        if (recurrenceEnabled) {
                                            setShowRecurrenceSheet(true);
                                        }
                                    }}
                                    activeOpacity={recurrenceEnabled ? 0.7 : 1}
                                    disabled={!recurrenceEnabled}
                                >
                                    <View style={styles.accordionLabelRow}>
                                        <View style={[styles.iconContainer, { backgroundColor: '#f59e0b' }]}>
                                            <Ionicons name="repeat" size={16} color="#FFFFFF" />
                                        </View>
                                        <Text style={styles.accordionLabel}>Repeat</Text>
                                    </View>
                                    <Text style={[
                                        styles.accordionValue,
                                        recurrenceEnabled && recurrence && styles.accordionValueActive
                                    ]}>
                                        {recurrenceEnabled && recurrence ? getRecurrenceLabel(recurrence) : 'Off'}
                                    </Text>
                                </HapticTouchable>
                                <Switch
                                    value={recurrenceEnabled}
                                    onValueChange={handleRecurrenceToggle}
                                    trackColor={{ false: '#e5e7eb', true: '#18181b' }}
                                    thumbColor="#FFFFFF"
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Tags Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Tags</Text>
                    <View style={styles.accordionCard}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={[styles.accordionContent, { padding: 12 }]}>
                            <TagSelector
                                selectedTagIds={selectedTagIds}
                                onTagsChange={setSelectedTagIds}
                            />
                        </View>
                    </View>
                </View>

                {/* Subtasks Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Subtasks</Text>
                    <View style={styles.accordionCard}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={[styles.accordionContent, { padding: 12 }]}>
                            <SubtaskList
                                mode="local"
                                subtasks={subtasks}
                                onSubtasksChange={setSubtasks}
                            />
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* Recurrence Settings Sheet */}
            <RecurrenceSettingsSheet
                visible={showRecurrenceSheet}
                value={recurrence}
                onClose={handleRecurrenceClose}
                onSave={handleRecurrenceSave}
                isPremium={isPremium}
                onUpgrade={() => {
                    setShowRecurrenceSheet(false);
                    onClose();
                    router.push('/(tabs)/settings');
                }}
            />
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#111827',
    },
    headerButton: {
        minWidth: 60,
    },
    cancelButton: {
        fontSize: 17,
        color: '#6b7280',
        fontWeight: '500',
    },
    saveButton: {
        fontSize: 17,
        fontWeight: '700',
        color: '#18181b',
        textAlign: 'right',
    },
    saveButtonDisabled: {
        color: '#9ca3af',
    },
    form: {
        flex: 1,
        padding: 16,
    },
    // Input Card
    inputCard: {
        borderRadius: 16,
        marginBottom: 24,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.04,
                shadowRadius: 12,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    inputCardContent: {
        padding: 0,
    },
    titleInput: {
        fontSize: 17,
        fontWeight: '600',
        padding: 16,
        color: '#111827',
    },
    separator: {
        height: 1,
        backgroundColor: '#e5e7eb',
        marginLeft: 16,
    },
    notesInput: {
        fontSize: 16,
        padding: 16,
        minHeight: 80,
        textAlignVertical: 'top',
        color: '#111827',
    },
    // Sections
    section: {
        marginBottom: 24,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10,
        marginLeft: 4,
        color: '#6b7280',
    },
    // Priority
    priorityContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.04,
                shadowRadius: 8,
            },
            android: {
                elevation: 1,
            },
        }),
    },
    priorityButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
    // Date Time
    dateTimeColumn: {
        gap: 12,
    },
    accordionCard: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.04,
                shadowRadius: 12,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    accordionContent: {},
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 16,
        minHeight: 56,
    },
    accordionTouchable: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginRight: 12,
    },
    accordionLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    accordionLabel: {
        fontSize: 17,
        fontWeight: '600',
        color: '#111827',
    },
    accordionValue: {
        fontSize: 15,
        color: '#9ca3af',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    accordionValueActive: {
        color: '#18181b',
    },
    pickerContainer: {
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    picker: {
        height: 200,
    },
});
