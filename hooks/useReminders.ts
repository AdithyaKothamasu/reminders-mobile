import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { api, Id } from '../lib/api';
import { createSyncMetadata, updateSyncMetadata } from '../lib/offline-sync';

/**
 * Hook for managing reminders with offline-first sync
 */

export interface CreateReminderInput {
    title: string;
    notes?: string;
    listId?: Id<'lists'>;
    dueAt?: number;
    priority?: number;
}

export interface UpdateReminderInput {
    id: Id<'reminders'>;
    title?: string;
    notes?: string;
    listId?: Id<'lists'>;
    dueAt?: number;
    priority?: number;
    isCompleted?: boolean;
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

            return await createMutation({
                ...input,
                ...metadata,
                priority: input.priority ?? 0,
                isCompleted: false,
            });
        },
        [createMutation]
    );

    // Update an existing reminder
    const updateReminder = useCallback(
        async (input: UpdateReminderInput) => {
            const { id, ...updates } = input;
            const syncMetadata = updateSyncMetadata(id);

            return await updateMutation({
                id,
                ...updates,
                ...syncMetadata,
            });
        },
        [updateMutation]
    );

    // Toggle reminder completion
    const toggleCompletion = useCallback(
        async (id: Id<'reminders'>, currentStatus: boolean) => {
            const syncMetadata = updateSyncMetadata(id);

            return await updateMutation({
                id,
                isCompleted: !currentStatus,
                ...syncMetadata,
            });
        },
        [updateMutation]
    );

    // Delete a reminder (soft delete)
    const deleteReminder = useCallback(
        async (id: Id<'reminders'>) => {
            return await deleteMutation({ id });
        },
        [deleteMutation]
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
export function useSmartList(type: 'today' | 'scheduled' | 'all' | 'flagged') {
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
            return allReminders.filter((r: any) => r.priority && r.priority > 0 && !r.isCompleted);
        case 'all':
        default:
            return allReminders.filter((r: any) => !r.isCompleted);
    }
}
