import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { api, Id } from '../lib/api';
import {
    cancelReminderNotifications
} from '../lib/notifications';
import { createSyncMetadata, updateSyncMetadata } from '../lib/offline-sync';
import {
    completeReminder,
    ReminderData,
    scheduleNotificationIfNeeded,
    uncompleteReminder,
} from '../lib/reminder-actions';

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
    subtasks?: { title: string; isCompleted?: boolean }[];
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

// scheduleNotificationIfNeeded is now imported from '../lib/reminder-actions'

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
    const completeRecurringMutation = useMutation(api.reminders.completeRecurring);

    // Create a new reminder
    const createReminder = useCallback(
        async (input: CreateReminderInput) => {
            const metadata = createSyncMetadata();
            // Destructure to exclude isRecurring which backend doesn't accept
            const { isRecurring, subtasks, ...inputWithoutIsRecurring } = input;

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
                // Pass subtasks for atomic creation
                subtasks: subtasks?.map(s => ({ title: s.title, isCompleted: s.isCompleted })),
            });
        },
        [createMutation]
    );

    // Update an existing reminder
    const updateReminder = useCallback(
        async (input: UpdateReminderInput & { clientId?: string; title?: string }) => {
            // Destructure to exclude isRecurring which backend doesn't accept
            const { id, isRecurring, ...updates } = input;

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

            // Generate sync metadata (updatedAt timestamp) right before the
            // mutation so it is always fresher than any preceding async work
            // and beats the backend's Last-Write-Wins check.
            const syncMetadata = updateSyncMetadata(id);

            return await updateMutation({
                id,
                ...updates,
                ...syncMetadata,
            });
        },
        [updateMutation, reminders]
    );

    // Toggle reminder completion - uses shared handlers from reminder-actions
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
            const reminderData: ReminderData = {
                _id: id,
                ...currentReminder,
            };

            if (currentReminder.isCompleted) {
                // Uncompleting
                return uncompleteReminder(reminderData, updateMutation);
            } else {
                // Completing
                return completeReminder(reminderData, updateMutation, completeRecurringMutation);
            }
        },
        [updateMutation, completeRecurringMutation]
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
