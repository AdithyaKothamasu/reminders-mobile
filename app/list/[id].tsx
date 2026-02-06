import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationModal } from '../../components/NotificationModal';
import { ReminderDetailSheet } from '../../components/ReminderDetailSheet';
import { Reminder } from '../../components/ReminderItem';
import { SnoozeSheet } from '../../components/SnoozeSheet';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { Colors, ListColorKey, ListColors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { useList } from '../../hooks/useLists';
import { useNotifications } from '../../hooks/useNotifications';
import { useReminders, useSmartList } from '../../hooks/useReminders';
import { Id } from '../../lib/api';
import { haptics } from '../../utils/haptics';

// Timeline-style reminder item
function TimelineReminderItem({
    reminder,
    listColor,
    onToggleComplete,
    onPress,
}: {
    reminder: Reminder;
    listColor: string;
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
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isCompleted }}
                accessibilityLabel={`Mark ${reminder.title} as ${isCompleted ? 'incomplete' : 'complete'}`}
                accessibilityHint={isCompleted ? 'Marks reminder as incomplete' : 'Marks reminder as complete'}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
                <View style={[
                    styles.checkbox,
                    { borderColor: listColor },
                    isCompleted && [styles.checkboxCompleted, { backgroundColor: listColor, borderColor: listColor }],
                ]}>
                    {isCompleted && (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    )}
                </View>
            </HapticTouchable>

            {/* Content */}
            <View style={styles.reminderContent}>
                <Text
                    style={[
                        styles.reminderTitle,
                        isCompleted && styles.reminderTitleCompleted,
                    ]}
                    numberOfLines={1}
                >
                    {reminder.title}
                </Text>

                {/* Meta info */}
                {(dueTimeText || reminder.notes) && (
                    <View style={styles.reminderMeta}>
                        <Text
                            style={[
                                styles.reminderMetaText,
                                isCompleted && styles.reminderMetaTextCompleted,
                            ]}
                            numberOfLines={1}
                        >
                            {dueTimeText || reminder.notes}
                        </Text>
                    </View>
                )}
            </View>
        </HapticTouchable>
    );
}

