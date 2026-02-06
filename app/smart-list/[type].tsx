import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EditReminderSheet } from '../../components/EditReminderSheet';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder, ReminderItem } from '../../components/ReminderItem';
import { SmartListType } from '../../components/SmartListCard';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { Colors } from '../../constants/Colors';
import { useReminders, useSmartList } from '../../hooks/useReminders';

const SMART_LIST_TITLES: Record<SmartListType, string> = {
    today: 'Today',
    scheduled: 'Scheduled',
    recurring: 'Recurring',
    flagged: 'Flagged',
    all: 'All Reminders',
};

const SMART_LIST_ICONS: Record<SmartListType, keyof typeof Ionicons.glyphMap> = {
    today: 'calendar',
    scheduled: 'time',
    recurring: 'repeat',
    flagged: 'flag',
    all: 'file-tray-full',
};

const SMART_LIST_COLORS: Record<SmartListType, string> = {
    today: '#007AFF',
    scheduled: '#FF9500',
    recurring: '#5856D6',
    flagged: '#FF3B30',
    all: '#8E8E93',
};

export default function SmartListScreen() {
    const { type } = useLocalSearchParams<{ type: SmartListType }>();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const listType = (type || 'all') as SmartListType;
    const reminders = useSmartList(listType);
    const { toggleCompletion, deleteReminder, updateReminder } = useReminders();

    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
    const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);

    const handleToggleComplete = useCallback((reminder: Reminder) => {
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
    }, [toggleCompletion]);

    const handleDelete = useCallback((id: string) => {
        deleteReminder(id as any);
    }, [deleteReminder]);

    const handleTogglePriority = useCallback((id: string, newPriority: 'low' | 'medium' | 'high' | 'urgent') => {
        const reminder = reminders?.find((r: { _id: string }) => r._id === id);
        if (reminder) {
            updateReminder({ id: id as any, priority: newPriority });
        }
    }, [reminders, updateReminder]);

    const handlePressReminder = useCallback((reminder: Reminder) => {
        setSelectedReminder(reminder);
    }, []);

    const handleEditReminder = () => {
        if (selectedReminder) {
            setEditingReminder(selectedReminder);
            setSelectedReminder(null);
        }
    };

    const handleSaveEdit = (data: { title: string; notes?: string; dueAt?: number; priority?: 'low' | 'medium' | 'high' | 'urgent' }) => {
        if (editingReminder) {
            updateReminder({
                id: editingReminder._id as any,
                clientId: editingReminder.clientId,
                title: data.title,
                notes: data.notes,
                dueAt: data.dueAt,
                priority: data.priority || 'low',
                isCompleted: editingReminder.isCompleted,
                isRecurring: editingReminder.isRecurring || false,
            });
        }
    };

    const sortedReminders = reminders
        ? [...reminders].sort((a: any, b: any) => {
            if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
            if (a.dueAt) return -1;
            if (b.dueAt) return 1;
            return 0;
        })
        : [];

    const accentColor = SMART_LIST_COLORS[listType];

    const renderReminderItem = useCallback(
        ({ item }: { item: Reminder }) => (
            <ReminderItem
                reminder={item}
                onToggleComplete={handleToggleComplete}
                onPress={handlePressReminder}
                onDelete={handleDelete}
                onTogglePriority={handleTogglePriority}
            />
        ),
        [handleDelete, handlePressReminder, handleToggleComplete, handleTogglePriority]
    );

    const reminderKeyExtractor = useCallback((item: Reminder) => item._id, []);

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <View style={[styles.emptyIconContainer, { backgroundColor: accentColor + '20' }]}>
                <Ionicons name={SMART_LIST_ICONS[listType]} size={48} color={accentColor} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No {SMART_LIST_TITLES[listType]} Reminders</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {listType === 'today' && 'Reminders due today will appear here'}
                {listType === 'scheduled' && 'Reminders with due dates will appear here'}
                {listType === 'recurring' && 'Repeating reminders will appear here'}
                {listType === 'flagged' && 'High priority reminders will appear here'}
                {listType === 'all' && 'Add your first reminder to get started'}
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={28} color={accentColor} />
                </HapticTouchable>
                <View style={styles.titleContainer}>
                    <View style={[styles.titleIcon, { backgroundColor: accentColor }]}>
                        <Ionicons name={SMART_LIST_ICONS[listType]} size={18} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.title, { color: colors.text }]}>{SMART_LIST_TITLES[listType]}</Text>
                </View>
                <Text style={[styles.count, { color: colors.textSecondary }]}>
                    {sortedReminders.length} {sortedReminders.length === 1 ? 'reminder' : 'reminders'}
                </Text>
            </View>

            {/* Reminders List */}
            <FlatList
                data={sortedReminders}
                keyExtractor={reminderKeyExtractor}
                renderItem={renderReminderItem}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={7}
                removeClippedSubviews
                contentContainerStyle={[
                    styles.listContent,
                    sortedReminders.length === 0 && styles.emptyListContent,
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
                onEdit={handleEditReminder}
            />

            {/* Edit Reminder Sheet */}
            <EditReminderSheet
                visible={!!editingReminder}
                reminder={editingReminder}
                onClose={() => setEditingReminder(null)}
                onSave={handleSaveEdit}
                onDelete={() => {
                    if (editingReminder) {
                        handleDelete(editingReminder._id);
                        setEditingReminder(null);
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
    backButton: {
        marginLeft: -8,
        marginBottom: 12,
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 4,
    },
    titleIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 34,
        fontWeight: '700',
    },
    count: {
        fontSize: 16,
        marginLeft: 44,
    },
    listContent: {
        paddingBottom: 140,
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
