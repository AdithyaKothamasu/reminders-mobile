import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { Id } from '../lib/api';
import { haptics } from '../utils/haptics';
import { SubtaskList } from './SubtaskList';
import { BottomSheet } from './ui/BottomSheet';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export interface ReminderData {
    _id: string;
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: PriorityLevel;
    isCompleted: boolean;
    isRecurring?: boolean;
    clientId?: string;
    listId?: string;
}

interface ReminderDetailSheetProps {
    visible: boolean;
    reminder: ReminderData | null;
    onClose: () => void;
    onToggleComplete: () => void;
    onDelete: () => void;
    onEdit: () => void;
}

const priorityLabels: Record<PriorityLevel, { label: string; color: string }> = {
    low: { label: 'Low', color: '#8E8E93' },
    medium: { label: 'Medium', color: '#007AFF' },
    high: { label: 'High', color: '#FF9500' },
    urgent: { label: 'Urgent', color: '#FF3B30' },
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.7;

export function ReminderDetailSheet({
    visible,
    reminder,
    onClose,
    onToggleComplete,
    onDelete,
    onEdit,
}: ReminderDetailSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    if (!reminder) return null;

    const cardBackground = isDark ? '#1C1C1E' : '#FFFFFF';

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        let dateStr = '';
        if (date.toDateString() === today.toDateString()) {
            dateStr = 'Today';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            dateStr = 'Tomorrow';
        } else {
            dateStr = date.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric'
            });
        }

        const timeStr = date.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit'
        });

        return `${dateStr} at ${timeStr}`;
    };

    const priorityInfo = reminder.priority ? priorityLabels[reminder.priority] : null;

    const handleComplete = () => {
        haptics.success();
        onToggleComplete();
        onClose();
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete();
        onClose();
    };

    const handleEdit = () => {
        haptics.selection();
        onEdit();
    };

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            height={SHEET_HEIGHT}
        >
            <View style={[styles.header, { borderBottomColor: isDark ? '#38383A' : '#E5E5EA' }]}>
                <TouchableOpacity onPress={onClose}>
                    <Text style={[styles.closeButton, { color: colors.tint }]}>Close</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Details</Text>
                <TouchableOpacity onPress={handleEdit}>
                    <Text style={[styles.editButton, { color: colors.tint }]}>Edit</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content}>
                {/* Title */}
                <View style={[styles.card, { backgroundColor: cardBackground }]}>
                    <View style={styles.titleRow}>
                        <TouchableOpacity
                            style={[
                                styles.checkbox,
                                { borderColor: reminder.isCompleted ? colors.tint : colors.textSecondary },
                                reminder.isCompleted && { backgroundColor: colors.tint },
                            ]}
                            onPress={handleComplete}
                        >
                            {reminder.isCompleted && (
                                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                        <Text style={[
                            styles.title,
                            { color: colors.text },
                            reminder.isCompleted && styles.titleCompleted
                        ]}>
                            {reminder.title}
                        </Text>
                    </View>

                    {reminder.notes && (
                        <>
                            <View style={[styles.divider, { backgroundColor: isDark ? '#38383A' : '#E5E5EA' }]} />
                            <Text style={[styles.notes, { color: colors.textSecondary }]}>
                                {reminder.notes}
                            </Text>
                        </>
                    )}
                </View>

                {/* Due Date */}
                {reminder.dueAt && (
                    <View style={[styles.card, { backgroundColor: cardBackground }]}>
                        <View style={styles.infoRow}>
                            <Ionicons name="calendar-outline" size={22} color={colors.tint} />
                            <Text style={[styles.infoLabel, { color: colors.text }]}>Due</Text>
                            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>
                                {formatDate(reminder.dueAt)}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Priority */}
                {priorityInfo && reminder.priority !== 'low' && (
                    <View style={[styles.card, { backgroundColor: cardBackground }]}>
                        <View style={styles.infoRow}>
                            <Ionicons name="flag" size={22} color={priorityInfo.color} />
                            <Text style={[styles.infoLabel, { color: colors.text }]}>Priority</Text>
                            <View style={[styles.priorityBadge, { backgroundColor: priorityInfo.color }]}>
                                <Text style={styles.priorityBadgeText}>{priorityInfo.label}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Subtasks */}
                <View style={[styles.card, { backgroundColor: cardBackground }]}>
                    <SubtaskList
                        mode="remote"
                        reminderId={reminder._id as Id<'reminders'>}
                    />
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.tint }]}
                        onPress={handleComplete}
                    >
                        <Ionicons
                            name={reminder.isCompleted ? "refresh" : "checkmark-circle"}
                            size={22}
                            color="#FFFFFF"
                        />
                        <Text style={styles.actionButtonText}>
                            {reminder.isCompleted ? 'Mark Incomplete' : 'Mark Complete'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionButton, styles.deleteButton]}
                        onPress={handleDelete}
                    >
                        <Ionicons name="trash-outline" size={22} color="#FFFFFF" />
                        <Text style={styles.actionButtonText}>Delete</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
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
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    closeButton: {
        fontSize: 17,
    },
    editButton: {
        fontSize: 17,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    card: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
        flex: 1,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
        opacity: 0.5,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginVertical: 12,
    },
    notes: {
        fontSize: 16,
        lineHeight: 22,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    infoValue: {
        fontSize: 16,
        flex: 1,
        textAlign: 'right',
    },
    priorityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        marginLeft: 'auto',
    },
    priorityBadgeText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    actions: {
        marginTop: 24,
        gap: 12,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        gap: 8,
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '600',
    },
    deleteButton: {
        backgroundColor: '#FF3B30',
    },
});

