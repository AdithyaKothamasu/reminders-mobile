import { useColorScheme } from '@/hooks/use-color-scheme';
import { Tabs } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AddReminderSheet } from '../../components/AddReminderSheet';
import { CustomTabBar } from '../../components/CustomTabBar';
import { Colors } from '../../constants/Colors';
import { useReminders } from '../../hooks/useReminders';
import { useSetReminderTags } from '../../hooks/useTags';
import { Id } from '../../lib/api';
import { haptics } from '../../utils/haptics';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const [isAddingReminder, setIsAddingReminder] = useState(false);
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

  const handleAddPress = () => {
    haptics.light();
    setIsAddingReminder(true);
  };

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}
        tabBar={(props) => <CustomTabBar {...props} onAddPress={handleAddPress} />}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="completed" />
        <Tabs.Screen name="settings" />
      </Tabs>

      <AddReminderSheet
        visible={isAddingReminder}
        onClose={() => setIsAddingReminder(false)}
        onSave={handleAddReminder}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
