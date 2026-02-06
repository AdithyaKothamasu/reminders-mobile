import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import {
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder } from '../../components/ReminderItem';
import { useReminders } from '../../hooks/useReminders';

// Timeline-style completed item matching HTML design
function CompletedItem({
    reminder,
    onToggleComplete,
    onPress,
}: {
    reminder: Reminder;
    onToggleComplete: (reminder: Reminder) => void;
    onPress: (reminder: Reminder) => void;
}) {
    // Format completion time
    const formatCompletionTime = (completedAt?: number) => {
        if (!completedAt) return 'Recently';
        const date = new Date(completedAt);
        const now = new Date();
        const isToday = date.toDateString() === now.toDateString();

        if (isToday) {
            return `Today at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
        }

        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        if (date.toDateString() === yesterday.toDateString()) {
            return `Yesterday`;
        }

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    return (
        <TouchableOpacity
            style={styles.reminderItem}
            onPress={() => onPress(reminder)}
            activeOpacity={0.7}
        >
            {/* Checkbox */}
            <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => onToggleComplete(reminder)}
                activeOpacity={0.7}
            >
                <View style={styles.checkboxCompleted}>
                    <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                </View>
            </TouchableOpacity>

            {/* Content */}
            <View style={styles.reminderContent}>
                <Text style={styles.reminderTitle} numberOfLines={1}>
                    {reminder.title}
                </Text>

                {/* Meta info */}
                <View style={styles.reminderMeta}>
                    <Ionicons name="checkmark-circle" size={12} color="#6b7280" />
                    <Text style={styles.reminderMetaText}>
                        {formatCompletionTime((reminder as any).completedAt || (reminder as any).updatedAt)}
                    </Text>
                </View>
            </View>

            {/* Undo indicator */}
            <View style={styles.undoHint}>
                <Text style={styles.undoHintText}>Tap to undo</Text>
            </View>
        </TouchableOpacity>
    );
}

export default function CompletedScreen() {
    const { reminders, toggleCompletion, deleteReminder } = useReminders();
    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);

    const handleToggleComplete = (reminder: Reminder) => {
        toggleCompletion(reminder._id as any, {
            title: reminder.title,
            notes: reminder.notes,
            dueAt: reminder.dueAt,
            priority: reminder.priority || 'low',
            recurrence: reminder.recurrence,
            listId: reminder.listId as any,
            isCompleted: reminder.isCompleted,
            clientId: reminder.clientId || reminder._id,
        });
    };

    const handleDelete = (id: string) => {
        deleteReminder(id as any);
    };

    const handlePressReminder = (reminder: Reminder) => {
        setSelectedReminder(reminder);
    };

    // Filter to show only completed reminders, sorted by completion date (most recent first)
    const completedReminders = reminders
        ? reminders
            .filter((r: Reminder) => r.isCompleted)
            .sort((a: any, b: any) => {
                const aTime = a.completedAt || a.updatedAt || 0;
                const bTime = b.completedAt || b.updatedAt || 0;
                return bTime - aTime;
            })
        : [];

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
                <Ionicons name="checkmark-circle-outline" size={48} color="#9ca3af" />
            </View>
            <Text style={styles.emptyTitle}>No Completed Tasks</Text>
            <Text style={styles.emptySubtitle}>
                Completed reminders will appear here.{'\n'}Keep up the great work!
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header matching main screen design */}
            <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                    <Text style={styles.title}>Completed</Text>
                    <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>{completedReminders.length}</Text>
                    </View>
                </View>
            </View>

            {/* Timeline line */}
            <View style={styles.timelineLine} />

            {/* Completed List */}
            <FlatList
                data={completedReminders}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <CompletedItem
                        reminder={item}
                        onToggleComplete={handleToggleComplete}
                        onPress={handlePressReminder}
                    />
                )}
                contentContainerStyle={[
                    styles.listContent,
                    completedReminders.length === 0 && styles.emptyListContent,
                ]}
                ListEmptyComponent={renderEmptyState}
            />

            {/* Bottom Gradient Fade */}
            <LinearGradient
                colors={['transparent', 'rgba(242,242,242,0.8)', '#f2f2f2']}
                style={styles.bottomGradient}
                pointerEvents="none"
            />

            {/* Reminder Detail Sheet */}
            <ReminderDetailSheet
                visible={!!selectedReminder}
                reminder={selectedReminder}
                onClose={() => setSelectedReminder(null)}
                onToggleComplete={() => {
                    if (selectedReminder) {
                        handleToggleComplete(selectedReminder);
                    }
                }}
                onDelete={() => {
                    if (selectedReminder) {
                        handleDelete(selectedReminder._id);
                    }
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f2f2f2',
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 16,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
        letterSpacing: -0.5,
        color: '#111827',
    },
    countBadge: {
        backgroundColor: '#18181b',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
    },
    countBadgeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    // Timeline line
    timelineLine: {
        position: 'absolute',
        left: 34,
        top: 100,
        bottom: 0,
        width: 1,
        backgroundColor: '#e5e7eb',
        zIndex: -1,
    },
    // List styles
    listContent: {
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 120,
    },
    emptyListContent: {
        flex: 1,
    },
    // Reminder item styles matching HTML
    reminderItem: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 32,
        alignItems: 'flex-start',
        opacity: 0.6,
    },
    checkboxContainer: {
        zIndex: 10,
    },
    checkboxCompleted: {
        width: 20,
        height: 20,
        marginTop: 6,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#6b7280',
        backgroundColor: '#6b7280',
        alignItems: 'center',
        justifyContent: 'center',
    },
    reminderContent: {
        flex: 1,
        paddingTop: 2,
    },
    reminderTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#6b7280',
        lineHeight: 22,
        textDecorationLine: 'line-through',
    },
    reminderMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 6,
    },
    reminderMetaText: {
        fontSize: 12,
        color: '#9ca3af',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    undoHint: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        borderRadius: 6,
    },
    undoHintText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#9ca3af',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    // Empty state
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 8,
        color: '#111827',
    },
    emptySubtitle: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 24,
        color: '#6b7280',
    },
    // Bottom gradient
    bottomGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 100,
        zIndex: 20,
    },
});
