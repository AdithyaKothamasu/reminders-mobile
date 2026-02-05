import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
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
    TouchableOpacity,
    UIManager,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { LocalSubtask } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { RecurrenceConfig } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import { getRecurrenceLabel } from '../utils/recurrence-utils';
import { RecurrenceSettingsSheet } from './RecurrenceSettingsSheet';
import { SubtaskList } from './SubtaskList';
import { useSubscriptionContext } from './SubscriptionProvider';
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
    { value: 'low', label: 'Low', color: '#8E8E93' },
    { value: 'medium', label: 'Medium', color: '#007AFF' },
    { value: 'high', label: 'High', color: '#FF9500' },
    { value: 'urgent', label: 'Urgent', color: '#FF3B30' },
];

export function AddReminderSheet({ visible, onClose, onSave }: AddReminderSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';
    const router = useRouter();
    const { isPremium } = useSubscriptionContext();

    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [priority, setPriority] = useState<PriorityLevel>('low');

    // Toggle states for enabling date/time
    const [dateEnabled, setDateEnabled] = useState(false);
    const [timeEnabled, setTimeEnabled] = useState(false);

    // Actual date/time values
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [dueTime, setDueTime] = useState<Date | null>(null);

    // Recurrence state
    const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
    const [recurrence, setRecurrence] = useState<RecurrenceConfig | null>(null);
    const [showRecurrenceSheet, setShowRecurrenceSheet] = useState(false);

    // Tags state
    const [selectedTagIds, setSelectedTagIds] = useState<Id<'tags'>[]>([]);

    // Subtasks state
    const [subtasks, setSubtasks] = useState<LocalSubtask[]>([]);

    // Accordion state (picker visibility)
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const handleDateToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setDateEnabled(value);

        if (value) {
            // Set default to today when enabled and open picker
            setDueDate(new Date());
            setShowDatePicker(true);
            setShowTimePicker(false);
        } else {
            // Clear date when disabled
            setDueDate(null);
            setShowDatePicker(false);
        }
    };

    const handleTimeToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setTimeEnabled(value);

        if (value) {
            // Set default to current time when enabled and open picker
            setDueTime(new Date());
            setShowTimePicker(true);
            setShowDatePicker(false);
            // If time is enabled but date isn't, implicitly use today
            if (!dateEnabled) {
                setDueDate(new Date());
            }
        } else {
            // Clear time when disabled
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
        setShowTimePicker(false); // Close other picker
    };

    const toggleTimePicker = () => {
        if (!timeEnabled) return;
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowTimePicker(!showTimePicker);
        setShowDatePicker(false); // Close other picker
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueDate(selectedDate);
        }
    };

    const handleTimeChange = (event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueTime(selectedDate);
        }
    };

    const handleRecurrenceToggle = (value: boolean) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setRecurrenceEnabled(value);

        if (value) {
            // Open recurrence settings sheet
            setShowRecurrenceSheet(true);
        } else {
            // Clear recurrence when disabled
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
        // If no recurrence was saved, disable the toggle
        if (!recurrence) {
            setRecurrenceEnabled(false);
        }
    };

    const handleSave = () => {
        if (!title.trim()) return;

        haptics.success();

        let combinedDueAt: number | undefined;

        // Only set dueAt if time is enabled (which implies date)
        if (timeEnabled && dueTime) {
            const dateToUse = dueDate || new Date(); // Use today if no explicit date
            const combined = new Date(dateToUse);
            combined.setHours(dueTime.getHours(), dueTime.getMinutes(), 0, 0);
            combinedDueAt = combined.getTime();
        } else if (dateEnabled && dueDate) {
            // Date only (no time): set to 9 AM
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
            <View style={styles.header}>
                <TouchableOpacity onPress={handleClose}>
                    <Text style={[styles.cancelButton, { color: colors.tint }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>New Reminder</Text>
                <TouchableOpacity onPress={handleSave} disabled={!title.trim()}>
                    <Text style={[
                        styles.saveButton,
                        { color: title.trim() ? colors.tint : colors.textSecondary }
                    ]}>
                        Add
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                <View style={[styles.inputGroup, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                    <TextInput
                        style={[styles.titleInput, { color: colors.text }]}
                        placeholder="Title"
                        placeholderTextColor={colors.textSecondary}
                        value={title}
                        onChangeText={setTitle}
                        autoFocus
                    />
                    <View style={[styles.separator, { backgroundColor: isDark ? '#38383A' : '#E5E5EA' }]} />
                    <TextInput
                        style={[styles.notesInput, { color: colors.text }]}
                        placeholder="Notes"
                        placeholderTextColor={colors.textSecondary}
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Priority</Text>
                    <View style={styles.priorityContainer}>
                        {priorityOptions.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={[
                                    styles.priorityButton,
                                    {
                                        backgroundColor: priority === option.value
                                            ? option.color
                                            : isDark ? '#1C1C1E' : '#FFFFFF',
                                        borderColor: priority === option.value ? option.color : 'transparent',
                                    }
                                ]}
                                onPress={() => {
                                    haptics.light();
                                    setPriority(option.value);
                                }}
                            >
                                <Text style={[
                                    styles.priorityButtonText,
                                    { color: priority === option.value ? '#FFFFFF' : colors.text }
                                ]}>
                                    {option.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Due Date & Time</Text>
                    <View style={styles.dateTimeColumn}>

                        {/* Date Accordion */}
                        <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                            <View style={styles.accordionHeader}>
                                <TouchableOpacity
                                    style={styles.accordionTouchable}
                                    onPress={toggleDatePicker}
                                    activeOpacity={dateEnabled ? 0.7 : 1}
                                    disabled={!dateEnabled}
                                >
                                    <View style={styles.accordionLabelRow}>
                                        <View style={[styles.iconContainer, { backgroundColor: colors.tint }]}>
                                            <Ionicons name="calendar" size={18} color="#FFFFFF" />
                                        </View>
                                        <Text style={[styles.accordionLabel, { color: colors.text }]}>Date</Text>
                                    </View>
                                    <Text style={[
                                        styles.accordionValue,
                                        { color: dateEnabled && dueDate ? colors.tint : colors.textSecondary }
                                    ]}>
                                        {dateEnabled && dueDate ? formatDate(dueDate) : 'Off'}
                                    </Text>
                                </TouchableOpacity>
                                <Switch
                                    value={dateEnabled}
                                    onValueChange={handleDateToggle}
                                    trackColor={{ false: isDark ? '#39393D' : '#E5E5EA', true: colors.tint }}
                                    thumbColor="#FFFFFF"
                                />
                            </View>

                            {showDatePicker && dateEnabled && (
                                <View style={[styles.pickerContainer, { borderTopColor: isDark ? '#38383A' : '#E5E5EA' }]}>
                                    <DateTimePicker
                                        value={dueDate || new Date()}
                                        mode="date"
                                        display="spinner"
                                        onChange={handleDateChange}
                                        minimumDate={new Date()}
                                        textColor={colors.text}
                                        style={styles.picker}
                                    />
                                </View>
                            )}
                        </View>

                        {/* Time Accordion */}
                        <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                            <View style={styles.accordionHeader}>
                                <TouchableOpacity
                                    style={styles.accordionTouchable}
                                    onPress={toggleTimePicker}
                                    activeOpacity={timeEnabled ? 0.7 : 1}
                                    disabled={!timeEnabled}
                                >
                                    <View style={styles.accordionLabelRow}>
                                        <View style={[styles.iconContainer, { backgroundColor: '#007AFF' }]}>
                                            <Ionicons name="time" size={18} color="#FFFFFF" />
                                        </View>
                                        <Text style={[styles.accordionLabel, { color: colors.text }]}>Time</Text>
                                    </View>
                                    <Text style={[
                                        styles.accordionValue,
                                        { color: timeEnabled && dueTime ? colors.tint : colors.textSecondary }
                                    ]}>
                                        {timeEnabled && dueTime ? formatTime(dueTime) : 'Off'}
                                    </Text>
                                </TouchableOpacity>
                                <Switch
                                    value={timeEnabled}
                                    onValueChange={handleTimeToggle}
                                    trackColor={{ false: isDark ? '#39393D' : '#E5E5EA', true: colors.tint }}
                                    thumbColor="#FFFFFF"
                                />
                            </View>

                            {showTimePicker && timeEnabled && (
                                <View style={[styles.pickerContainer, { borderTopColor: isDark ? '#38383A' : '#E5E5EA' }]}>
                                    <DateTimePicker
                                        value={dueTime || new Date()}
                                        mode="time"
                                        display="spinner"
                                        onChange={handleTimeChange}
                                        textColor={colors.text}
                                        style={styles.picker}
                                    />
                                </View>
                            )}
                        </View>

                    </View>
                </View>

                {/* Recurrence Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Repeat</Text>
                    <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                        <View style={styles.accordionHeader}>
                            <TouchableOpacity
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
                                    <View style={[styles.iconContainer, { backgroundColor: '#FF9500' }]}>
                                        <Ionicons name="repeat" size={18} color="#FFFFFF" />
                                    </View>
                                    <Text style={[styles.accordionLabel, { color: colors.text }]}>Repeat</Text>
                                </View>
                                <Text style={[
                                    styles.accordionValue,
                                    { color: recurrenceEnabled && recurrence ? colors.tint : colors.textSecondary }
                                ]}>
                                    {recurrenceEnabled && recurrence ? getRecurrenceLabel(recurrence) : 'Off'}
                                </Text>
                            </TouchableOpacity>
                            <Switch
                                value={recurrenceEnabled}
                                onValueChange={handleRecurrenceToggle}
                                trackColor={{ false: isDark ? '#39393D' : '#E5E5EA', true: colors.tint }}
                                thumbColor="#FFFFFF"
                            />
                        </View>
                    </View>
                </View>

                {/* Tags Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Tags</Text>
                    <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF', padding: 12 }]}>
                        <TagSelector
                            selectedTagIds={selectedTagIds}
                            onTagsChange={setSelectedTagIds}
                        />
                    </View>
                </View>

                {/* Subtasks Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Subtasks</Text>
                    <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF', padding: 12 }]}>
                        <SubtaskList
                            mode="local"
                            subtasks={subtasks}
                            onSubtasksChange={setSubtasks}
                        />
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
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    cancelButton: {
        fontSize: 17,
    },
    saveButton: {
        fontSize: 17,
        fontWeight: '600',
    },
    form: {
        flex: 1,
        padding: 16,
    },
    inputGroup: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 24,
    },
    titleInput: {
        fontSize: 17,
        padding: 16,
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 16,
    },
    notesInput: {
        fontSize: 17,
        padding: 16,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    section: {
        marginBottom: 24,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10,
        marginLeft: 4,
    },
    priorityContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityButton: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
    },
    priorityButtonText: {
        fontSize: 14,
        fontWeight: '600',
    },
    dateTimeColumn: {
        gap: 12,
    },
    accordionItem: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: 16,
        minHeight: 52,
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
        width: 30,
        height: 30,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    accordionLabel: {
        fontSize: 17,
    },
    accordionValue: {
        fontSize: 17,
    },
    pickerContainer: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    picker: {
        height: 200,
    },
});