export default function ListDetailsScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { id, type } = useLocalSearchParams<{ id: string; type: string }>();

    const isSmartList = !!type;
    const listId = !isSmartList ? (id as Id<'lists'>) : undefined;

    // Data hooks
    const list = useList(listId!);
    const {
        reminders: listReminders,
        createReminder,
        toggleCompletion,
        deleteReminder
    } = useReminders(listId);

    const smartReminders = useSmartList(type as any);
    const reminders = isSmartList ? smartReminders : listReminders;

    const { notification } = useNotifications();

    // State
    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null);
    const [activeNotification, setActiveNotification] = useState<any>(null);
    const [showSnoozeSheet, setShowSnoozeSheet] = useState(false);
    const [newReminderTitle, setNewReminderTitle] = useState('');

    // Derived state
    const listColor = isSmartList
        ? (type === 'Today' ? '#3b82f6' : '#6b7280')
        : (list?.color ? ListColors[list.color as ListColorKey] : '#3b82f6');

    const listName = isSmartList ? type : list?.name;

    // Filter active reminders
    const activeReminders = reminders?.filter((r: Reminder) => !r.isCompleted) || [];

    // Handlers
    const handleCreateReminder = useCallback(async () => {
        if (!newReminderTitle.trim()) return;
        haptics.light();
        await createReminder({
            title: newReminderTitle.trim(),
            listId,
            priority: 'low',
        });
        setNewReminderTitle('');
    }, [createReminder, listId, newReminderTitle]);

    const handleToggleComplete = useCallback((reminder: Reminder) => {
        haptics.light();
        toggleCompletion(reminder._id as Id<'reminders'>, {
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

    const handleReminderPress = useCallback((reminder: Reminder) => {
        setSelectedReminder(reminder);
    }, []);

    // Notification handling
    useEffect(() => {
        if (notification) {
            setActiveNotification(notification.request.content.data);
        }
    }, [notification]);

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <View style={[styles.emptyIconContainer, { backgroundColor: `${listColor}15` }]}>
                <Ionicons name="list-outline" size={48} color={listColor} />
            </View>
            <Text style={styles.emptyTitle}>No Reminders</Text>
            <Text style={styles.emptySubtitle}>
                Add your first reminder to this list
            </Text>
        </View>
    );

    const renderTimelineItem = useCallback(
        ({ item }: { item: Reminder }) => (
            <TimelineReminderItem
                reminder={item}
                listColor={listColor}
                onToggleComplete={handleToggleComplete}
                onPress={handleReminderPress}
            />
        ),
        [handleReminderPress, handleToggleComplete, listColor]
    );

    const reminderKeyExtractor = useCallback((item: Reminder) => item._id, []);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <HapticTouchable
                    style={styles.backButton}
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                >
                    <Ionicons name="chevron-back" size={24} color={listColor} />
                    <Text style={[styles.backButtonText, { color: listColor }]}>Back</Text>
                </HapticTouchable>

                <View style={styles.headerTitleRow}>
                    <View style={[styles.listIcon, { backgroundColor: listColor }]}>
                        <Ionicons name="list" size={16} color="#FFFFFF" />
                    </View>
                    <Text style={styles.title}>{listName}</Text>
                </View>

                <Text style={styles.subtitle}>
                    {activeReminders.length} {activeReminders.length === 1 ? 'reminder' : 'reminders'}
                </Text>
            </View>

            {/* Timeline line */}
            <View style={styles.timelineLine} />

            {/* Reminders List */}
            <FlatList
                data={activeReminders}
                keyExtractor={reminderKeyExtractor}
                renderItem={renderTimelineItem}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                windowSize={7}
                removeClippedSubviews
                contentContainerStyle={[
                    styles.listContent,
                    activeReminders.length === 0 && styles.emptyListContent,
                ]}
                ListEmptyComponent={renderEmptyState}
            />

            {/* Bottom Gradient */}
            <LinearGradient
                colors={colorScheme === 'dark'
                    ? ['transparent', 'rgba(0,0,0,0.82)', '#000000']
                    : ['transparent', 'rgba(242,242,247,0.82)', '#F2F2F7']}
                style={styles.bottomGradient}
                pointerEvents="none"
            />

            {/* Quick Add Bar */}
            <View style={styles.quickAddContainer}>
                <View style={styles.quickAddCard}>
                    <HapticTouchable
                        style={[
                            styles.addIcon,
                            { backgroundColor: listColor },
                            !newReminderTitle.trim() && { opacity: 0.5 },
                        ]}
                        onPress={handleCreateReminder}
                        disabled={!newReminderTitle.trim()}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Add reminder"
                        accessibilityHint="Adds reminder using entered title"
                    >
                        <Ionicons name="add" size={20} color="#FFFFFF" />
                    </HapticTouchable>
                    <TextInput
                        style={styles.quickAddInput}
                        placeholder="Add a reminder..."
                        placeholderTextColor="#9ca3af"
                        value={newReminderTitle}
                        onChangeText={setNewReminderTitle}
                        onSubmitEditing={handleCreateReminder}
                        returnKeyType="done"
                    />
                    {newReminderTitle.trim() && (
                        <HapticTouchable
                            style={styles.submitButton}
                            onPress={handleCreateReminder}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.submitButtonText, { color: listColor }]}>Add</Text>
                        </HapticTouchable>
                    )}
                </View>
            </View>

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
                        deleteReminder(selectedReminder._id as Id<'reminders'>);
                        setSelectedReminder(null);
                    }
                }}
            />

            {/* Notification Modal */}
            <NotificationModal
                visible={!!activeNotification}
                data={activeNotification}
                onComplete={() => {
                    if (activeNotification?.reminderId) {
                        const r = reminders?.find((rem: Reminder) => rem._id === activeNotification.reminderId);
                        if (r) {
                            toggleCompletion(activeNotification.reminderId, {
                                title: r.title,
                                notes: r.notes,
                                dueAt: r.dueAt,
                                priority: r.priority || 'low',
                                recurrence: r.recurrence,
                                listId: r.listId,
                                isCompleted: r.isCompleted,
                                clientId: r.clientId || r._id,
                            });
                        }
                        setActiveNotification(null);
                    }
                }}
                onSnooze={() => setShowSnoozeSheet(true)}
                onReschedule={() => {
                    setActiveNotification(null);
                }}
                onViewDetails={() => {
                    if (activeNotification?.reminderId) {
                        const reminder = reminders?.find((r: any) => r._id === activeNotification.reminderId);
                        if (reminder) setSelectedReminder(reminder);
                        setActiveNotification(null);
                    }
                }}
                onDismiss={() => setActiveNotification(null)}
            />

            {/* Snooze Sheet */}
            <SnoozeSheet
                visible={showSnoozeSheet}
                onSelect={() => {
                    setShowSnoozeSheet(false);
                    setActiveNotification(null);
                }}
                onCustom={() => { }}
                onClose={() => setShowSnoozeSheet(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    // Header
    header: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 16,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: -8,
        marginBottom: 16,
    },
    backButtonText: {
        fontSize: 17,
        fontWeight: '500',
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    listIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
        letterSpacing: -0.5,
        color: '#111827',
    },
    subtitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#6b7280',
        marginTop: 4,
        marginLeft: 44,
    },
    // Timeline
    timelineLine: {
        position: 'absolute',
        left: 34,
        top: 160,
        bottom: 0,
        width: 1,
        backgroundColor: '#e5e7eb',
        zIndex: -1,
    },
    // List
    listContent: {
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 140,
    },
    emptyListContent: {
        flex: 1,
    },
    // Reminder Item
    reminderItem: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 32,
        alignItems: 'flex-start',
    },
    reminderItemCompleted: {
        opacity: 0.4,
    },
    checkboxContainer: {
        zIndex: 10,
    },
    checkbox: {
        width: 20,
        height: 20,
        marginTop: 6,
        borderRadius: 10,
        borderWidth: 2,
        backgroundColor: '#f2f2f2',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxCompleted: {},
    reminderContent: {
        flex: 1,
        paddingTop: 2,
    },
    reminderTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        lineHeight: 22,
    },
    reminderTitleCompleted: {
        textDecorationLine: 'line-through',
        color: '#6b7280',
    },
    reminderMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    reminderMetaText: {
        fontSize: 12,
        color: '#6b7280',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    reminderMetaTextCompleted: {
        textDecorationLine: 'line-through',
    },
    // Empty State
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
    // Bottom Gradient
    bottomGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 120,
        zIndex: 20,
    },
    // Quick Add
    quickAddContainer: {
        position: 'absolute',
        bottom: 24,
        left: 16,
        right: 16,
        zIndex: 30,
    },
    quickAddCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.95)' : '#FFFFFF',
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 12,
        gap: 12,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.1,
                shadowRadius: 24,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    addIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickAddInput: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        color: '#111827',
        paddingVertical: 8,
    },
    submitButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
});
