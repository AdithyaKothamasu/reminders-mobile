import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddButton } from '../../components/AddButton';
import { DockBar, DockCategory } from '../../components/DockBar';
import { EditReminderSheet } from '../../components/EditReminderSheet';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder, Tag } from '../../components/ReminderItem';
import { useAddReminder } from '../../hooks/useAddReminder';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { useReminders } from '../../hooks/useReminders';
import { useTags } from '../../hooks/useTags';
import { Colors } from '../../constants/Colors';

// Title mapping for categories
const CATEGORY_TITLES: Record<DockCategory, string> = {
  all: 'All Reminders',
  today: "Today's Plan",
  scheduled: 'Scheduled',
  recurring: 'Recurring',
  completed: 'Completed',
};

// Timeline-style reminder item matching HTML design
function TimelineReminderItem({
  reminder,
  onToggleComplete,
  onPress,
}: {
  reminder: Reminder;
  onToggleComplete: (reminder: Reminder) => void;
  onPress: (reminder: Reminder) => void;
}) {
  const isCompleted = reminder.isCompleted;

  // Format due time
  const formatDueTime = (dueAt?: number) => {
    if (!dueAt) return null;
    const date = new Date(dueAt);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      return `Due ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Check if due soon (within 2 hours)
  const isDueSoon = reminder.dueAt && !isCompleted &&
    reminder.dueAt - Date.now() < 2 * 60 * 60 * 1000 &&
    reminder.dueAt > Date.now();

  // Get badge text
  const getBadge = () => {
    if (reminder.recurrence) return 'RECURRING';
    if (reminder.dueAt) return 'SCHEDULED';
    return null;
  };

  const badge = getBadge();
  const dueTimeText = formatDueTime(reminder.dueAt);

  return (
    <HapticTouchable
      style={[styles.reminderItem, isCompleted && styles.reminderItemCompleted]}
      onPress={() => onPress(reminder)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Reminder ${reminder.title}`}
      accessibilityHint="Opens reminder details"
    >
      {/* Checkbox */}
      <HapticTouchable
        style={styles.checkboxContainer}
        onPress={() => onToggleComplete(reminder)}
        activeOpacity={0.7}
        hapticEvent="medium"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted }}
        accessibilityLabel={`Mark ${reminder.title} as ${isCompleted ? 'incomplete' : 'complete'}`}
        accessibilityHint={isCompleted ? 'Marks reminder as incomplete' : 'Marks reminder as complete'}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <View style={[
          styles.checkbox,
          isCompleted && styles.checkboxCompleted,
        ]}>
          {isCompleted && (
            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
          )}
        </View>
      </HapticTouchable>

      {/* Content */}
      <View style={styles.reminderContent}>
        <View style={styles.reminderHeader}>
          <Text
            style={[
              styles.reminderTitle,
              isCompleted && styles.reminderTitleCompleted,
            ]}
            numberOfLines={1}
          >
            {reminder.title}
          </Text>

          {/* Badge */}
          {badge && !isCompleted && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>

        {/* Meta info */}
        <View style={styles.reminderMeta}>
          {isDueSoon && <View style={styles.urgentDot} />}
          {dueTimeText && (
            <Text style={[
              styles.reminderMetaText,
              isCompleted && styles.reminderMetaTextCompleted,
            ]}>
              {isCompleted ? 'Completed' : dueTimeText}
            </Text>
          )}
          {!dueTimeText && reminder.notes && (
            <Text
              style={[
                styles.reminderMetaText,
                isCompleted && styles.reminderMetaTextCompleted,
              ]}
              numberOfLines={1}
            >
              {reminder.notes}
            </Text>
          )}
        </View>
      </View>
    </HapticTouchable>
  );
}

