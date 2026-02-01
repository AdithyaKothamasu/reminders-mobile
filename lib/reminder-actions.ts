/**
 * Shared reminder action handlers
 * Used by both useReminders hook and notification actions to avoid code duplication
 */

import { RecurrenceConfig } from '../types/recurrence';
import { Id } from './api';
import {
    cancelReminderNotifications,
    scheduleReminderNotification,
} from './notifications';
import { updateSyncMetadata } from './offline-sync';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export interface ReminderData {
    _id: Id<'reminders'>;
    title: string;
    notes?: string;
    dueAt?: number;
    priority: PriorityLevel;
    recurrence?: RecurrenceConfig;
    listId?: Id<'lists'>;
    isCompleted: boolean;
    clientId: string;
}

export interface CompletionResult {
    status: 'completed' | 'rescheduled' | 'recurrence_ended';
    nextDueAt: number | null;
}

/**
 * Schedule a notification for a reminder if it has a future due date
 */
export async function scheduleNotificationIfNeeded(
    clientId: string,
    title: string,
    dueAt?: number,
    notes?: string,
    priority: PriorityLevel = 'low',
    isRecurring: boolean = false
): Promise<void> {
    console.log('📅 scheduleNotificationIfNeeded:', { clientId, title, dueAt, now: Date.now(), isFuture: dueAt && dueAt > Date.now() });
    if (dueAt && dueAt > Date.now()) {
        console.log('📅 Scheduling notification for:', new Date(dueAt).toLocaleString());
        await scheduleReminderNotification(clientId, title, new Date(dueAt), notes, priority, isRecurring);
    } else {
        console.log('📅 Not scheduling - dueAt is in the past or undefined');
    }
}

/**
 * Complete a reminder - handles both recurring and non-recurring reminders
 * 
 * @param reminder - The reminder data
 * @param updateMutation - The update mutation function
 * @param completeRecurringMutation - The completeRecurring mutation function
 * @returns The reminder ID
 */
export async function completeReminder(
    reminder: ReminderData,
    updateMutation: (args: any) => Promise<any>,
    completeRecurringMutation: (args: { id: Id<'reminders'> }) => Promise<CompletionResult>
): Promise<Id<'reminders'>> {
    const syncMetadata = updateSyncMetadata(reminder._id);

    // Cancel current notification
    await cancelReminderNotifications(reminder.clientId);

    // If this is a recurring reminder, use the dedicated mutation
    if (reminder.recurrence) {
        const result = await completeRecurringMutation({ id: reminder._id });

        // If rescheduled, schedule notification for next occurrence
        if (result.status === 'rescheduled' && result.nextDueAt) {
            await scheduleNotificationIfNeeded(
                reminder.clientId,
                reminder.title,
                result.nextDueAt,
                reminder.notes,
                reminder.priority,
                true // still recurring
            );
            console.log('✅ Recurring reminder completed and rescheduled to:', new Date(result.nextDueAt).toLocaleString());
        } else {
            console.log('✅ Recurring reminder completed, recurrence ended');
        }

        return reminder._id;
    }

    // Non-recurring: use standard update
    await updateMutation({
        id: reminder._id,
        title: reminder.title,
        notes: reminder.notes,
        dueAt: reminder.dueAt,
        priority: reminder.priority,
        recurrence: reminder.recurrence,
        listId: reminder.listId,
        isCompleted: true,
        completedAt: Date.now(),
        clientId: reminder.clientId,
        ...syncMetadata,
    });

    console.log('✅ Reminder marked complete');
    return reminder._id;
}

/**
 * Uncomplete a reminder and reschedule notification if needed
 */
export async function uncompleteReminder(
    reminder: ReminderData,
    updateMutation: (args: any) => Promise<any>
): Promise<Id<'reminders'>> {
    const syncMetadata = updateSyncMetadata(reminder._id);

    // Reschedule notification if due date is in the future
    if (reminder.dueAt) {
        await scheduleNotificationIfNeeded(
            reminder.clientId,
            reminder.title,
            reminder.dueAt,
            reminder.notes,
            reminder.priority,
            !!reminder.recurrence
        );
    }

    await updateMutation({
        id: reminder._id,
        title: reminder.title,
        notes: reminder.notes,
        dueAt: reminder.dueAt,
        priority: reminder.priority,
        recurrence: reminder.recurrence,
        listId: reminder.listId,
        isCompleted: false,
        completedAt: undefined,
        clientId: reminder.clientId,
        ...syncMetadata,
    });

    console.log('↩️ Reminder uncompleted');
    return reminder._id;
}
