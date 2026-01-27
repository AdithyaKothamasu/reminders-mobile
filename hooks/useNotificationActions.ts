import { useMutation, useQuery } from 'convex/react';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { api, Id } from '../lib/api';
import {
    cancelReminderNotifications,
    NOTIFICATION_ACTIONS,
    scheduleSnoozeNotification,
} from '../lib/notifications';
import { getTimezone } from '../utils/date';

/**
 * Hook to handle notification action responses (Complete, Snooze)
 * Must be used within ConvexAuthProvider context
 */
export function useNotificationActions() {
    const updateMutation = useMutation(api.reminders.update);
    const reminders = useQuery(api.reminders.getByUser);

    // Use ref to access latest reminders in the callback without re-subscribing
    const remindersRef = useRef(reminders);
    remindersRef.current = reminders;

    useEffect(() => {
        // Listen for notification responses (when user taps an action)
        const subscription = Notifications.addNotificationResponseReceivedListener(
            async (response) => {
                const actionIdentifier = response.actionIdentifier;
                const data = response.notification.request.content.data;

                // Skip if this is just a default tap (no specific action)
                if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
                    console.log('🔔 Notification tapped (opening app)');
                    return;
                }

                // This is the clientId stored in notification
                const clientId = data?.reminderId as string | undefined;
                const title = data?.title as string | undefined;
                const notes = data?.notes as string | undefined;

                if (!clientId) {
                    console.warn('🔔 No reminderId (clientId) in notification data');
                    return;
                }

                console.log('🔔 Notification action:', actionIdentifier, 'for clientId:', clientId);

                // Look up the actual reminder by clientId to get the Convex _id
                const currentReminders = remindersRef.current;
                const reminder = currentReminders?.find((r: any) => r.clientId === clientId);

                if (!reminder && actionIdentifier === NOTIFICATION_ACTIONS.MARK_COMPLETE) {
                    console.warn('🔔 Could not find reminder with clientId:', clientId);
                    return;
                }

                try {
                    switch (actionIdentifier) {
                        case NOTIFICATION_ACTIONS.MARK_COMPLETE:
                            if (!reminder) return;
                            // Use the actual Convex _id for the mutation
                            await updateMutation({
                                id: reminder._id as Id<'reminders'>,
                                clientId: reminder.clientId,
                                title: reminder.title,
                                isCompleted: true,
                                completedAt: Date.now(),
                                priority: reminder.priority || 'low',
                                isRecurring: reminder.isRecurring || false,
                                updatedAt: Date.now(),
                                timezone: getTimezone(),
                                notes: reminder.notes,
                                dueAt: reminder.dueAt,
                            });
                            // Cancel any other pending notifications for this reminder
                            await cancelReminderNotifications(clientId);
                            console.log('✅ Reminder marked complete via notification');
                            break;

                        case NOTIFICATION_ACTIONS.SNOOZE_5:
                            await cancelReminderNotifications(clientId);
                            await scheduleSnoozeNotification(clientId, title || 'Reminder', 5, notes);
                            console.log('💤 Reminder snoozed for 5 minutes');
                            break;

                        case NOTIFICATION_ACTIONS.SNOOZE_15:
                            await cancelReminderNotifications(clientId);
                            await scheduleSnoozeNotification(clientId, title || 'Reminder', 15, notes);
                            console.log('💤 Reminder snoozed for 15 minutes');
                            break;

                        case NOTIFICATION_ACTIONS.SNOOZE_60:
                            await cancelReminderNotifications(clientId);
                            await scheduleSnoozeNotification(clientId, title || 'Reminder', 60, notes);
                            console.log('💤 Reminder snoozed for 1 hour');
                            break;

                        default:
                            console.log('🔔 Unknown action:', actionIdentifier);
                    }
                } catch (error) {
                    console.error('🔔 Error handling notification action:', error);
                }
            }
        );

        return () => {
            subscription.remove();
        };
    }, [updateMutation]);
}

