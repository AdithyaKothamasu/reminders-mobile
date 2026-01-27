import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Notification management for reminders
 * Includes interactive actions for Mark Complete and Snooze
 */

// Notification action identifiers
export const NOTIFICATION_ACTIONS = {
    MARK_COMPLETE: 'mark_complete',
    SNOOZE_5: 'snooze_5',
    SNOOZE_15: 'snooze_15',
    SNOOZE_60: 'snooze_60',
} as const;

// Category identifier for reminder notifications
export const REMINDER_CATEGORY_ID = 'reminder';

// Configure how notifications behave when app is foregrounded
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

/**
 * Set up notification categories with interactive actions
 */
export async function setupNotificationCategories(): Promise<void> {
    await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY_ID, [
        {
            identifier: NOTIFICATION_ACTIONS.MARK_COMPLETE,
            buttonTitle: '✓ Complete',
            options: {
                opensAppToForeground: false,
            },
        },
        {
            identifier: NOTIFICATION_ACTIONS.SNOOZE_5,
            buttonTitle: '5 min',
            options: {
                opensAppToForeground: false,
            },
        },
        {
            identifier: NOTIFICATION_ACTIONS.SNOOZE_15,
            buttonTitle: '15 min',
            options: {
                opensAppToForeground: false,
            },
        },
        {
            identifier: NOTIFICATION_ACTIONS.SNOOZE_60,
            buttonTitle: '1 hour',
            options: {
                opensAppToForeground: false,
            },
        },
    ]);
}

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
    if (!Device.isDevice) {
        console.warn('Notifications only work on physical devices');
        return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.warn('Failed to get push notification permissions');
        return false;
    }

    // On Android, create a notification channel
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('reminders', {
            name: 'Reminders',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#007AFF',
            sound: 'default',
        });
    }

    // Set up notification categories for interactive actions
    await setupNotificationCategories();

    return true;
}

/**
 * Get Expo push token for remote notifications
 */
export async function getExpoPushToken(): Promise<string | null> {
    if (!Device.isDevice) {
        return null;
    }

    try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const token = await Notifications.getExpoPushTokenAsync({
            projectId,
        });
        return token.data;
    } catch (error) {
        console.error('Error getting push token:', error);
        return null;
    }
}

/**
 * Schedule a local notification for a reminder with interactive actions
 */
export async function scheduleReminderNotification(
    reminderId: string,
    title: string,
    dueAt: Date,
    notes?: string,
    priority: 'low' | 'medium' | 'high' | 'urgent' = 'low',
    isRecurring: boolean = false
): Promise<string | null> {
    try {
        const triggerTime = dueAt.getTime();
        const now = Date.now();

        // Don't schedule notifications in the past
        if (triggerTime <= now) {
            return null;
        }

        // Calculate seconds until notification
        const seconds = Math.floor((triggerTime - now) / 1000);

        const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
                title: 'Reminder',
                body: title,
                data: {
                    reminderId,
                    title,
                    notes,
                    type: 'reminder',
                    dueAt: triggerTime,
                    priority,
                    isRecurring,
                },
                sound: 'default',
                badge: 1,
                categoryIdentifier: REMINDER_CATEGORY_ID,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: seconds,
            },
        });

        return notificationId;
    } catch (error) {
        console.error('Error scheduling notification:', error);
        return null;
    }
}

/**
 * Schedule a snooze notification
 */
export async function scheduleSnoozeNotification(
    reminderId: string,
    title: string,
    snoozeMinutes: number,
    notes?: string
): Promise<string | null> {
    try {
        const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
                title: 'Reminder (Snoozed)',
                body: title,
                data: {
                    reminderId,
                    title,
                    notes,
                    type: 'reminder',
                    dueAt: Date.now() + snoozeMinutes * 60 * 1000,
                },
                sound: 'default',
                badge: 1,
                categoryIdentifier: REMINDER_CATEGORY_ID,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: snoozeMinutes * 60,
            },
        });

        return notificationId;
    } catch (error) {
        console.error('Error scheduling snooze notification:', error);
        return null;
    }
}

/**
 * Cancel a scheduled notification
 */
export async function cancelNotification(notificationId: string): Promise<void> {
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
        console.error('Error canceling notification:', error);
    }
}

/**
 * Cancel all notifications for a specific reminder
 */
export async function cancelReminderNotifications(reminderId: string): Promise<void> {
    try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();

        const toCancel = scheduled
            .filter((n) => n.content.data?.reminderId === reminderId)
            .map((n) => n.identifier);

        await Promise.all(toCancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
    } catch (error) {
        console.error('Error canceling reminder notifications:', error);
    }
}

/**
 * Update badge count
 */
export async function setBadgeCount(count: number): Promise<void> {
    try {
        await Notifications.setBadgeCountAsync(count);
    } catch (error) {
        console.error('Error setting badge count:', error);
    }
}

/**
 * Clear all badges
 */
export async function clearBadge(): Promise<void> {
    await setBadgeCount(0);
}

/**
 * Get all scheduled notifications
 */
export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
}