export default function RemindersScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const { openAddSheet } = useAddReminder();
  const { reminders, toggleCompletion, deleteReminder, updateReminder } = useReminders();
  const { tags } = useTags();

  // Dock state
  const [activeCategory, setActiveCategory] = useState<DockCategory | null>('all');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Detail/Edit state
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);

  // Category change handler - clears tags
  const handleCategoryChange = useCallback((category: DockCategory) => {
    setActiveCategory(category);
    setSelectedTagIds([]); // Clear tags when selecting a category
  }, []);

  const handleFilterPress = useCallback(() => {
    Alert.alert('Filter reminders', 'Choose a reminder category', [
      { text: 'All', onPress: () => handleCategoryChange('all') },
      { text: 'Today', onPress: () => handleCategoryChange('today') },
      { text: 'Scheduled', onPress: () => handleCategoryChange('scheduled') },
      { text: 'Recurring', onPress: () => handleCategoryChange('recurring') },
      { text: 'Completed', onPress: () => handleCategoryChange('completed') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [handleCategoryChange]);

  // Tag toggle handler - clears category (filters from ALL reminders)
  const handleTagToggle = useCallback((tagId: string) => {
    setActiveCategory(null); // Clear category
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }, []);

  // Filtering logic
  const filteredReminders = useMemo(() => {
    if (!reminders) return [];

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    let filtered: Reminder[] = [];

    // If tags are selected, filter from ALL reminders (not by category)
    if (selectedTagIds.length > 0) {
      filtered = reminders.filter(
        (r: Reminder) =>
          !r.isCompleted &&
          r.tags?.some((tag: Tag) => selectedTagIds.includes(tag._id))
      );
    }
    // Otherwise, filter by category
    else if (activeCategory) {
      switch (activeCategory) {
        case 'today':
          filtered = reminders.filter(
            (r: Reminder) =>
              r.dueAt &&
              r.dueAt >= startOfDay.getTime() &&
              r.dueAt <= endOfDay.getTime() &&
              !r.isCompleted
          );
          break;
        case 'scheduled':
          filtered = reminders.filter((r: Reminder) => r.dueAt && !r.isCompleted);
          break;
        case 'recurring':
          filtered = reminders.filter((r: Reminder) => r.recurrence && !r.isCompleted);
          break;
        case 'completed':
          filtered = reminders.filter((r: Reminder) => r.isCompleted);
          break;
        case 'all':
        default:
          filtered = reminders.filter((r: Reminder) => !r.isCompleted);
          break;
      }
    } else {
      // No category, no tags - show all active
      filtered = reminders.filter((r: Reminder) => !r.isCompleted);
    }

    // Sort by due date
    return filtered.sort((a: Reminder, b: Reminder) => {
      if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
      if (a.dueAt) return -1;
      if (b.dueAt) return 1;
      return 0;
    });
  }, [reminders, activeCategory, selectedTagIds]);

  // Dynamic title
  const title = useMemo(() => {
    if (selectedTagIds.length > 0) {
      const selectedTagNames = tags
        .filter((t: { _id: string }) => selectedTagIds.includes(t._id))
        .map((t: { name: string }) => t.name)
        .join(', ');
      return selectedTagNames || 'Tagged';
    }
    return activeCategory ? CATEGORY_TITLES[activeCategory] : 'All Reminders';
  }, [activeCategory, selectedTagIds, tags]);

  const bottomGradientColors = useMemo(
    () =>
      colorScheme === 'dark'
        ? ['transparent', 'rgba(0,0,0,0.82)', '#000000']
        : ['transparent', 'rgba(242,242,247,0.82)', '#F2F2F7'],
    [colorScheme]
  );

  const handleToggleComplete = useCallback((reminder: Reminder) => {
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
  }, [toggleCompletion]);

  const handleDelete = useCallback((id: string) => {
    deleteReminder(id as any);
  }, [deleteReminder]);

  const handlePressReminder = useCallback((reminder: Reminder) => {
    setSelectedReminder(reminder);
  }, []);

  const handleEditReminder = () => {
    if (selectedReminder) {
      setEditingReminder(selectedReminder);
      setSelectedReminder(null);
    }
  };

  const handleSaveEdit = (data: {
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    recurrence?: any;
    tagIds?: string[];
  }) => {
    if (editingReminder) {
      updateReminder({
        id: editingReminder._id as any,
        clientId: editingReminder.clientId,
        title: data.title,
        notes: data.notes,
        dueAt: data.dueAt,
        priority: data.priority || 'low',
        isCompleted: editingReminder.isCompleted,
        recurrence: data.recurrence,
      });
    }
  };

  const handleSettingsPress = () => {
    router.push('/(tabs)/settings');
  };

  const renderReminderItem = useCallback(
    ({ item }: { item: Reminder }) => (
      <TimelineReminderItem
        reminder={item}
        onToggleComplete={handleToggleComplete}
        onPress={handlePressReminder}
      />
    ),
    [handlePressReminder, handleToggleComplete]
  );

  const reminderKeyExtractor = useCallback((item: Reminder) => item._id, []);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="checkbox-outline" size={48} color="#a1a1aa" />
      </View>
      <Text style={styles.emptyTitle}>No Reminders</Text>
      <Text style={styles.emptySubtitle}>
        Tap the + button to add your first reminder
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header matching HTML design */}
      <View style={styles.header}>
        {/* Top row with settings */}
        <View style={styles.headerTop}>
          <HapticTouchable
            style={styles.settingsButton}
            onPress={handleSettingsPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
          >
            <Ionicons name="options-outline" size={20} color={colors.textSecondary} />
          </HapticTouchable>
        </View>

        {/* Title row with Filter button */}
        <View style={styles.headerTitleRow}>
          <Text style={styles.title}>{title}</Text>

          {/* Filter button matching HTML */}
          <HapticTouchable
            style={styles.filterButton}
            activeOpacity={0.7}
            onPress={handleFilterPress}
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            accessibilityHint="Opens reminder filtering options"
          >
            <Text style={styles.filterButtonText}>Filter</Text>
            <Ionicons name="chevron-down" size={12} color="#6b7280" />
          </HapticTouchable>
        </View>
      </View>

      {/* Timeline line */}
      <View style={styles.timelineLine} />

      {/* Reminders List */}
      <FlatList
        data={filteredReminders}
        keyExtractor={reminderKeyExtractor}
        renderItem={renderReminderItem}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        contentContainerStyle={[
          styles.listContent,
          filteredReminders.length === 0 && styles.emptyListContent,
        ]}
        ListEmptyComponent={renderEmptyState}
      />

      {/* Bottom Gradient Fade - matching HTML: h-32 bg-gradient-to-t from-[#f2f2f2] */}
      <LinearGradient
        colors={bottomGradientColors}
        style={styles.bottomGradient}
        pointerEvents="none"
      />

      {/* Add Button (FAB) */}
      <AddButton onPress={openAddSheet} />

      {/* Dock Bar */}
      <DockBar
        activeCategory={activeCategory}
        selectedTags={selectedTagIds}
        tags={tags}
        onCategoryChange={handleCategoryChange}
        onTagToggle={handleTagToggle}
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
  // Header styles matching HTML
  header: {
    paddingHorizontal: 24, // px-6
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  settingsButton: {
    padding: 8,
    marginRight: -8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    // Matching HTML: text-[34px] leading-none font-extrabold tracking-tight
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#111827', // text-gray-900
  },
  filterButton: {
    // Matching HTML: flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-gray-300 rounded-lg
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: '#d1d5db', // border-gray-300
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.5)', // bg-white/50
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151', // text-gray-700
  },
  // Timeline line
  timelineLine: {
    position: 'absolute',
    left: 34,
    top: 120,
    bottom: 0,
    width: 1,
    backgroundColor: '#e5e7eb', // bg-gray-200
    zIndex: -1,
  },
  // List styles
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 200, // Extra padding for dock + FAB
  },
  emptyListContent: {
    flex: 1,
  },
  // Reminder item styles matching HTML
  reminderItem: {
    flexDirection: 'row',
    gap: 20, // gap-5
    marginBottom: 40, // mb-10
    alignItems: 'flex-start',
  },
  reminderItemCompleted: {
    opacity: 0.4,
  },
  checkboxContainer: {
    zIndex: 10,
  },
  checkbox: {
    // Matching HTML: w-5 h-5 mt-1.5 rounded-full border-2 border-gray-900 bg-[#f2f2f2]
    width: 20,
    height: 20,
    marginTop: 6,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#111827', // border-gray-900
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCompleted: {
    // Matching HTML: bg-gray-900 border-gray-900
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  reminderContent: {
    flex: 1,
    paddingTop: 2,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
  },
  reminderTitle: {
    // Matching HTML: text-lg font-bold text-gray-900 leading-tight
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
  },
  reminderTitleCompleted: {
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
    color: '#6b7280',
  },
  badge: {
    // Matching HTML: font-mono text-[9px] font-medium border border-gray-400 text-gray-600 px-2 py-0.5 rounded-full uppercase
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#9ca3af', // border-gray-400
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '500',
    color: '#4b5563', // text-gray-600
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: 'monospace',
  },
  reminderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  urgentDot: {
    // Matching HTML: w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#dc2626', // bg-red-600
  },
  reminderMetaText: {
    // Matching HTML: font-mono text-xs text-gray-500
    fontSize: 12,
    color: '#6b7280', // text-gray-500
    fontFamily: 'monospace',
  },
  reminderMetaTextCompleted: {
    textDecorationLine: 'line-through',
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
    fontWeight: '600',
    marginBottom: 8,
    color: '#111827',
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    color: '#6b7280',
  },
  // Bottom gradient
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 128, // h-32
    zIndex: 20,
  },
});
