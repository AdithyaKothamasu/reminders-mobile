import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    GestureResponderEvent,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { Colors, PriorityColors, PriorityLevel } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { type Subtask, useSubtasks } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { formatDate, isOverdue } from '../utils/date';
import { haptics } from '../utils/haptics';
import { Reminder, Tag } from './ReminderItem';
import { TagChip } from './TagChip';
import { Checkbox } from './ui/Checkbox';
import { SwipeableRow, SwipeAction } from './ui/SwipeableRow';

// --- Animated Priority Icon (matches ReminderDetailSheet: ! for medium, !! for high, warning for urgent) ---
function PriorityIndicator({ priority }: { priority: string }) {
    const scale = useSharedValue(1);

    useEffect(() => {
        if (priority === 'urgent') {
            scale.value = withRepeat(
                withSequence(
                    withTiming(1.15, { duration: 800, easing: Easing.inOut(Easing.ease) }),
                    withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
                ),
                -1,
                false
            );
        } else {
            scale.value = 1;
        }
    }, [priority, scale]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const color = PriorityColors[priority as PriorityLevel] ?? PriorityColors.low;

    if (priority === 'urgent') {
        return (
            <Animated.View style={[styles.priorityIcon, animatedStyle]}>
                <Ionicons name="warning" size={16} color={color} />
            </Animated.View>
        );
    }

    // medium: "!", high: "!!"
    const exclamationText = priority === 'medium' ? '!' : '!!';
    return (
        <Animated.View style={[styles.priorityIcon, animatedStyle]}>
            <Text style={[styles.priorityExclamation, { color }]}>{exclamationText}</Text>
        </Animated.View>
    );
}

// --- Type Badge ---
function TypeBadge({ label, icon }: { label: string; icon: keyof typeof Ionicons.glyphMap }) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    return (
        <View style={[styles.typeBadge, {
            backgroundColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
        }]}>
            <Ionicons name={icon} size={10} color={colors.textTertiary} />
            <Text style={[styles.typeBadgeText, { color: colors.textTertiary }]}>{label}</Text>
        </View>
    );
}

