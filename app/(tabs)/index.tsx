import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EditReminderSheet } from '../../components/EditReminderSheet';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder, ReminderItem } from '../../components/ReminderItem';
import { SmartListType } from '../../components/SmartListCard';
import { SmartListsGrid } from '../../components/SmartListsGrid';
import { Colors } from '../../constants/Colors';
import { useReminders, useSmartListCounts } from '../../hooks/useReminders';

export default function RemindersScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';
  const router = useRouter();

  const { reminders, toggleCompletion, deleteReminder, updateReminder } = useReminders();
  const smartListCounts = useSmartListCounts();
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleSelectSmartList = (type: SmartListType) => {
    router.push(`/smart-list/${type}` as any);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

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

  const handleTogglePriority = (id: string, newPriority: 'low' | 'medium' | 'high' | 'urgent') => {
    const reminder = reminders?.find((r: { _id: string }) => r._id === id);
    if (reminder) {
      updateReminder({ id: id as any, priority: newPriority });
    }
  };

  const handlePressReminder = (reminder: Reminder) => {
    setSelectedReminder(reminder);
  };

  const handleEditReminder = () => {
    if (selectedReminder) {
      setEditingReminder(selectedReminder);
      setSelectedReminder(null); // Close detail sheet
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

  // Filter to show only incomplete reminders, sorted by due date
  const activeReminders = reminders
    ? reminders
      .filter((r: Reminder) => !r.isCompleted)
      .sort((a: any, b: any) => {
        if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
        if (a.dueAt) return -1;
        if (b.dueAt) return 1;
        return 0;
      })
    : [];

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }]}>
        <Ionicons name="checkbox-outline" size={48} color={colors.textSecondary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No Reminders</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        Tap the + button to add your first reminder
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Reminders List */}
      <FlatList
        data={activeReminders}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ReminderItem
            reminder={item}
            onToggleComplete={handleToggleComplete}
            onPress={handlePressReminder}
            onDelete={handleDelete}
            onTogglePriority={handleTogglePriority}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          activeReminders.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={() => (
          <>
            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.text }]}>Reminders</Text>
            </View>

            {/* Smart Lists */}
            <SmartListsGrid
              counts={smartListCounts}
              onSelectList={handleSelectSmartList}
            />

            {/* Section Header for Recent */}
            {activeReminders.length > 0 && (
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Recent</Text>
              </View>
            )}
          </>
        )}
        ListEmptyComponent={null}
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
  title: {
    fontSize: 34,
    fontWeight: '700',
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
  sectionHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

