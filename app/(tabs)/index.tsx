import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddButton } from '../../components/AddButton';
import { DockBar, DockCategory } from '../../components/DockBar';
import { AnchorPosition, FilterDropdown } from '../../components/FilterDropdown';
import { EditReminderSheet } from '../../components/EditReminderSheet';
import { ReminderCard } from '../../components/ReminderCard';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder, Tag } from '../../components/ReminderItem';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { useAddReminder } from '../../hooks/useAddReminder';
import { useDockSettings } from '../../hooks/useDockSettings';
import { useReminders } from '../../hooks/useReminders';
import { useTags } from '../../hooks/useTags';

// Title mapping for categories
const CATEGORY_TITLES: Record<DockCategory, string> = {
  all: 'All Reminders',
  today: "Today's Plan",
  scheduled: 'Scheduled',
  recurring: 'Recurring',
  completed: 'Completed',
};

// Category items for the FilterDropdown
const FILTER_CATEGORIES: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'all', label: 'All', icon: 'grid-outline' },
  { id: 'today', label: 'Today', icon: 'sunny-outline' },
  { id: 'scheduled', label: 'Scheduled', icon: 'calendar-outline' },
  { id: 'recurring', label: 'Recurring', icon: 'repeat-outline' },
  { id: 'completed', label: 'Completed', icon: 'checkmark-circle-outline' },
];

