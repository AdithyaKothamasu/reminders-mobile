import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    LayoutAnimation,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    UIManager,
    View,
} from 'react-native';

import { HapticTouchable } from './ui/HapticTouchable';
import { useSetReminderTags } from '../hooks/useTags';
import { Id } from '../lib/api';
import { RecurrenceConfig } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import { getRecurrenceLabel } from '../utils/recurrence-utils';
import { CalendarPickerModal } from './CalendarPickerModal';
import { RecurrenceSettingsSheet } from './RecurrenceSettingsSheet';
import { Tag } from './ReminderItem';
import { SubtaskList } from './SubtaskList';
import { useSubscriptionContext } from './SubscriptionProvider';
import { TagSelector } from './TagSelector';
import { BottomSheet } from './ui/BottomSheet';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Dark theme color palette matching design mockup
const DARK = {
    background: '#1C1C1E',
    card: '#2C2C2E',
    elevated: '#3A3A3C',
    textPrimary: '#F5F0E8',
    textSecondary: '#8E8E93',
    textPlaceholder: '#636366',
    separator: '#38383A',
    accent: '#4A90D9',
    toggleOn: '#B5A580',
    toggleOff: '#48484A',
    destructive: '#FF453A',
    pillBorder: '#48484A',
    selectedBorder: '#F5F0E8',
};

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export interface ReminderData {
    _id: string;
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: PriorityLevel;
    isCompleted: boolean;
    isRecurring?: boolean;
    recurrence?: RecurrenceConfig;
    clientId?: string;
    listId?: string;
    tags?: Tag[];
}

interface EditReminderSheetProps {
    visible: boolean;
    reminder: ReminderData | null;
    onClose: () => void;
    onSave: (data: {
        title: string;
        notes?: string;
        dueAt?: number;
        priority?: PriorityLevel;
        recurrence?: RecurrenceConfig;
        tagIds?: Id<'tags'>[];
    }) => void;
    onDelete: () => void;
}

const priorityOptions: { value: PriorityLevel; label: string }[] = [
    { value: 'low', label: 'LOW' },
    { value: 'medium', label: 'MEDIUM' },
    { value: 'high', label: 'HIGH' },
    { value: 'urgent', label: 'URGENT' },
];