// --- Subtask Indicator (expandable) ---
function SubtaskIndicator({ reminderId }: { reminderId: string }) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { subtasks, isLoading, toggleComplete } = useSubtasks(reminderId as Id<'reminders'>);
    const [expanded, setExpanded] = useState(false);

    const chevronRotation = useSharedValue(0);

    useEffect(() => {
        chevronRotation.value = withTiming(expanded ? 90 : 0, { duration: 200 });
    }, [expanded, chevronRotation]);

    const chevronStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${chevronRotation.value}deg` }],
    }));

    if (isLoading || subtasks.length === 0) return null;

    const completedCount = subtasks.filter((s: Subtask) => s.isCompleted).length;
    const totalCount = subtasks.length;
    const allDone = completedCount === totalCount;

    const handleToggleExpand = (event: GestureResponderEvent) => {
        event.stopPropagation();
        haptics.light();
        setExpanded((prev) => !prev);
    };

    const handleToggleSubtask = (id: string, event: GestureResponderEvent) => {
        event.stopPropagation();
        haptics.light();
        toggleComplete(id as Id<'subtasks'>);
    };

    return (
        <View style={styles.subtaskSection}>
            {/* Summary row */}
            <Pressable
                style={[
                    styles.subtaskSummaryRow,
                    {
                        backgroundColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                        borderColor: colorScheme === 'dark' ? colors.border : 'rgba(0,0,0,0.08)',
                    },
                ]}
                onPress={handleToggleExpand}
                onPressIn={(event) => event.stopPropagation()}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${completedCount} of ${totalCount} subtasks completed. Tap to ${expanded ? 'collapse' : 'expand'}.`}
                accessibilityHint={`Expands or collapses ${totalCount} subtasks`}
            >
                <Ionicons
                    name="list-outline"
                    size={16}
                    color={allDone ? colors.success : colors.textTertiary}
                />
                <Text style={[
                    styles.subtaskSummaryText,
                    { color: allDone ? colors.success : colors.textTertiary },
                ]}>
                    {completedCount}/{totalCount} subtasks
                </Text>

                {/* Progress bar */}
                <View style={[styles.subtaskProgressBarBg, {
                    backgroundColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                }]}>
                    <View style={[styles.subtaskProgressBarFill, {
                        width: `${(completedCount / totalCount) * 100}%`,
                        backgroundColor: allDone ? colors.success : colors.tint,
                    }]} />
                </View>

                <Animated.View style={chevronStyle}>
                    <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                </Animated.View>
            </Pressable>

            {/* Expanded subtask list */}
            {expanded ? (
                <Animated.View
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(150)}
                    style={styles.subtaskExpandedList}
                >
                    {subtasks.map((subtask: Subtask) => (
                        <Pressable
                            key={subtask._id}
                            style={styles.subtaskInlineItem}
                            onPress={(event) => handleToggleSubtask(subtask._id, event)}
                            onPressIn={(event) => event.stopPropagation()}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: subtask.isCompleted }}
                            accessibilityLabel={`Subtask: ${subtask.title}`}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                <Ionicons
                                    name={subtask.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                                    size={22}
                                    color={subtask.isCompleted ? colors.success : colors.textTertiary}
                                />
                                <Text
                                    style={[
                                        styles.subtaskInlineText,
                                        { color: subtask.isCompleted ? colors.textTertiary : colors.text },
                                        subtask.isCompleted ? styles.subtaskInlineTextDone : undefined,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {subtask.title}
                                </Text>
                            </View>
                            {subtasks.indexOf(subtask) < subtasks.length - 1 && (
                                <View
                                    style={{
                                        position: 'absolute',
                                        bottom: -3,
                                        left: 20,
                                        right: 0,
                                        height: 1,
                                        backgroundColor: colorScheme === 'dark' ? colors.border : '#BBB',
                                    }}
                                />
                            )}
                        </Pressable>
                    ))}
                </Animated.View>
            ) : null}
        </View>
    );
}

// --- Main ReminderCard ---

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ReminderCardProps {
    reminder: Reminder;
    onToggleComplete: (reminder: Reminder) => void;
    onPress: (reminder: Reminder) => void;
    onDelete: (id: string) => void;
    index?: number;
}

