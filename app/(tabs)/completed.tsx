import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder, ReminderItem } from '../../components/ReminderItem';
import { Colors } from '../../constants/Colors';
import { useReminders } from '../../hooks/useReminders';

export default function CompletedScreen() {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const { reminders, toggleCompletion, deleteReminder } = useReminders();
    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);

    const handleToggleComplete = (reminder: Reminder) => {
        toggleCompletion(reminder._id as any, {
            title: reminder.title,
            notes: reminder.notes,
            dueAt: reminder.dueAt,
            priority: reminder.priority || 'low',
            isRecurring: reminder.isRecurring || false,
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
                // Sort by completedAt if available, otherwise by updatedAt
                const aTime = a.completedAt || a.updatedAt || 0;
                const bTime = b.completedAt || b.updatedAt || 0;
                return bTime - aTime;
            })
        : [];

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <View style={[styles.emptyIconContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }]}>
                <Ionicons name="checkmark-circle-outline" size={48} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Completed Reminders</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Completed reminders will appear here
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Completed</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    {completedReminders.length} {completedReminders.length === 1 ? 'item' : 'items'}
                </Text>
            </View>

            {/* Completed List */}
            <FlatList
                data={completedReminders}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <ReminderItem
                        reminder={item}
                        onToggleComplete={handleToggleComplete}
                        onPress={handlePressReminder}
                        onDelete={handleDelete}
                        onTogglePriority={() => { }}
                    />
                )}
                contentContainerStyle={[
                    styles.listContent,
                    completedReminders.length === 0 && styles.emptyListContent,
                ]}
                ListEmptyComponent={renderEmptyState}
                ItemSeparatorComponent={() => (
                    <View style={[styles.separator, { backgroundColor: colors.separator }]} />
                )}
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
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 16,
    },
    title: {
        fontSize: 34,
        fontWeight: '700',
    },
    subtitle: {
        fontSize: 15,
        marginTop: 4,
    },
    listContent: {
        paddingBottom: 120,
    },
    emptyListContent: {
        flex: 1,
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 50,
    },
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
        marginBottom: 24,
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: '600',
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 22,
    },
});
