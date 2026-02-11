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
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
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
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.8;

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
            backgroundColor={colors.background}
        >
            {/* Header */}
            <View style={[styles.header, { borderBottomColor: colors.separator }]}>
                <HapticTouchable onPress={onClose} style={styles.headerButton}>
                    <Text style={[styles.closeButton, { color: colors.textSecondary }]}>Close</Text>
                </HapticTouchable>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Details</Text>
                {onEdit ? (
                    <HapticTouchable onPress={handleEdit} style={styles.headerButton}>
                        <Text style={[styles.editButton, { color: colors.text }]}>Edit</Text>
                    </HapticTouchable>
                ) : (
                    <View style={styles.headerButton} />
                )}
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Title Card */}
                <View style={[
                    styles.card,
                    {
                        backgroundColor: isDark
                            ? colors.cardBackground
                            : Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : colors.cardBackground,
                        borderColor: isDark ? colors.border : 'rgba(255,255,255,0.4)',
                    },
                ]}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.cardContent}>
                        <View style={styles.titleRow}>
                            <HapticTouchable
                                style={[
                                    styles.checkbox,
                                    {
                                        borderColor: colors.text,
                                        backgroundColor: colors.background,
                                    },
                                    reminder.isCompleted && {
                                        backgroundColor: colors.text,
                                        borderColor: colors.text,
                                    },
                                ]}
                                onPress={handleComplete}
                            >
                                {reminder.isCompleted && (
                                    <Ionicons name="checkmark" size={14} color={colors.textInverse} />
                                )}
                            </HapticTouchable>
                            <Text style={[
                                styles.title,
                                { color: colors.text },
                                reminder.isCompleted && { textDecorationLine: 'line-through', color: colors.textSecondary },
                            ]}>
                                {reminder.title}
                            </Text>
                            {priorityInfo && reminder.priority !== 'low' && (
                                reminder.priority === 'urgent' ? (
                                    <Ionicons name="warning" size={20} color={priorityInfo.color} style={styles.priorityIndicator} />
                                ) : (
                                    <Text style={[styles.priorityExclamation, { color: priorityInfo.color }]}>
                                        {reminder.priority === 'medium' ? '!' : '!!'}
                                    </Text>
                                )
                            )}
                        </View>

                        {reminder.notes && (
                            <>
                                <View style={[styles.divider, { backgroundColor: colors.separator }]} />
                                <Text style={[styles.notes, { color: colors.textSecondary }]}>{reminder.notes}</Text>
                            </>
                        )}
                    </View>
                </View>

                {/* Due Date Card */}
                {reminder.dueAt && (
                    <View style={[
                        styles.card,
                        {
                            backgroundColor: isDark
                                ? colors.cardBackground
                                : Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : colors.cardBackground,
                            borderColor: isDark ? colors.border : 'rgba(255,255,255,0.4)',
                        },
                    ]}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                        )}
                        <View style={styles.cardContent}>
                            <View style={styles.infoRow}>
                                <View style={[styles.infoIcon, { backgroundColor: '#3b82f6' }]}>
                                    <Ionicons name="calendar" size={16} color="#FFFFFF" />
                                </View>
                                <Text style={[styles.infoLabel, { color: colors.text }]}>Due</Text>
                                <Text style={[styles.infoValue, { color: colors.textSecondary }]}>
                                    {formatDate(reminder.dueAt)}
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Subtasks */}
                <View style={[
                    styles.card,
                    {
                        backgroundColor: isDark
                            ? colors.cardBackground
                            : Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : colors.cardBackground,
                        borderColor: isDark ? colors.border : 'rgba(255,255,255,0.4)',
                    },
                ]}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.cardContent}>
                        <SubtaskList
                            mode="remote"
                            reminderId={reminder._id as Id<'reminders'>}
                        />
                    </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                    <HapticTouchable
                        style={[styles.actionButton, { backgroundColor: colors.text }]}
                        onPress={handleComplete}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name={reminder.isCompleted ? "refresh" : "checkmark-circle"}
                            size={20}
                            color={colors.textInverse}
                        />
                        <Text style={[styles.actionButtonText, { color: colors.textInverse }]}>
                            {reminder.isCompleted ? 'Mark Incomplete' : 'Mark Complete'}
                        </Text>
                    </HapticTouchable>

                    <HapticTouchable
                        style={[styles.deleteButton, {
                            backgroundColor: colors.destructiveBackground,
                            borderColor: colors.destructiveBorder,
                        }]}
                        onPress={handleDelete}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="trash-outline" size={20} color={colors.destructive} />
                        <Text style={[styles.deleteButtonText, { color: colors.destructive }]}>Delete Reminder</Text>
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
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    headerButton: {
        minWidth: 60,
    },
    closeButton: {
        fontSize: 17,
        fontWeight: '500',
    },
    editButton: {
        fontSize: 17,
        fontWeight: '600',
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
        borderWidth: 1,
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
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        flex: 1,
        lineHeight: 26,
    },
    divider: {
        height: 1,
        marginVertical: 12,
    },
    notes: {
        fontSize: 16,
        lineHeight: 24,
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
    },
    infoValue: {
        fontSize: 15,
        flex: 1,
        textAlign: 'right',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    priorityIndicator: {
        marginLeft: 8,
        marginTop: 3,
    },
    priorityExclamation: {
        fontSize: 20,
        fontWeight: '900',
        marginLeft: 8,
        marginTop: 1,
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
        fontSize: 16,
        fontWeight: '700',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 14,
        borderWidth: 1,
        gap: 10,
    },
    deleteButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
