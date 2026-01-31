import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { api, Id } from '../lib/api';
import {
    cancelReminderNotifications,
    scheduleReminderNotification,
} from '../lib/notifications';
import { createSyncMetadata, updateSyncMetadata } from '../lib/offline-sync';

/**
 * Hook for managing reminders with offline-first sync
 * Includes local notification scheduling for offline-first notifications
 */

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

import { RecurrenceConfig } from '../types/recurrence';

export interface CreateReminderInput {
    title: string;
    notes?: string;
    listId?: Id<'lists'>;
    dueAt?: number;
    priority?: PriorityLevel;
    isRecurring?: boolean;
    recurrence?: RecurrenceConfig;
}

export interface UpdateReminderInput {
    id: Id<'reminders'>;
    title?: string;
    notes?: string;
    listId?: Id<'lists'>;
    dueAt?: number;
    priority?: PriorityLevel;
    isCompleted?: boolean;
    isRecurring?: boolean;
    recurrence?: RecurrenceConfig;
}

/**
 * Schedule a notification for a reminder if it has a future due date
 */
async function scheduleNotificationIfNeeded(
    clientId: string,
    title: string,
    dueAt?: number,
    notes?: string,
    priority: 'low' | 'medium' | 'high' | 'urgent' = 'low',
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

export function useReminders(listId?: Id<'lists'>) {
    // Query reminders
    const reminders = useQuery(
        api.reminders.getByUser,
        listId ? { listId } : undefined
    );

    // Mutations
    const createMutation = useMutation(api.reminders.create);
    const updateMutation = useMutation(api.reminders.update);
    const deleteMutation = useMutation(api.reminders.deleteReminder);

    // Create a new reminder
    const createReminder = useCallback(
        async (input: CreateReminderInput) => {
            const metadata = createSyncMetadata();
            // Destructure to exclude isRecurring which backend doesn't accept
            const { isRecurring, ...inputWithoutIsRecurring } = input;

            // Schedule local notification if dueAt is set
            if (input.dueAt) {
                await scheduleNotificationIfNeeded(
                    metadata.clientId,
                    input.title,
                    input.dueAt,
                    input.notes,
                    input.priority ?? 'low',
                    !!input.recurrence
                );
            }

            return await createMutation({
                ...inputWithoutIsRecurring,
                ...metadata,
                priority: input.priority ?? 'low',
                recurrence: input.recurrence,
                isCompleted: false,
            });
        },
        [createMutation]
    );

    // Update an existing reminder
    const updateReminder = useCallback(
        async (input: UpdateReminderInput & { clientId?: string; title?: string }) => {
            // Destructure to exclude isRecurring which backend doesn't accept
            const { id, isRecurring, ...updates } = input;
            const syncMetadata = updateSyncMetadata(id);

            // Find the existing reminder to get clientId
            const existingReminder = reminders?.find((r: any) => r._id === id);
            const clientId = input.clientId || existingReminder?.clientId;

            if (clientId) {
                // Cancel existing notifications for this reminder
                console.log('📅 updateReminder: Cancelling existing notifications for:', clientId);
                await cancelReminderNotifications(clientId);

                // If dueAt is being updated and reminder is not completed, reschedule
                const newDueAt = updates.dueAt;
                const title = input.title || existingReminder?.title;
                const isCompleted = updates.isCompleted ?? existingReminder?.isCompleted;

                console.log('📅 updateReminder check:', { newDueAt, title, isCompleted, willSchedule: newDueAt && !isCompleted && title });

                if (newDueAt && !isCompleted && title) {
                    await scheduleNotificationIfNeeded(
                        clientId,
                        title,
                        newDueAt,
                        updates.notes ?? existingReminder?.notes,
                        (updates.priority ?? existingReminder?.priority) || 'low',
                        !!updates.recurrence || !!existingReminder?.recurrence
                    );
                }
            }

            return await updateMutation({
                id,
                ...updates,
                ...syncMetadata,
            });
        },
        [updateMutation, reminders]
    );

    // Toggle reminder completion - needs to send full object as backend requires all fields
    const toggleCompletion = useCallback(
        async (id: Id<'reminders'>, currentReminder: {
            title: string;
            notes?: string;
            dueAt?: number;
            priority: PriorityLevel;
            recurrence?: RecurrenceConfig;
            listId?: Id<'lists'>;
            isCompleted: boolean;
            clientId: string;
        }) => {
            const syncMetadata = updateSyncMetadata(id);
            const willBeCompleted = !currentReminder.isCompleted;

            // Handle notification based on completion state
            if (willBeCompleted) {
                // Completing: Cancel any scheduled notification
                await cancelReminderNotifications(currentReminder.clientId);
            } else if (currentReminder.dueAt) {
                // Uncompleting: Reschedule notification if due date is in the future
                await scheduleNotificationIfNeeded(
                    currentReminder.clientId,
                    currentReminder.title,
                    currentReminder.dueAt,
                    currentReminder.notes,
                    currentReminder.priority,
                    !!currentReminder.recurrence
                );
            }

            return await updateMutation({
                id,
                title: currentReminder.title,
                notes: currentReminder.notes,
                dueAt: currentReminder.dueAt,
                priority: currentReminder.priority,
                recurrence: currentReminder.recurrence,
                listId: currentReminder.listId,
                isCompleted: willBeCompleted,
                completedAt: willBeCompleted ? Date.now() : undefined,
                clientId: currentReminder.clientId,
                ...syncMetadata,
            });
        },
        [updateMutation]
    );

    // Delete a reminder (soft delete)
    const deleteReminder = useCallback(
        async (id: Id<'reminders'>, clientId?: string) => {
            // Cancel notifications if clientId is provided
            if (clientId) {
                await cancelReminderNotifications(clientId);
            } else {
                // Try to find the reminder to get its clientId
                const reminder = reminders?.find((r: any) => r._id === id);
                if (reminder?.clientId) {
                    await cancelReminderNotifications(reminder.clientId);
                }
            }

            return await deleteMutation({ id });
        },
        [deleteMutation, reminders]
    );

    return {
        reminders,
        createReminder,
        updateReminder,
        toggleCompletion,
        deleteReminder,
    };
}

/**
 * Hook for getting a single reminder by ID
 */
export function useReminder(id: Id<'reminders'>) {
    return useQuery(api.reminders.getById, { id });
}

/**
 * Hook for smart lists with filters
 */
export function useSmartList(type: 'today' | 'scheduled' | 'all' | 'flagged' | 'recurring') {
    const allReminders = useQuery(api.reminders.getByUser);

    if (!allReminders) return null;

    const now = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    switch (type) {
        case 'today':
            return allReminders.filter(
                (r: any) =>
                    r.dueAt &&
                    r.dueAt >= startOfDay.getTime() &&
                    r.dueAt <= endOfDay.getTime() &&
                    !r.isCompleted
            );
        case 'scheduled':
            return allReminders.filter((r: any) => r.dueAt && !r.isCompleted);
        case 'flagged':
            return allReminders.filter((r: any) => r.priority && r.priority !== 'low' && !r.isCompleted);
        case 'recurring':
            return allReminders.filter((r: any) => r.recurrence && !r.isCompleted);
        case 'all':
        default:
            return allReminders.filter((r: any) => !r.isCompleted);
    }
}

/**
 * Hook for getting counts of all smart list categories
 */
export function useSmartListCounts() {
    const allReminders = useQuery(api.reminders.getByUser);

    if (!allReminders) {
        return {
            today: 0,
            scheduled: 0,
            recurring: 0,
            flagged: 0,
            all: 0,
        };
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const activeReminders = allReminders.filter((r: any) => !r.isCompleted);

    return {
        today: allReminders.filter(
            (r: any) =>
                r.dueAt &&
                r.dueAt >= startOfDay.getTime() &&
                r.dueAt <= endOfDay.getTime() &&
                !r.isCompleted
        ).length,
        scheduled: allReminders.filter((r: any) => r.dueAt && !r.isCompleted).length,
        recurring: allReminders.filter((r: any) => r.recurrence && !r.isCompleted).length,
        flagged: allReminders.filter((r: any) => r.priority && r.priority !== 'low' && !r.isCompleted).length,
        all: activeReminders.length,
    };
}
