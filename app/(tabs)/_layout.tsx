import { Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AddReminderSheet } from '../../components/AddReminderSheet';
import { AddReminderProvider, useAddReminder } from '../../hooks/useAddReminder';
import { useReminders } from '../../hooks/useReminders';
import { useSetReminderTags } from '../../hooks/useTags';
import { Id } from '../../lib/api';

function TabLayoutContent() {
  const { isAddingReminder, closeAddSheet } = useAddReminder();
  const { createReminder } = useReminders();
  const { setTagsForReminder } = useSetReminderTags();

  const handleAddReminder = async (data: {
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    recurrence?: any;
    tagIds?: Id<'tags'>[];
    subtasks?: { title: string; isCompleted: boolean }[];
  }) => {
    // Create reminder with subtasks atomically
    const reminderId = await createReminder({
      title: data.title,
      notes: data.notes,
      dueAt: data.dueAt,
      priority: data.priority,
      recurrence: data.recurrence,
      subtasks: data.subtasks,
    });

    // Sync tags if provided
    if (data.tagIds && data.tagIds.length > 0 && reminderId) {
      await setTagsForReminder(reminderId, data.tagIds);
    }
  };

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="completed" />
        <Stack.Screen
          name="do-later"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
          }}
        />
      </Stack>

      <AddReminderSheet
        visible={isAddingReminder}
        onClose={closeAddSheet}
        onSave={handleAddReminder}
      />
    </View>
  );
}

export default function TabLayout() {
  return (
    <AddReminderProvider>
      <TabLayoutContent />
    </AddReminderProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
