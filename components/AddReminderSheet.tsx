import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    LayoutAnimation,
    NativeSyntheticEvent,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TextInputFocusEventData,
    UIManager,
    View,
} from 'react-native';

import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { useTags } from '../hooks/useTags';
import { generateLocalSubtaskId, LocalSubtask } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { RecurrenceConfig } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import {
    parseNaturalLanguageReminder,
} from '../utils/natural-language-reminder';
import { getRecurrenceLabel, isPremiumRecurrence } from '../utils/recurrence-utils';
import { CalendarPickerModal } from './CalendarPickerModal';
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
    onSave: (data: {
        title: string;
        notes?: string;
        dueAt?: number;
        priority?: PriorityLevel;
        recurrence?: RecurrenceConfig;
        tagIds?: Id<'tags'>[];
        subtasks?: { title: string; isCompleted: boolean }[];
    }) => void;
}

const priorityOptions: { value: PriorityLevel; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
];

const PARSE_DEBOUNCE_MS = 350;
const SHEET_OPEN_FOCUS_DELAY_MS = 360;
const SHEET_OPEN_SETTLE_DELAY_MS = 520;
const BOTTOM_SPACER_BASE_HEIGHT = 40;

type EditableField =
    | 'title'
    | 'notes'
    | 'dueAt'
    | 'priority'
    | 'recurrence'
    | 'tagIds'
    | 'subtasks';

type FieldLocks = Record<EditableField, boolean>;

const INITIAL_FIELD_LOCKS: FieldLocks = {
    title: false,
    notes: false,
    dueAt: false,
    priority: false,
    recurrence: false,
    tagIds: false,
    subtasks: false,
};

function normalizeInputForField(value: string): string {
    return value.replace(/\s+/g, ' ').trimStart();
}

