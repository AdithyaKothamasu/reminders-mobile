import { useMutation, useQuery } from 'convex/react';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { api, Id } from '../lib/api';
import {
    cancelReminderNotifications,
    NOTIFICATION_ACTIONS,
    scheduleSnoozeNotification,
} from '../lib/notifications';
import { completeReminder, ReminderData } from '../lib/reminder-actions';
import { calculateSnoozeMinutes } from '../lib/snooze-settings';

/**
 * Parse snooze minutes from action identifier
 * Handles formats: snooze_5, snooze_15, snooze_60, snooze_tomorrow, snooze_morning
 */
function parseSnoozeAction(actionId: string): number | null {
    if (!actionId.startsWith('snooze_')) return null;

    const suffix = actionId.replace('snooze_', '');

    // Handle special cases
    if (suffix === 'tomorrow') return -1;
    if (suffix === 'morning') return -2;

    // Parse numeric minutes
    const minutes = parseInt(suffix, 10);
    return isNaN(minutes) ? null : minutes;
}

/**
 * Hook to handle notification action responses (Complete, Snooze)
 * Must be used within ConvexAuthProvider context
 */
export function useNotificationActions() {
    const updateMutation = useMutation(api.reminders.update);
    const completeRecurringMutation = useMutation(api.reminders.completeRecurring);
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

                try {
                    // Handle Mark Complete action
                    if (actionIdentifier === NOTIFICATION_ACTIONS.MARK_COMPLETE) {
                        if (!reminder) {
                            console.warn('🔔 Could not find reminder with clientId:', clientId);
                            return;
                        }

                        // Use shared completeReminder function
                        const reminderData: ReminderData = {
                            _id: reminder._id as Id<'reminders'>,
                            title: reminder.title,
                            notes: reminder.notes,
                            dueAt: reminder.dueAt,
                            priority: reminder.priority || 'low',
                            recurrence: reminder.recurrence,
                            listId: reminder.listId,
                            isCompleted: reminder.isCompleted,
                            clientId: reminder.clientId,
                        };

                        await completeReminder(reminderData, updateMutation, completeRecurringMutation);
                        console.log('✅ Reminder completed via notification action');
                        return;
                    }

                    // Handle dynamic snooze actions
                    const snoozeMinutes = parseSnoozeAction(actionIdentifier);
                    if (snoozeMinutes !== null) {
                        await cancelReminderNotifications(clientId);

                        // Calculate actual minutes for special snooze types (-1 = tomorrow, -2 = morning)
                        const actualMinutes = calculateSnoozeMinutes(snoozeMinutes);

                        await scheduleSnoozeNotification(clientId, title || 'Reminder', actualMinutes, notes);
                        console.log(`💤 Reminder snoozed for ${actualMinutes} minutes`);
                        return;
                    }

                    console.log('🔔 Unknown action:', actionIdentifier);
                } catch (error) {
                    console.error('🔔 Error handling notification action:', error);
                }
            }
        );

        return () => {
            subscription.remove();
        };
    }, [updateMutation, completeRecurringMutation]);
}