export default function RemindersScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const { openAddSheet, isAddingReminder } = useAddReminder();
  const { reminders, toggleCompletion, deleteReminder, updateReminder } = useReminders();
  const { tags } = useTags();
  const { showTagsInDock } = useDockSettings();

  // Dock state
  const [activeCategory, setActiveCategory] = useState<DockCategory | null>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Filter dropdown state
  const filterButtonRef = useRef<View>(null);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [filterAnchor, setFilterAnchor] = useState<AnchorPosition>({ x: 0, y: 0, width: 0, height: 0 });

  // Detail/Edit state
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);

  // Category change handler - clears tags
  const handleCategoryChange = useCallback((category: DockCategory) => {
    setActiveCategory(category);
    setSelectedTagIds([]); // Clear tags when selecting a category
  }, []);

  const handleFilterPress = useCallback(() => {
    filterButtonRef.current?.measureInWindow((x, y, width, height) => {
      setFilterAnchor({ x, y, width, height });
      setShowFilterDropdown(true);
    });
  }, []);

  // Tag toggle handler - clears category (filters from ALL reminders)
  const handleTagToggle = useCallback((tagId: string) => {
    setActiveCategory(null); // Clear category
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }, []);

  const handleClearTags = useCallback(() => {
    setSelectedTagIds([]);
    setActiveCategory('all');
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    // Reminders hook handles refetch automatically via Convex
    // Small delay for visual feedback
    await new Promise(resolve => setTimeout(resolve, 800));
    setRefreshing(false);
  }, []);

  // Contextual empty state content
  const emptyStateContent = useMemo(() => {
    const states: Record<DockCategory, { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string }> = {
      all: {
        icon: 'checkbox-outline',
        title: 'No Reminders',
        subtitle: 'Tap the + button to add your first reminder',
      },
      today: {
        icon: 'sunny',
        title: 'Your day is clear!',
        subtitle: 'No reminders scheduled for today',
      },
      scheduled: {
        icon: 'calendar-outline',
        title: 'No Upcoming Reminders',
        subtitle: 'Schedule a reminder to see it here',
      },
      recurring: {
        icon: 'repeat',
        title: 'No Recurring Tasks',
        subtitle: 'Set up repeating reminders for regular tasks',
      },
      completed: {
        icon: 'checkmark-done-circle-outline',
        title: 'Nothing Completed Yet',
        subtitle: 'Complete some reminders to see them here',
      },
    };

    // If filtering by tags
    if (selectedTagIds.length > 0) {
      return {
        icon: 'pricetag-outline' as keyof typeof Ionicons.glyphMap,
        title: 'No Tagged Reminders',
        subtitle: 'No reminders match the selected tags',
      };
    }

    return states[activeCategory || 'all'];
  }, [activeCategory, selectedTagIds]);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconContainer, {
        backgroundColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
      }]}>
        <Ionicons name={emptyStateContent.icon} size={48} color={colors.textTertiary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{emptyStateContent.title}</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        {emptyStateContent.subtitle}
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Fixed header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <HapticTouchable
            style={styles.settingsButton}
            onPress={() => router.push('/(tabs)/do-later')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open Do Later list"
          >
            <Ionicons name="bookmark-outline" size={20} color={colors.textSecondary} />
          </HapticTouchable>
          <HapticTouchable
            style={styles.settingsButton}
            onPress={handleSettingsPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
          >
            <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
          </HapticTouchable>
        </View>

        <View style={styles.headerTitleRow}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            {title}
          </Text>
          <View ref={filterButtonRef} collapsable={false} style={{ flexShrink: 0 }}>
            <HapticTouchable
              style={[styles.filterButton, {
                borderColor: !showTagsInDock && selectedTagIds.length > 0 ? colors.tint : colors.border,
                backgroundColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.5)',
              }]}
              activeOpacity={0.7}
              onPress={handleFilterPress}
              accessibilityRole="button"
              accessibilityLabel="Open filters"
              accessibilityHint="Opens reminder filtering options"
            >
              <Text style={[styles.filterButtonText, {
                color: !showTagsInDock && selectedTagIds.length > 0 ? colors.tint : colors.textSecondary,
              }]}>
                {!showTagsInDock && selectedTagIds.length > 0
                  ? `Filter (${selectedTagIds.length})`
                  : 'Filter'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={12}
                color={!showTagsInDock && selectedTagIds.length > 0 ? colors.tint : colors.textSecondary}
              />
            </HapticTouchable>
          </View>
        </View>
      </View>

      {filteredReminders.length === 0 ? (
        <View style={[styles.listContent, styles.emptyListContent]}>
          {renderEmptyState()}
        </View>
      ) : (
        <FlatList
          data={filteredReminders}
          keyExtractor={(item) => item._id}
          renderItem={({ item, index }) => (
            <ReminderCard
              reminder={item}
              onToggleComplete={handleToggleComplete}
              onPress={handlePressReminder}
              onDelete={handleDelete}
              index={index}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.tint}
              colors={[colors.tint]}
            />
          }
        />
      )}

      {/* Bottom Gradient Fade */}
      <LinearGradient
        colors={['transparent', colors.background]}
        style={styles.bottomGradient}
        pointerEvents="none"
      />

      {/* Add Button (FAB) */}
      <AddButton onPress={openAddSheet} isActive={isAddingReminder} />

      {/* Dock Bar */}
      <DockBar
        activeCategory={activeCategory}
        selectedTags={selectedTagIds}
        tags={tags}
        onCategoryChange={handleCategoryChange}
        onTagToggle={handleTagToggle}
        showTags={showTagsInDock}
      />

      {/* Filter Dropdown */}
      {showTagsInDock ? (
        <FilterDropdown
          visible={showFilterDropdown}
          onClose={() => setShowFilterDropdown(false)}
          anchorPosition={filterAnchor}
          mode="category"
          categories={FILTER_CATEGORIES}
          activeCategory={activeCategory}
          onCategorySelect={(id) => handleCategoryChange(id as DockCategory)}
        />
      ) : (
        <FilterDropdown
          visible={showFilterDropdown}
          onClose={() => setShowFilterDropdown(false)}
          anchorPosition={filterAnchor}
          mode="tag"
          tags={tags}
          selectedTagIds={selectedTagIds}
          onTagToggle={handleTagToggle}
          onClearTags={handleClearTags}
        />
      )}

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
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  settingsButton: {
    padding: 8,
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
    flex: 1,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderRadius: 8,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // List styles
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 200, // Extra padding for dock + FAB
  },
  emptyListContent: {
    flex: 1,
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
