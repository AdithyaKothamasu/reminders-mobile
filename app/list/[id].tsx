import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationModal } from '../../components/NotificationModal';
import { QuickAddBar } from '../../components/QuickAddBar';
import { ReminderDetail } from '../../components/ReminderDetail';
import { ReminderItem } from '../../components/ReminderItem';
import { SnoozeSheet } from '../../components/SnoozeSheet';
import { Colors, ListColorKey, ListColors } from '../../constants/Colors';
import { useList } from '../../hooks/useLists';
import { useNotifications } from '../../hooks/useNotifications';
import { useReminders, useSmartList } from '../../hooks/useReminders';
import { Id } from '../../lib/api';
// type Id<T> = string;

export default function ListDetailsScreen() {
    const { id, type } = useLocalSearchParams<{ id: string; type: string }>();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const isSmartList = !!type;
    const listId = !isSmartList ? (id as Id<'lists'>) : undefined;

    // Data hooks
    const list = useList(listId!); // Only runs if listId is present
    const {
        reminders: listReminders,
        createReminder,
        updateReminder,
        toggleCompletion,
        deleteReminder
    } = useReminders(listId);

    const smartReminders = useSmartList(type as any);
    const reminders = isSmartList ? smartReminders : listReminders;

    const {
        notification,
        scheduleNotification,
        cancelNotifications
    } = useNotifications();

    // State
    const [selectedReminderId, setSelectedReminderId] = useState<string | null>(null);
    const [isDetailVisible, setIsDetailVisible] = useState(false);
    const [activeNotification, setActiveNotification] = useState<any>(null);
    const [showSnoozeSheet, setShowSnoozeSheet] = useState(false);

    // Derived state
    const listColor = isSmartList
        ? (type === 'Today' ? colors.tint : ListColors.gray)
        : (list?.color ? ListColors[list.color as ListColorKey] : colors.tint);

    const listName = isSmartList ? type : list?.name;

    // Handlers
    const handleCreateReminder = async (title: string) => {
        await createReminder({
            title,
            listId,
            priority: 0,
        });
    };

    const handleReminderPress = (reminderId: string) => {
        setSelectedReminderId(reminderId);
        setIsDetailVisible(true);
    };

    const handleSaveDetail = async (data: any) => {
        if (data._id) {
            await updateReminder({
                id: data._id,
                title: data.title,
                notes: data.notes,
                dueAt: data.dueAt,
                priority: data.priority,
                listId: data.listId,
            });

            // Handle notification scheduling if due date changed
            if (data.dueAt) {
                await cancelNotifications(data._id);
                if (data.dueAt > Date.now()) {
                    await scheduleNotification(
                        data._id,
                        data.title,
                        new Date(data.dueAt),
                        data.notes
                    );
                }
            }
        } else {
            // Logic for new reminder from detail view (if supported)
        }
    };

    // Notification handling logic
    useEffect(() => {
        if (notification) {
            // Show custom modal instead of navigating
            setActiveNotification(notification.request.content.data);
        }
    }, [notification]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen
                options={{
                    headerShown: true,
                    headerTitle: '',
                    headerBackTitle: 'Lists',
                    headerTintColor: listColor,
                    headerRight: () => (
                        <TouchableOpacity>
                            <Ionicons name="ellipsis-horizontal-circle" size={24} color={listColor} />
                        </TouchableOpacity>
                    ),
                }}
            />

            <View style={styles.header}>
                <Text style={[styles.title, { color: listColor }]}>{listName}</Text>
            </View>

            <FlatList
                data={reminders}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                    <ReminderItem
                        reminder={{
                            ...item,
                            listColor: listColor,
                        }}
                        onToggleComplete={(id, status) => toggleCompletion(id as Id<'reminders'>, status)}
                        onPress={() => handleReminderPress(item._id)}
                        onDelete={(id) => deleteReminder(id as Id<'reminders'>)}
                        onTogglePriority={(id, pr) => updateReminder({ id: id as Id<'reminders'>, priority: pr })}
                    />
                )}
                contentContainerStyle={styles.listContent}
            />

            <QuickAddBar onAdd={handleCreateReminder} placeholder="New Reminder" />

            {selectedReminderId && (
                <ReminderDetail
                    visible={isDetailVisible}
                    reminder={reminders?.find((r: any) => r._id === selectedReminderId)}
                    onSave={handleSaveDetail}
                    onDelete={() => {
                        deleteReminder(selectedReminderId as Id<'reminders'>);
                        setIsDetailVisible(false);
                    }}
                    onClose={() => setIsDetailVisible(false)}
                />
            )}

            {/* Interactive Notification Components */}
            <NotificationModal
                visible={!!activeNotification}
                data={activeNotification}
                onComplete={() => {
                    if (activeNotification?.reminderId) {
                        toggleCompletion(activeNotification.reminderId, false); // Mark as done
                        setActiveNotification(null);
                    }
                }}
                onSnooze={() => setShowSnoozeSheet(true)}
                onReschedule={() => {
                    // Open date picker logic
                    setActiveNotification(null);
                }}
                onViewDetails={() => {
                    if (activeNotification?.reminderId) {
                        handleReminderPress(activeNotification.reminderId);
                        setActiveNotification(null);
                    }
                }}
                onDismiss={() => setActiveNotification(null)}
            />

            <SnoozeSheet
                visible={showSnoozeSheet}
                onSelect={(minutes) => {
                    // Reschedule notification logic
                    setShowSnoozeSheet(false);
                    setActiveNotification(null);
                }}
                onCustom={() => {
                    // Open custom picker
                }}
                onClose={() => setShowSnoozeSheet(false)}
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
        paddingBottom: 10,
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
    },
    listContent: {
        paddingBottom: 100,
    },
});
