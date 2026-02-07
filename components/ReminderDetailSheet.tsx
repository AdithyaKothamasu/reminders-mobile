import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
    Dimensions,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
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
    onEdit?: () => void;
}

const priorityLabels: Record<PriorityLevel, { label: string; color: string }> = {
    low: { label: 'Low', color: '#6b7280' },
    medium: { label: 'Medium', color: '#3b82f6' },
    high: { label: 'High', color: '#f59e0b' },
    urgent: { label: 'Urgent', color: '#dc2626' },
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
    if (!reminder) return null;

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
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            });
        }

        const timeStr = date.toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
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
        onEdit?.();
    };

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            height={SHEET_HEIGHT}
        >
            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={onClose} style={styles.headerButton}>
                    <Text style={styles.closeButton}>Close</Text>
                </HapticTouchable>
                <Text style={styles.headerTitle}>Details</Text>
                {onEdit ? (
                    <HapticTouchable onPress={handleEdit} style={styles.headerButton}>
                        <Text style={styles.editButton}>Edit</Text>
                    </HapticTouchable>
                ) : (
                    <View style={styles.headerButton} />
                )}
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Title Card */}
                <View style={styles.card}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.cardContent}>
                        <View style={styles.titleRow}>
                            <HapticTouchable
                                style={[
                                    styles.checkbox,
                                    reminder.isCompleted && styles.checkboxCompleted,
                                ]}
                                onPress={handleComplete}
                            >
                                {reminder.isCompleted && (
                                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                )}
                            </HapticTouchable>
                            <Text style={[
                                styles.title,
                                reminder.isCompleted && styles.titleCompleted
                            ]}>
                                {reminder.title}
                            </Text>
                        </View>

                        {reminder.notes && (
                            <>
                                <View style={styles.divider} />
                                <Text style={styles.notes}>{reminder.notes}</Text>
                            </>
                        )}
                    </View>
                </View>

                {/* Due Date Card */}
                {reminder.dueAt && (
                    <View style={styles.card}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={styles.cardContent}>
                            <View style={styles.infoRow}>
                                <View style={[styles.infoIcon, { backgroundColor: '#3b82f6' }]}>
                                    <Ionicons name="calendar" size={16} color="#FFFFFF" />
                                </View>
                                <Text style={styles.infoLabel}>Due</Text>
                                <Text style={styles.infoValue}>
                                    {formatDate(reminder.dueAt)}
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Priority Card */}
                {priorityInfo && reminder.priority !== 'low' && (
                    <View style={styles.card}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={styles.cardContent}>
                            <View style={styles.infoRow}>
                                <View style={[styles.infoIcon, { backgroundColor: priorityInfo.color }]}>
                                    <Ionicons name="flag" size={16} color="#FFFFFF" />
                                </View>
                                <Text style={styles.infoLabel}>Priority</Text>
                                <View style={[styles.priorityBadge, { backgroundColor: priorityInfo.color }]}>
                                    <Text style={styles.priorityBadgeText}>{priorityInfo.label}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                )}

                {/* Subtasks */}
                <View style={styles.card}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.cardContent}>
                        <SubtaskList
                            mode="remote"
                            reminderId={reminder._id as Id<'reminders'>}
                            darkMode={false}
                        />
                    </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                    <HapticTouchable
                        style={styles.actionButton}
                        onPress={handleComplete}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name={reminder.isCompleted ? "refresh" : "checkmark-circle"}
                            size={20}
                            color="#FFFFFF"
                        />
                        <Text style={styles.actionButtonText}>
                            {reminder.isCompleted ? 'Mark Incomplete' : 'Mark Complete'}
                        </Text>
                    </HapticTouchable>

                    <HapticTouchable
                        style={styles.deleteButton}
                        onPress={handleDelete}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="trash-outline" size={20} color="#dc2626" />
                        <Text style={styles.deleteButtonText}>Delete Reminder</Text>
                    </HapticTouchable>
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
    closeButton: {
        fontSize: 17,
        color: '#6b7280',
        fontWeight: '500',
    },
    editButton: {
        fontSize: 17,
        fontWeight: '600',
        color: '#111827',
        textAlign: 'right',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    // Card styles
    card: {
        borderRadius: 16,
        marginBottom: 12,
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
    cardContent: {
        padding: 16,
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
        borderColor: '#18181b',
        backgroundColor: '#f2f2f2',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    checkboxCompleted: {
        backgroundColor: '#18181b',
        borderColor: '#18181b',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111827',
        flex: 1,
        lineHeight: 26,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
        color: '#6b7280',
    },
    divider: {
        height: 1,
        backgroundColor: '#e5e7eb',
        marginVertical: 12,
    },
    notes: {
        fontSize: 16,
        lineHeight: 24,
        color: '#6b7280',
    },
    // Info row
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    infoValue: {
        fontSize: 15,
        flex: 1,
        textAlign: 'right',
        color: '#6b7280',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    priorityBadge: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 8,
        marginLeft: 'auto',
    },
    priorityBadgeText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    // Actions
    actions: {
        marginTop: 16,
        gap: 12,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 14,
        backgroundColor: '#18181b',
        gap: 10,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 14,
        backgroundColor: '#fef2f2',
        borderWidth: 1,
        borderColor: '#fecaca',
        gap: 10,
    },
    deleteButtonText: {
        color: '#dc2626',
        fontSize: 16,
        fontWeight: '600',
    },
});
