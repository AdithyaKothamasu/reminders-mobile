import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, PriorityColors } from '../constants/Colors';
import { RecurrenceConfig } from '../types/recurrence';
import { formatDate, isOverdue } from '../utils/date';
import { haptics } from '../utils/haptics';
import { TagChip } from './TagChip';
import { Checkbox } from './ui/Checkbox';
import { SwipeableRow, SwipeAction } from './ui/SwipeableRow';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Simplified Tag type for display purposes
 * Uses string _id to avoid type conflicts with full backend Tag type
 */
export interface Tag {
    _id: string;
    name: string;
    color?: string;
}

export interface Reminder {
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
    listColor?: string;
    tags?: Tag[];
}

interface ReminderItemProps {
    reminder: Reminder;
    onToggleComplete: (reminder: Reminder) => void;
    onPress: (reminder: Reminder) => void;
    onDelete: (id: string) => void;
    onTogglePriority: (id: string, newPriority: PriorityLevel) => void;
}

export function ReminderItem({
    reminder,
    onToggleComplete,
    onPress,
    onDelete,
    onTogglePriority,
}: ReminderItemProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const handlePress = () => {
        haptics.light();
        onPress(reminder);
    };

    const handleToggleComplete = () => {
        haptics.light();
        onToggleComplete(reminder);
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete(reminder._id);
    };

    const handleTogglePriority = () => {
        haptics.light();
        const newPriority: PriorityLevel = reminder.priority === 'high' || reminder.priority === 'urgent' ? 'low' : 'high';
        onTogglePriority(reminder._id, newPriority);
    };

    const hasPriority = reminder.priority && reminder.priority !== 'low';

    const leftActions: SwipeAction[] = [
        {
            label: 'Flag',
            color: PriorityColors[3],
            icon: (
                <Ionicons
                    name={hasPriority ? 'flag' : 'flag-outline'}
                    size={24}
                    color="#FFFFFF"
                />
            ),
            onPress: handleTogglePriority,
        },
    ];

    const rightActions: SwipeAction[] = [
        {
            label: 'Delete',
            color: colors.destructive,
            icon: <Ionicons name="trash-outline" size={24} color="#FFFFFF" />,
            onPress: handleDelete,
        },
    ];

    const isOverdueReminder = isOverdue(reminder.dueAt);

    return (
        <SwipeableRow leftActions={leftActions} rightActions={rightActions}>
            <TouchableOpacity
                style={[styles.container, { backgroundColor: colors.cardBackground }]}
                onPress={handlePress}
                activeOpacity={0.7}
            >
                <View style={styles.checkboxContainer}>
                    <Checkbox
                        checked={reminder.isCompleted}
                        onToggle={handleToggleComplete}
                        color={reminder.listColor || colors.tint}
                    />
                </View>

                <View style={styles.content}>
                    <Text
                        style={[
                            styles.title,
                            { color: colors.text },
                            reminder.isCompleted && [styles.titleCompleted, { color: colors.textSecondary }],
                        ]}
                        numberOfLines={1}
                    >
                        {reminder.title}
                    </Text>

                    {reminder.notes && (
                        <Text style={[styles.notes, { color: colors.textSecondary }]} numberOfLines={1}>
                            {reminder.notes}
                        </Text>
                    )}

                    {reminder.dueAt && (
                        <Text
                            style={[
                                styles.dueDate,
                                { color: colors.textSecondary },
                                isOverdueReminder && { color: colors.destructive },
                            ]}
                        >
                            {formatDate(reminder.dueAt)}
                        </Text>
                    )}

                    {/* Tags Display */}
                    {reminder.tags && reminder.tags.length > 0 && (
                        <View style={styles.tagsContainer}>
                            {reminder.tags.slice(0, 3).map((tag: Tag) => (
                                <TagChip
                                    key={tag._id}
                                    name={tag.name}
                                    color={tag.color}
                                    size="small"
                                />
                            ))}
                            {reminder.tags.length > 3 && (
                                <Text style={[styles.moreTagsText, { color: colors.textSecondary }]}>
                                    +{reminder.tags.length - 3}
                                </Text>
                            )}
                        </View>
                    )}
                </View>

                {hasPriority && (
                    <View style={styles.priorityContainer}>
                        <Ionicons
                            name="flag"
                            size={20}
                            color={colors.tint}
                        />
                    </View>
                )}

                <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.textSecondary}
                />
            </TouchableOpacity>
        </SwipeableRow>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
    },
    checkboxContainer: {
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        marginBottom: 2,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
    },
    notes: {
        fontSize: 14,
        marginBottom: 2,
    },
    dueDate: {
        fontSize: 13,
    },
    priorityContainer: {
        marginRight: 8,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 4,
    },
    moreTagsText: {
        fontSize: 12,
        fontWeight: '500',
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
});
