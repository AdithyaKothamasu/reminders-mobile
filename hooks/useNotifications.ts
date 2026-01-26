import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import {
    cancelReminderNotifications,
    getExpoPushToken,
    requestNotificationPermissions,
    scheduleReminderNotification,
    setBadgeCount,
} from '../lib/notifications';

/**
 * Hook for managing notifications
 */

export interface NotificationData {
    reminderId: string;
    title: string;
    notes?: string;
    type: 'reminder';
}

export function useNotifications() {
    const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
    const [hasPermission, setHasPermission] = useState(false);
    const [notification, setNotification] = useState<Notifications.Notification | null>(null);

    // Initialize notifications on mount
    useEffect(() => {
        async function initialize() {
            const granted = await requestNotificationPermissions();
            setHasPermission(granted);

            if (granted) {
                const token = await getExpoPushToken();
                setExpoPushToken(token);
            }
        }

        initialize();

        // Listen for notifications received while app is foregrounded
        const notificationListener = Notifications.addNotificationReceivedListener((notification) => {
            setNotification(notification);
        });

        // Listen for user interaction with notifications
        const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
            const data = response.notification.request.content.data as NotificationData;
            // Handle notification tap - the data is available for custom handling
            setNotification(response.notification);
        });

        return () => {
            Notifications.removeNotificationSubscription(notificationListener);
            Notifications.removeNotificationSubscription(responseListener);
        };
    }, []);

    const scheduleNotification = useCallback(
        async (reminderId: string, title: string, dueAt: Date, notes?: string) => {
            if (!hasPermission) {
                console.warn('No notification permission');
                return null;
            }

            return await scheduleReminderNotification(reminderId, title, dueAt, notes);
        },
        [hasPermission]
    );

    const cancelNotifications = useCallback(async (reminderId: string) => {
        await cancelReminderNotifications(reminderId);
    }, []);

    const updateBadgeCount = useCallback(async (count: number) => {
        await setBadgeCount(count);
    }, []);

    return {
        expoPushToken,
        hasPermission,
        notification,
        scheduleNotification,
        cancelNotifications,
        updateBadgeCount,
    };
}