export function ReminderCard({
    reminder,
    onToggleComplete,
    onPress,
    onDelete,
    index = 0,
}: ReminderCardProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    // Press animation
    const scale = useSharedValue(1);

    // --- Pending completion with 2s delay ---
    const [pendingComplete, setPendingComplete] = useState(false);
    const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Visual "checked" state: true if already completed OR pending
    const visuallyChecked = reminder.isCompleted || pendingComplete;

    // Completion fade
    const cardOpacity = useSharedValue(visuallyChecked ? 0.5 : 1);

    useEffect(() => {
        cardOpacity.value = withTiming(visuallyChecked ? 0.5 : 1, { duration: 250 });
    }, [visuallyChecked, cardOpacity]);

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            if (pendingTimer.current) clearTimeout(pendingTimer.current);
        };
    }, []);

    const handlePress = () => {
        haptics.light();
        onPress(reminder);
    };

    const handleToggleComplete = useCallback(() => {
        if (reminder.isCompleted) {
            // Already completed — uncomplete immediately
            onToggleComplete(reminder);
            return;
        }

        if (pendingComplete) {
            // User tapped again during the 2s window — cancel
            if (pendingTimer.current) clearTimeout(pendingTimer.current);
            pendingTimer.current = null;
            setPendingComplete(false);
            return;
        }

        // Start pending completion: fill the circle now, fire after 2s
        setPendingComplete(true);
        pendingTimer.current = setTimeout(() => {
            onToggleComplete(reminder);
            // Keep pendingComplete=true so the card stays visually completed
            // until the parent removes it after the mutation
            pendingTimer.current = null;
        }, 2000);
    }, [reminder, pendingComplete, onToggleComplete]);

    const handleDelete = () => {
        haptics.medium();
        onDelete(reminder._id);
    };

    const handlePressIn = () => {
        scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    const animatedCardStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: cardOpacity.value,
    }));

    // Derived values
    const hasPriority = !!reminder.priority && reminder.priority !== 'low';
    const isOverdueReminder = isOverdue(reminder.dueAt);
    const hasTags = !!reminder.tags && reminder.tags.length > 0;
    const hasNotes = !!reminder.notes;
    const hasDueDate = !!reminder.dueAt;

    // Type badge
    const getTypeBadge = (): { label: string; icon: keyof typeof Ionicons.glyphMap } | null => {
        if (reminder.recurrence) return { label: 'Recurring', icon: 'repeat' };
        if (reminder.dueAt) {
            const d = new Date(reminder.dueAt);
            const now = new Date();
            if (d.toDateString() === now.toDateString()) return { label: 'Today', icon: 'sunny' };
            return { label: 'Scheduled', icon: 'calendar-outline' };
        }
        return null;
    };

    const typeBadge = getTypeBadge();

    // Swipe actions - delete only, simple
    const rightActions: SwipeAction[] = [
        {
            label: 'Delete',
            color: colors.destructive,
            icon: <Ionicons name="trash-outline" size={20} color="#FFFFFF" />,
            onPress: handleDelete,
        },
    ];

    return (
        <Animated.View
            entering={FadeIn.delay(index * 50).duration(300).springify().damping(18)}
            exiting={FadeOut.duration(200)}
        >
            <SwipeableRow rightActions={rightActions}>
                <AnimatedPressable
                    style={[
                        styles.card,
                        {
                            backgroundColor: isDark ? colors.cardBackground : '#FFFFFF',
                        },
                        animatedCardStyle,
                    ]}
                    onPress={handlePress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    accessibilityRole="button"
                    accessibilityLabel={`Reminder: ${reminder.title}`}
                    accessibilityHint="Opens reminder details"
                >
                    {/* Priority left border accent */}
                    {hasPriority && reminder.priority && (
                        <View
                            style={[
                                styles.priorityBar,
                                { backgroundColor: PriorityColors[reminder.priority as PriorityLevel] },
                            ]}
                        />
                    )}

                    {/* Row 1: Checkbox + Title + Priority */}
                    <View style={styles.topRow}>
                        <View style={styles.checkboxArea}>
                            <Checkbox
                                checked={visuallyChecked}
                                onToggle={handleToggleComplete}
                                color={reminder.listColor || colors.tint}
                                size={20}
                                accessibilityLabel={`Mark ${reminder.title} as ${visuallyChecked ? 'incomplete' : 'complete'}`}
                            />
                        </View>

                        <View style={styles.titleArea}>
                            <Text
                                style={[
                                    styles.title,
                                    { color: colors.text },
                                    visuallyChecked ? [styles.titleCompleted, { color: colors.textTertiary }] : undefined,
                                ]}
                            >
                                {reminder.title}
                            </Text>
                        </View>

                        {hasPriority && reminder.priority ? (
                            <PriorityIndicator priority={reminder.priority} />
                        ) : null}
                    </View>

                    {/* Row 2: Notes */}
                    {hasNotes && !visuallyChecked ? (
                        <View style={styles.notesRow}>
                            <Text
                                style={[styles.notes, { color: colors.textSecondary }]}
                                numberOfLines={1}
                            >
                                {reminder.notes}
                            </Text>
                        </View>
                    ) : null}

                    {/* Row 3: Date/Time + Type Badge */}
                    {(hasDueDate || typeBadge) && !visuallyChecked ? (
                        <View style={styles.metaRow}>
                            {hasDueDate ? (
                                <View style={styles.dateChip}>
                                    <Ionicons
                                        name={isOverdueReminder ? 'alert-circle' : 'time-outline'}
                                        size={11}
                                        color={isOverdueReminder ? colors.destructive : colors.textTertiary}
                                    />
                                    <Text style={[
                                        styles.dateText,
                                        { color: isOverdueReminder ? colors.destructive : colors.textTertiary },
                                    ]}>
                                        {formatDate(reminder.dueAt!)}
                                    </Text>
                                </View>
                            ) : null}

                            {hasDueDate && typeBadge ? (
                                <Text style={[styles.metaSeparator, { color: colors.textTertiary }]}>·</Text>
                            ) : null}

                            {typeBadge ? (
                                <TypeBadge label={typeBadge.label} icon={typeBadge.icon} />
                            ) : null}
                        </View>
                    ) : null}

                    {/* Row 4: Tags */}
                    {hasTags && !visuallyChecked ? (
                        <View style={styles.tagsRow}>
                            {reminder.tags!.slice(0, 3).map((tag: Tag) => (
                                <TagChip
                                    key={tag._id}
                                    name={tag.name}
                                    color={tag.color}
                                    icon={tag.icon}
                                    size="small"
                                />
                            ))}
                            {reminder.tags!.length > 3 ? (
                                <View style={[styles.moreTagsBadge, {
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                                }]}>
                                    <Text style={[styles.moreTagsText, { color: colors.textTertiary }]}>
                                        +{reminder.tags!.length - 3}
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    ) : null}

                    {/* Row 5: Subtask Indicator */}
                    {!visuallyChecked ? (
                        <SubtaskIndicator reminderId={reminder._id} />
                    ) : null}
                </AnimatedPressable>
            </SwipeableRow>
        </Animated.View>
    );
}

// --- Styles ---
const styles = StyleSheet.create({
    // Card
    card: {
        borderRadius: 14,
        borderCurve: 'continuous',
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 10,
        gap: 6,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
            },
            android: {
                elevation: 1,
            },
        }),
    },

    // Priority left border accent
    priorityBar: {
        position: 'absolute',
        left: 0,
        top: 8,
        bottom: 8,
        width: 3,
        borderRadius: 2,
    },

    // Top row: checkbox + title + priority
    topRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    checkboxArea: {
        paddingTop: 1,
    },
    titleArea: {
        flex: 1,
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        lineHeight: 20,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
    },

    // Priority (matches ReminderDetailSheet: ! / !! text for medium/high)
    priorityIcon: {
        paddingTop: 2,
        marginLeft: 4,
    },
    priorityExclamation: {
        fontSize: 16,
        fontWeight: '900',
    },

    // Notes
    notesRow: {
        paddingLeft: 30, // align with title (checkbox width + gap)
    },
    notes: {
        fontSize: 13,
        fontWeight: '400',
        lineHeight: 18,
    },

    // Meta row: date + type
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 30,
        gap: 6,
        flexWrap: 'wrap',
    },
    dateChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    dateText: {
        fontSize: 12,
        fontWeight: '500',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    metaSeparator: {
        fontSize: 12,
        fontWeight: '600',
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        borderCurve: 'continuous',
    },
    typeBadgeText: {
        fontSize: 10,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },

    // Tags
    tagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        paddingLeft: 30,
    },
    moreTagsBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        borderCurve: 'continuous',
    },
    moreTagsText: {
        fontSize: 11,
        fontWeight: '600',
    },

    // Subtask section
    subtaskSection: {
        paddingLeft: 30,
        paddingTop: 2,
    },
    subtaskSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 42,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
    },
    subtaskSummaryText: {
        fontSize: 13,
        fontWeight: '600',
    },
    subtaskProgressBarBg: {
        flex: 1,
        height: 4,
        borderRadius: 2,
        marginHorizontal: 6,
        overflow: 'hidden',
    },
    subtaskProgressBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    subtaskExpandedList: {
        paddingTop: 8,
        gap: 2,
    },
    subtaskInlineItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 38,
        paddingVertical: 6,
        paddingRight: 6,
    },
    subtaskInlineText: {
        fontSize: 15,
        fontWeight: '400',
        flex: 1,
    },
    subtaskInlineTextDone: {
        textDecorationLine: 'line-through',
    },
});
