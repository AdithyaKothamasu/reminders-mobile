import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, PriorityColors } from '../constants/Colors';
import { formatDate, isOverdue } from '../utils/date';
import { haptics } from '../utils/haptics';
import { Checkbox } from './ui/Checkbox';
import { SwipeableRow, SwipeAction } from './ui/SwipeableRow';

export interface Reminder {
    _id: string;
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: number;
    isCompleted: boolean;
    listColor?: string;
}

interface ReminderItemProps {
    reminder: Reminder;
    onToggleComplete: (id: string, currentStatus: boolean) => void;
    onPress: (id: string) => void;
    onDelete: (id: string) => void;
    onTogglePriority: (id: string, currentPriority: number) => void;
}

export function ReminderItem({
    reminder,
    onToggleComplete,
    onPress,
    onDelete,
    onTogglePriority,
}: ReminderItemProps) {
    const handlePress = () => {
        haptics.light();
        onPress(reminder._id);
    };

    const handleToggleComplete = () => {
        onToggleComplete(reminder._id, reminder.isCompleted);
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete(reminder._id);
    };

    const handleTogglePriority = () => {
        haptics.light();
        const newPriority = reminder.priority && reminder.priority > 0 ? 0 : 3;
        onTogglePriority(reminder._id, newPriority);
    };

    const leftActions: SwipeAction[] = [
        {
            label: 'Flag',
            color: PriorityColors[3],
            icon: (
                <Ionicons
                    name={reminder.priority && reminder.priority > 0 ? 'flag' : 'flag-outline'}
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
            color: Colors.light.destructive,
            icon: <Ionicons name="trash-outline" size={24} color="#FFFFFF" />,
            onPress: handleDelete,
        },
    ];

    const isOverdueReminder = isOverdue(reminder.dueAt);

    return (
        <SwipeableRow leftActions={leftActions} rightActions={rightActions}>
            <TouchableOpacity
                style={styles.container}
                onPress={handlePress}
                activeOpacity={0.7}
            >
                <View style={styles.checkboxContainer}>
                    <Checkbox
                        checked={reminder.isCompleted}
                        onToggle={handleToggleComplete}
                        color={reminder.listColor || Colors.light.tint}
                    />
                </View>

                <View style={styles.content}>
                    <Text
                        style={[
                            styles.title,
                            reminder.isCompleted && styles.titleCompleted,
                        ]}
                        numberOfLines={1}
                    >
                        {reminder.title}
                    </Text>

                    {reminder.notes && (
                        <Text style={styles.notes} numberOfLines={1}>
                            {reminder.notes}
                        </Text>
                    )}

                    {reminder.dueAt && (
                        <Text
                            style={[
                                styles.dueDate,
                                isOverdueReminder && styles.dueDateOverdue,
                            ]}
                        >
                            {formatDate(reminder.dueAt)}
                        </Text>
                    )}
                </View>

                {reminder.priority && reminder.priority > 0 && (
                    <View style={styles.priorityContainer}>
                        <Ionicons
                            name="flag"
                            size={20}
                            color={PriorityColors[reminder.priority as keyof typeof PriorityColors]}
                        />
                    </View>
                )}

                <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={Colors.light.textSecondary}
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
        backgroundColor: Colors.light.cardBackground,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
    },
    checkboxContainer: {
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        color: Colors.light.text,
        marginBottom: 2,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
        color: Colors.light.textSecondary,
    },
    notes: {
        fontSize: 14,
        color: Colors.light.textSecondary,
        marginBottom: 2,
    },
    dueDate: {
        fontSize: 13,
        color: Colors.light.textSecondary,
    },
    dueDateOverdue: {
        color: Colors.light.destructive,
    },
    priorityContainer: {
        marginRight: 8,
    },
});
