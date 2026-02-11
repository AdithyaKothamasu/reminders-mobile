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
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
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
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const { isPremium } = useSubscriptionContext();
    const { setTagsForReminder } = useSetReminderTags();
    const scrollRef = useRef<ScrollView>(null);
    const [scrollKey, setScrollKey] = useState(0);

    // Force fresh ScrollView mount when sheet opens to reset any stale insets
    useEffect(() => {
        if (visible) {
            setScrollKey((k) => k + 1);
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
        <BottomSheet visible={visible} onClose={onClose} backgroundColor={colors.cardBackground}>
            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={onClose} style={styles.headerButton}>
                    <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </HapticTouchable>
                <HapticTouchable
                    onPress={handleSave}
                    disabled={!title.trim()}
                    style={styles.headerButton}
                >
                    <Text style={[
                        styles.saveText,
                        { color: colors.text },
                        !title.trim() && { color: colors.textTertiary },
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
                    style={[styles.titleInput, { color: colors.text }]}
                    placeholder="Title"
                    placeholderTextColor={colors.textTertiary}
                    value={title}
                    onChangeText={setTitle}
                    selectionColor={colors.tint}
                    multiline
                    scrollEnabled={false}
                />

                {/* Notes Input */}
                <TextInput
                    style={[styles.notesInput, { color: colors.textSecondary }]}
                    placeholder="Notes"
                    placeholderTextColor={colors.textTertiary}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={2}
                    selectionColor={colors.tint}
                />

                {/* WHEN Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>WHEN</Text>
                    <View style={styles.whenRow}>
                        {/* Date Pill */}
                        <Pressable
                            style={[
                                styles.whenPill,
                                { backgroundColor: colors.surfaceSecondary },
                                dueDate && { borderWidth: 1, borderColor: colors.border },
                            ]}
                            onPress={handleDatePillPress}
                        >
                            <Ionicons name="calendar-outline" size={18} color={dueDate ? colors.text : colors.textSecondary} />
                            <Text style={[styles.whenPillText, { color: dueDate ? colors.text : colors.textSecondary }]}>
                                {dueDate ? formatDisplayDate(dueDate) : 'Date'}
                            </Text>
                        </Pressable>

                        {/* Time Pill */}
                        <Pressable
                            style={[
                                styles.whenPill,
                                { backgroundColor: colors.surfaceSecondary },
                                dueTime && { borderWidth: 1, borderColor: colors.border },
                            ]}
                            onPress={handleTimePillPress}
                        >
                            <Ionicons name="time-outline" size={18} color={dueTime ? colors.text : colors.textSecondary} />
                            <Text style={[styles.whenPillText, { color: dueTime ? colors.text : colors.textSecondary }]}>
                                {dueTime ? formatDisplayTime(dueTime) : 'Time'}
                            </Text>
                        </Pressable>
                    </View>

                    {/* Inline Time Picker */}
                    {showTimePicker && (
                        <View style={[styles.timePickerContainer, { backgroundColor: colors.surfaceSecondary }]}>
                            <DateTimePicker
                                value={dueTime || new Date()}
                                mode="time"
                                display="spinner"
                                onChange={handleTimeChange}
                                textColor={colors.text}
                                style={styles.timePicker}
                            />
                        </View>
                    )}
                </View>

                {/* Repeat Section */}
                <View style={styles.section}>
                    <View style={styles.toggleRow}>
                        <Text style={[styles.toggleLabel, { color: colors.text }]}>Repeat</Text>
                        <Switch
                            value={recurrenceEnabled}
                            onValueChange={handleRecurrenceToggle}
                            trackColor={{ false: colors.border, true: colors.tint }}
                            thumbColor="#FFFFFF"
                        />
                    </View>
                    {recurrenceEnabled && recurrence ? (
                        <HapticTouchable
                            onPress={() => setShowRecurrenceSheet(true)}
                            style={[styles.recurrenceRow, { backgroundColor: colors.surfaceSecondary }]}
                        >
                            <Ionicons name="repeat" size={18} color={colors.tint} />
                            <Text style={[styles.recurrenceRowText, { color: colors.text }]} numberOfLines={2}>
                                {getRecurrenceLabel(recurrence)}
                            </Text>
                            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                        </HapticTouchable>
                    ) : null}
                </View>

                {/* PRIORITY Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PRIORITY</Text>
                    <View style={styles.priorityRow}>
                        {priorityOptions.map((option) => {
                            const isSelected = priority === option.value;
                            return (
                                <Pressable
                                    key={option.value}
                                    style={[
                                        styles.priorityPill,
                                        { backgroundColor: colors.surfaceSecondary },
                                        isSelected && {
                                            borderColor: colors.text,
                                            backgroundColor: colors.surfaceTertiary,
                                        },
                                    ]}
                                    onPress={() => {
                                        haptics.light();
                                        setPriority(option.value);
                                    }}
                                >
                                    <Text style={[
                                        styles.priorityPillText,
                                        { color: colors.textSecondary },
                                        isSelected && { color: colors.text },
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
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>TAGS</Text>
                    <View style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}>
                        <TagSelector
                            selectedTagIds={selectedTagIds}
                            onTagsChange={setSelectedTagIds}
                        />
                    </View>
                </View>

                {/* SUBTASKS Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SUBTASKS</Text>
                    <View style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}>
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
                    <Ionicons name="trash-outline" size={20} color={colors.destructive} />
                    <Text style={[styles.deleteButtonText, { color: colors.destructive }]}>Delete Reminder</Text>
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
    },
    saveText: {
        fontSize: 17,
        fontWeight: '700',
        textAlign: 'right',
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
        paddingVertical: 8,
        marginBottom: 4,
    },
    notesInput: {
        fontSize: 16,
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
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderCurve: 'continuous',
    },
    whenPillText: {
        fontSize: 15,
        fontWeight: '600',
    },

    // Time picker
    timePickerContainer: {
        marginTop: 12,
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
    },
    recurrenceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 10,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        borderCurve: 'continuous',
    },
    recurrenceRowText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
        lineHeight: 20,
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
        borderWidth: 1.5,
        borderColor: 'transparent',
        borderCurve: 'continuous',
    },
    priorityPillText: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.5,
    },

    // Cards (for Tags/Subtasks)
    card: {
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
    },

    // Bottom spacer
    bottomSpacer: {
        height: 40,
    },
});