export function EditReminderSheet({ visible, reminder, onClose, onSave, onDelete }: EditReminderSheetProps) {
    const router = useRouter();
    const { isPremium } = useSubscriptionContext();
    const { setTagsForReminder } = useSetReminderTags();
    const scrollRef = useRef<ScrollView>(null);
    const [scrollKey, setScrollKey] = useState(0);

    // Force fresh ScrollView mount when sheet opens to reset any stale insets
    useEffect(() => {
        if (visible) {
            setScrollKey((k) => k + 1);
            // Scroll to top after layout settles to ensure title is visible
            const timeout = setTimeout(() => {
                scrollRef.current?.scrollTo({ y: 0, animated: false });
            }, 150);
            return () => clearTimeout(timeout);
        }
    }, [visible]);

    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [priority, setPriority] = useState<PriorityLevel>('low');

    // Date/Time state
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [dueTime, setDueTime] = useState<Date | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    // Recurrence state
    const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
    const [recurrence, setRecurrence] = useState<RecurrenceConfig | null>(null);
    const [showRecurrenceSheet, setShowRecurrenceSheet] = useState(false);

    // Tags state
    const [selectedTagIds, setSelectedTagIds] = useState<Id<'tags'>[]>([]);

    // Initialize form with reminder data
    useEffect(() => {
        if (reminder && visible) {
            setTitle(reminder.title);
            setNotes(reminder.notes || '');
            setPriority(reminder.priority || 'low');

            if (reminder.dueAt) {
                const date = new Date(reminder.dueAt);
                setDueDate(date);
                // Check if time is set (not midnight / 9am default)
                const hours = date.getHours();
                const minutes = date.getMinutes();
                if (hours !== 9 || minutes !== 0) {
                    setDueTime(date);
                } else {
                    setDueTime(null);
                }
            } else {
                setDueDate(null);
                setDueTime(null);
            }

            setShowCalendar(false);
            setShowTimePicker(false);

            if (reminder.recurrence) {
                setRecurrence(reminder.recurrence);
                setRecurrenceEnabled(true);
            } else {
                setRecurrence(null);
                setRecurrenceEnabled(false);
            }
            setShowRecurrenceSheet(false);

            if (reminder.tags && reminder.tags.length > 0) {
                setSelectedTagIds(reminder.tags.map((tag: Tag) => tag._id));
            } else {
                setSelectedTagIds([]);
            }
        }
    }, [reminder, visible]);

    // --- Date helpers ---
    const formatDateForCalendar = (date: Date): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const parseDateFromCalendar = (dateString: string): Date => {
        const [year, month, day] = dateString.split('-').map(Number);
        return new Date(year, month - 1, day);
    };

    const formatDisplayDate = (date: Date): string => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) return 'Today';
        if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
        return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const formatDisplayTime = (date: Date): string => {
        return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    // --- Handlers ---
    const handleDatePillPress = () => {
        haptics.selection();
        Keyboard.dismiss();
        setShowCalendar(true);
    };

    const handleCalendarSelect = (dateString: string) => {
        const selectedDate = parseDateFromCalendar(dateString);
        setDueDate(selectedDate);
        setShowCalendar(false);
    };

    const handleTimePillPress = () => {
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowTimePicker(!showTimePicker);

        if (!dueDate) {
            setDueDate(new Date());
        }
        if (!dueTime) {
            setDueTime(new Date());
        }
    };

    const handleTimeChange = (_event: unknown, selectedDate?: Date) => {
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

        if (dueTime && dueDate) {
            const combined = new Date(dueDate);
            combined.setHours(dueTime.getHours(), dueTime.getMinutes(), 0, 0);
            combinedDueAt = combined.getTime();
        } else if (dueDate) {
            const combined = new Date(dueDate);
            combined.setHours(9, 0, 0, 0);
            combinedDueAt = combined.getTime();
        }

        const reminderId = reminder?._id;
        const tagIds = [...selectedTagIds];

        onSave({
            title: title.trim(),
            notes: notes.trim() || undefined,
            dueAt: combinedDueAt,
            priority,
            recurrence: recurrenceEnabled ? recurrence ?? undefined : undefined,
            tagIds: tagIds.length > 0 ? tagIds : undefined,
        });

        onClose();

        // Sync tags after a short delay so the reminder update mutation
        // (which includes async notification work) lands first and isn't
        // beaten by the tag mutation in the backend's LWW check.
        if (reminderId) {
            setTimeout(() => {
                setTagsForReminder(reminderId as Id<'reminders'>, tagIds);
            }, 500);
        }
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete();
        onClose();
    };

    if (!reminder) return null;

    const todayString = formatDateForCalendar(new Date());

    return (
        <BottomSheet visible={visible} onClose={onClose} backgroundColor={DARK.background}>
            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={onClose} style={styles.headerButton}>
                    <Text style={styles.cancelText}>Cancel</Text>
                </HapticTouchable>
                <HapticTouchable
                    onPress={handleSave}
                    disabled={!title.trim()}
                    style={styles.headerButton}
                >
                    <Text style={[
                        styles.saveText,
                        !title.trim() && styles.saveTextDisabled,
                    ]}>
                        Save
                    </Text>
                </HapticTouchable>
            </View>

            <ScrollView
                key={scrollKey}
                ref={scrollRef}
                style={styles.scrollView}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentInsetAdjustmentBehavior="never"
                automaticallyAdjustKeyboardInsets
            >
                {/* Title Input */}
                <TextInput
                    style={styles.titleInput}
                    placeholder="Title"
                    placeholderTextColor={DARK.textPlaceholder}
                    value={title}
                    onChangeText={setTitle}
                    selectionColor={DARK.accent}
                />

                {/* Notes Input */}
                <TextInput
                    style={styles.notesInput}
                    placeholder="Notes"
                    placeholderTextColor={DARK.textPlaceholder}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={2}
                    selectionColor={DARK.accent}
                />

                {/* WHEN Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>WHEN</Text>
                    <View style={styles.whenRow}>
                        {/* Date Pill */}
                        <Pressable
                            style={[styles.whenPill, dueDate ? styles.whenPillActive : null]}
                            onPress={handleDatePillPress}
                        >
                            <Ionicons name="calendar-outline" size={18} color={dueDate ? DARK.textPrimary : DARK.textSecondary} />
                            <Text style={[styles.whenPillText, dueDate ? styles.whenPillTextActive : null]}>
                                {dueDate ? formatDisplayDate(dueDate) : 'Date'}
                            </Text>
                        </Pressable>

                        {/* Time Pill */}
                        <Pressable
                            style={[styles.whenPill, dueTime ? styles.whenPillActive : null]}
                            onPress={handleTimePillPress}
                        >
                            <Ionicons name="time-outline" size={18} color={dueTime ? DARK.textPrimary : DARK.textSecondary} />
                            <Text style={[styles.whenPillText, dueTime ? styles.whenPillTextActive : null]}>
                                {dueTime ? formatDisplayTime(dueTime) : 'Time'}
                            </Text>
                        </Pressable>
                    </View>

                    {/* Inline Time Picker */}
                    {showTimePicker && (
                        <View style={styles.timePickerContainer}>
                            <DateTimePicker
                                value={dueTime || new Date()}
                                mode="time"
                                display="spinner"
                                onChange={handleTimeChange}
                                textColor={DARK.textPrimary}
                                style={styles.timePicker}
                            />
                        </View>
                    )}
                </View>

                {/* Repeat Section */}
                <View style={styles.section}>
                    <View style={styles.toggleRow}>
                        <Text style={styles.toggleLabel}>Repeat</Text>
                        <Switch
                            value={recurrenceEnabled}
                            onValueChange={handleRecurrenceToggle}
                            trackColor={{ false: DARK.toggleOff, true: DARK.toggleOn }}
                            thumbColor={DARK.textPrimary}
                        />
                    </View>
                    {recurrenceEnabled && recurrence ? (
                        <HapticTouchable
                            onPress={() => setShowRecurrenceSheet(true)}
                            style={styles.recurrenceLabelContainer}
                        >
                            <Text style={styles.recurrenceLabel}>
                                {getRecurrenceLabel(recurrence)}
                            </Text>
                        </HapticTouchable>
                    ) : null}
                </View>

                {/* PRIORITY Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>PRIORITY</Text>
                    <View style={styles.priorityRow}>
                        {priorityOptions.map((option) => {
                            const isSelected = priority === option.value;
                            return (
                                <Pressable
                                    key={option.value}
                                    style={[
                                        styles.priorityPill,
                                        isSelected && styles.priorityPillSelected,
                                    ]}
                                    onPress={() => {
                                        haptics.light();
                                        setPriority(option.value);
                                    }}
                                >
                                    <Text style={[
                                        styles.priorityPillText,
                                        isSelected && styles.priorityPillTextSelected,
                                    ]}>
                                        {option.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* TAGS Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>TAGS</Text>
                    <View style={styles.card}>
                        <TagSelector
                            selectedTagIds={selectedTagIds}
                            onTagsChange={setSelectedTagIds}
                        />
                    </View>
                </View>

                {/* SUBTASKS Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>SUBTASKS</Text>
                    <View style={styles.card}>
                        <SubtaskList
                            mode="remote"
                            reminderId={reminder._id as Id<'reminders'>}
                        />
                    </View>
                </View>

                {/* Delete Button */}
                <Pressable
                    style={styles.deleteButton}
                    onPress={handleDelete}
                >
                    <Ionicons name="trash-outline" size={20} color={DARK.destructive} />
                    <Text style={styles.deleteButtonText}>Delete Reminder</Text>
                </Pressable>

                {/* Bottom spacing */}
                <View style={styles.bottomSpacer} />
            </ScrollView>

            {/* Calendar Picker Modal */}
            <CalendarPickerModal
                visible={showCalendar}
                selectedDate={dueDate ? formatDateForCalendar(dueDate) : null}
                onSelect={handleCalendarSelect}
                onClose={() => setShowCalendar(false)}
                minDate={todayString}
            />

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
    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    headerButton: {
        minWidth: 60,
    },
    cancelText: {
        fontSize: 17,
        fontWeight: '500',
        color: DARK.textSecondary,
    },
    saveText: {
        fontSize: 17,
        fontWeight: '700',
        color: DARK.textPrimary,
        textAlign: 'right',
    },
    saveTextDisabled: {
        color: DARK.textPlaceholder,
    },

    // ScrollView
    scrollView: {
        flex: 1,
        paddingHorizontal: 20,
    },

    // Title & Notes
    titleInput: {
        fontSize: 28,
        fontWeight: '700',
        color: DARK.textPrimary,
        paddingVertical: 8,
        marginBottom: 4,
    },
    notesInput: {
        fontSize: 16,
        color: DARK.textSecondary,
        paddingVertical: 4,
        marginBottom: 24,
        minHeight: 40,
        textAlignVertical: 'top',
    },

    // Sections
    section: {
        marginBottom: 28,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1,
        color: DARK.textSecondary,
        marginBottom: 12,
    },

    // WHEN pills
    whenRow: {
        flexDirection: 'row',
        gap: 12,
    },
    whenPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: DARK.card,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderCurve: 'continuous',
    },
    whenPillActive: {
        borderWidth: 1,
        borderColor: DARK.pillBorder,
    },
    whenPillText: {
        fontSize: 15,
        fontWeight: '600',
        color: DARK.textSecondary,
    },
    whenPillTextActive: {
        color: DARK.textPrimary,
    },

    // Time picker
    timePickerContainer: {
        marginTop: 12,
        backgroundColor: DARK.card,
        borderRadius: 12,
        borderCurve: 'continuous',
        overflow: 'hidden',
    },
    timePicker: {
        height: 180,
    },

    // Toggle row (Repeat)
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 4,
    },
    toggleLabel: {
        fontSize: 17,
        fontWeight: '600',
        color: DARK.textPrimary,
    },
    recurrenceLabelContainer: {
        marginTop: 8,
    },
    recurrenceLabel: {
        fontSize: 15,
        color: DARK.textSecondary,
    },

    // Priority pills
    priorityRow: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityPill: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: DARK.card,
        borderWidth: 1.5,
        borderColor: 'transparent',
        borderCurve: 'continuous',
    },
    priorityPillSelected: {
        borderColor: DARK.selectedBorder,
        backgroundColor: DARK.elevated,
    },
    priorityPillText: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.5,
        color: DARK.textSecondary,
    },
    priorityPillTextSelected: {
        color: DARK.textPrimary,
    },

    // Cards (for Tags/Subtasks)
    card: {
        backgroundColor: DARK.card,
        borderRadius: 12,
        borderCurve: 'continuous',
        padding: 12,
    },

    // Delete button
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
        marginTop: 8,
    },
    deleteButtonText: {
        fontSize: 17,
        fontWeight: '500',
        color: DARK.destructive,
    },

    // Bottom spacer
    bottomSpacer: {
        height: 40,
    },
});