export function AddReminderSheet({ visible, onClose, onSave }: AddReminderSheetProps) {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const { isPremium } = useSubscriptionContext();
    const { tags } = useTags();
    const scrollRef = useRef<ScrollView>(null);
    const titleInputRef = useRef<TextInput>(null);
    const naturalLanguageInputRef = useRef<TextInput>(null);
    const focusedInputHandleRef = useRef<number | null>(null);
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const scrollToTop = useCallback(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []);

    const scrollFocusedInputIntoView = useCallback(
        (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
            focusedInputHandleRef.current = typeof event.target === 'number'
                ? event.target
                : null;

            const scrollResponder = scrollRef.current?.getScrollResponder?.() as
                | {
                    scrollResponderScrollNativeHandleToKeyboard?: (
                        nodeHandle: number,
                        additionalOffset: number,
                        preventNegativeScrollOffset: boolean
                    ) => void;
                }
                | undefined;

            if (typeof event.target === 'number') {
                scrollResponder?.scrollResponderScrollNativeHandleToKeyboard?.(
                    event.target,
                    116,
                    true
                );
            }
        },
        []
    );

    const handleSubtaskInputFocus = useCallback(
        (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
            scrollFocusedInputIntoView(event);
            setTimeout(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
            }, 120);
        },
        [scrollFocusedInputIntoView]
    );

    useEffect(() => {
        if (!visible) return;

        scrollToTop();

        const focusTitleTimeout = setTimeout(() => {
            scrollToTop();
            titleInputRef.current?.focus();
        }, SHEET_OPEN_FOCUS_DELAY_MS);

        const settleScrollTimeout = setTimeout(() => {
            scrollToTop();
        }, SHEET_OPEN_SETTLE_DELAY_MS);

        return () => {
            clearTimeout(focusTitleTimeout);
            clearTimeout(settleScrollTimeout);
        };
    }, [visible, scrollToTop]);

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showListener = Keyboard.addListener(showEvent, (event) => {
            setKeyboardHeight(event.endCoordinates.height);

            const focusedHandle = focusedInputHandleRef.current;
            if (typeof focusedHandle !== 'number') return;

            setTimeout(() => {
                const scrollResponder = scrollRef.current?.getScrollResponder?.() as
                    | {
                        scrollResponderScrollNativeHandleToKeyboard?: (
                            nodeHandle: number,
                            additionalOffset: number,
                            preventNegativeScrollOffset: boolean
                        ) => void;
                    }
                    | undefined;

                scrollResponder?.scrollResponderScrollNativeHandleToKeyboard?.(
                    focusedHandle,
                    120,
                    true
                );
            }, 40);
        });

        const hideListener = Keyboard.addListener(hideEvent, () => {
            setKeyboardHeight(0);
        });

        return () => {
            showListener.remove();
            hideListener.remove();
        };
    }, []);

    useEffect(() => {
        if (visible) return;

        setKeyboardHeight(0);
        focusedInputHandleRef.current = null;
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

    // Tags & Subtasks
    const [selectedTagIds, setSelectedTagIds] = useState<Id<'tags'>[]>([]);
    const [subtasks, setSubtasks] = useState<LocalSubtask[]>([]);

    // Natural language state
    const [showNaturalLanguageComposer, setShowNaturalLanguageComposer] = useState(false);
    const [naturalLanguageInput, setNaturalLanguageInput] = useState('');
    const [fieldLocks, setFieldLocks] = useState<FieldLocks>(INITIAL_FIELD_LOCKS);

    const lockField = useCallback((field: EditableField) => {
        setFieldLocks((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
    }, []);

    const applyParsedFields = useCallback(
        (parsed: ReturnType<typeof parseNaturalLanguageReminder>): number => {
            let appliedFieldCount = 0;

            if (!fieldLocks.title && parsed.title) {
                setTitle(parsed.title);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.notes && parsed.notes) {
                setNotes(parsed.notes);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.dueAt && parsed.dueAt) {
                const parsedDate = new Date(parsed.dueAt);
                setDueDate(new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()));
                setDueTime(parsed.hasExplicitTime ? parsedDate : null);
                setShowTimePicker(false);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.priority && parsed.priority) {
                setPriority(parsed.priority);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.recurrence && parsed.recurrence && (isPremium || !isPremiumRecurrence(parsed.recurrence))) {
                setRecurrence(parsed.recurrence);
                setRecurrenceEnabled(true);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.tagIds && parsed.tagIds && parsed.tagIds.length > 0) {
                setSelectedTagIds(parsed.tagIds);
                appliedFieldCount += 1;
            }

            if (!fieldLocks.subtasks && parsed.subtasks && parsed.subtasks.length > 0) {
                setSubtasks(parsed.subtasks.map((subtask) => ({
                    id: generateLocalSubtaskId(),
                    title: subtask.title,
                    isCompleted: subtask.isCompleted,
                })));
                appliedFieldCount += 1;
            }

            return appliedFieldCount;
        },
        [fieldLocks, isPremium]
    );

    const activeNaturalLanguageInput = naturalLanguageInput.trim();

    useEffect(() => {
        if (!activeNaturalLanguageInput) {
            return;
        }

        const timeout = setTimeout(() => {
            const parsed = parseNaturalLanguageReminder(activeNaturalLanguageInput, {
                tags,
            });

            applyParsedFields(parsed);
        }, PARSE_DEBOUNCE_MS);

        return () => clearTimeout(timeout);
    }, [activeNaturalLanguageInput, applyParsedFields, tags]);

    const handleNaturalLanguageChange = (value: string) => {
        setNaturalLanguageInput(normalizeInputForField(value));
    };

    const handleOpenNaturalLanguageComposer = () => {
        haptics.selection();
        setShowNaturalLanguageComposer(true);
        setTimeout(() => {
            naturalLanguageInputRef.current?.focus();
        }, 100);
    };

    const handleCloseNaturalLanguageComposer = () => {
        haptics.selection();
        setShowNaturalLanguageComposer(false);
        Keyboard.dismiss();
    };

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
        lockField('dueAt');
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
            lockField('dueAt');
            setDueTime(selectedDate);
        }
    };

    const handleRecurrenceToggle = (value: boolean) => {
        haptics.selection();
        lockField('recurrence');
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setRecurrenceEnabled(value);

        if (value) {
            setShowRecurrenceSheet(true);
        } else {
            setRecurrence(null);
        }
    };

    const handleRecurrenceSave = (config: RecurrenceConfig) => {
        lockField('recurrence');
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

        onSave({
            title: title.trim(),
            notes: notes.trim() || undefined,
            dueAt: combinedDueAt,
            priority,
            recurrence: recurrenceEnabled ? recurrence ?? undefined : undefined,
            tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
            subtasks: subtasks.length > 0
                ? subtasks.map((s) => ({ title: s.title, isCompleted: s.isCompleted }))
                : undefined,
        });

        resetForm();
        onClose();
    };

    const resetForm = () => {
        setTitle('');
        setNotes('');
        setPriority('low');
        setDueDate(null);
        setDueTime(null);
        setShowCalendar(false);
        setShowTimePicker(false);
        setRecurrenceEnabled(false);
        setRecurrence(null);
        setShowRecurrenceSheet(false);
        setSelectedTagIds([]);
        setSubtasks([]);
        setShowNaturalLanguageComposer(false);
        setNaturalLanguageInput('');
        setFieldLocks(INITIAL_FIELD_LOCKS);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleTagsChange = (tagIds: Id<'tags'>[]) => {
        lockField('tagIds');
        setSelectedTagIds(tagIds);
    };

    const handleSubtasksChange = (updatedSubtasks: LocalSubtask[]) => {
        lockField('subtasks');
        setSubtasks(updatedSubtasks);
    };

    const todayString = formatDateForCalendar(new Date());

    return (
        <BottomSheet visible={visible} onClose={handleClose} backgroundColor={colors.cardBackground}>
            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={handleClose} style={styles.headerButton}>
                    <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </HapticTouchable>
                <HapticTouchable
                    onPress={handleSave}
                    disabled={!title.trim()}
                    style={styles.headerButton}
                >
                    <Text style={[
                        styles.addText,
                        { color: colors.text },
                        !title.trim() && { color: colors.textTertiary },
                    ]}>
                        Add
                    </Text>
                </HapticTouchable>
            </View>

            <ScrollView
                ref={scrollRef}
                style={styles.scrollView}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentInsetAdjustmentBehavior="never"
                scrollEventThrottle={16}
            >
                {/* Title Input */}
                <TextInput
                    ref={titleInputRef}
                    style={[styles.titleInput, { color: colors.text }]}
                    placeholder="Title"
                    placeholderTextColor={colors.textTertiary}
                    value={title}
                    onChangeText={(value) => {
                        lockField('title');
                        setTitle(value);
                    }}
                    onFocus={scrollFocusedInputIntoView}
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
                    onChangeText={(value) => {
                        lockField('notes');
                        setNotes(value);
                    }}
                    onFocus={scrollFocusedInputIntoView}
                    multiline
                    numberOfLines={2}
                    selectionColor={colors.tint}
                />

                {/* Natural language shortcut (below title/notes) */}
                {showNaturalLanguageComposer ? (
                    <View
                        style={[
                            styles.naturalLanguageComposerInline,
                            { backgroundColor: colors.surfaceSecondary, borderColor: colors.borderLight },
                        ]}
                    >
                        <View style={styles.naturalLanguageInlineHeader}>
                            <View style={styles.naturalLanguageInlineLabelWrap}>
                                <Ionicons name="sparkles-outline" size={14} color={colors.tint} />
                                <Text style={[styles.naturalLanguageInlineLabel, { color: colors.text }]}>
                                    Smart Input
                                </Text>
                            </View>
                            <Pressable
                                onPress={handleCloseNaturalLanguageComposer}
                                style={styles.naturalLanguageInlineClose}
                            >
                                <Ionicons name="close" size={16} color={colors.textSecondary} />
                            </Pressable>
                        </View>

                        <TextInput
                            ref={naturalLanguageInputRef}
                            style={[
                                styles.naturalLanguageInput,
                                {
                                    color: colors.text,
                                    borderColor: colors.border,
                                    backgroundColor: colors.cardBackground,
                                },
                            ]}
                            placeholder="Pay rent tomorrow at 9 AM high priority #finance"
                            placeholderTextColor={colors.textTertiary}
                            value={naturalLanguageInput}
                            onChangeText={handleNaturalLanguageChange}
                            onFocus={scrollFocusedInputIntoView}
                            multiline
                            numberOfLines={2}
                            textAlignVertical="top"
                            selectionColor={colors.tint}
                            autoCapitalize="sentences"
                            autoCorrect={false}
                        />
                    </View>
                ) : (
                    <Pressable
                        onPress={handleOpenNaturalLanguageComposer}
                        style={[
                            styles.naturalLanguageTrigger,
                            { backgroundColor: colors.surfaceSecondary, borderColor: colors.borderLight },
                        ]}
                    >
                        <Ionicons name="sparkles-outline" size={15} color={colors.tint} />
                        <Text style={[styles.naturalLanguageTriggerText, { color: colors.textSecondary }]}>
                            Write naturally and we will fill the details for you.
                        </Text>
                    </Pressable>
                )}

                {/* WHEN Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>When</Text>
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
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Priority</Text>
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
                                        lockField('priority');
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
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Tags</Text>
                    <View style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}>
                        <TagSelector
                            selectedTagIds={selectedTagIds}
                            onTagsChange={handleTagsChange}
                        />
                    </View>
                </View>

                {/* SUBTASKS Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Subtasks</Text>
                    <View style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}>
                        <SubtaskList
                            mode="local"
                            subtasks={subtasks}
                            onSubtasksChange={handleSubtasksChange}
                            onInputFocus={handleSubtaskInputFocus}
                        />
                    </View>
                </View>

                {/* Bottom spacing */}
                <View
                    style={[
                        styles.bottomSpacer,
                        { height: BOTTOM_SPACER_BASE_HEIGHT + keyboardHeight },
                    ]}
                />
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
    addText: {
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
        fontWeight: '600',
        letterSpacing: 0.3,
        marginBottom: 12,
    },
    naturalLanguageTrigger: {
        borderRadius: 12,
        borderCurve: 'continuous',
        borderWidth: 1,
        paddingVertical: 11,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 18,
    },
    naturalLanguageTriggerText: {
        fontSize: 13,
        fontWeight: '500',
        lineHeight: 18,
        flex: 1,
    },
    naturalLanguageComposerInline: {
        borderRadius: 14,
        borderCurve: 'continuous',
        borderWidth: 1,
        padding: 12,
        marginBottom: 18,
        gap: 10,
    },
    naturalLanguageInlineHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    naturalLanguageInlineLabelWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
    },
    naturalLanguageInlineLabel: {
        fontSize: 13,
        fontWeight: '700',
    },
    naturalLanguageInlineClose: {
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    naturalLanguageInput: {
        fontSize: 15,
        minHeight: 74,
        borderRadius: 12,
        borderCurve: 'continuous',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderWidth: StyleSheet.hairlineWidth,
        textAlignVertical: 'top',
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

    // Bottom spacer
    bottomSpacer: {
        minHeight: BOTTOM_SPACER_BASE_HEIGHT,
    },
});
