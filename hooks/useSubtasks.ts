import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { api, Id } from '../lib/api';

/**
 * Subtask interface matching backend schema
 */
export interface Subtask {
    _id: Id<'subtasks'>;
    reminderId: Id<'reminders'>;
    title: string;
    isCompleted: boolean;
    completedAt?: number;
    sortOrder: number;
    createdAt: number;
    updatedAt: number;
}

/**
 * Hook for managing subtasks on a specific reminder
 */
export function useSubtasks(reminderId?: Id<'reminders'>) {
    // Query subtasks for this reminder
    const subtasks = useQuery(
        api.subtasks.getByReminder,
        reminderId ? { reminderId } : 'skip'
    );

    // Mutations
    const createMutation = useMutation(api.subtasks.create);
    const updateMutation = useMutation(api.subtasks.update);
    const toggleCompleteMutation = useMutation(api.subtasks.toggleComplete);
    const deleteMutation = useMutation(api.subtasks.deleteSubtask);
    const reorderMutation = useMutation(api.subtasks.reorder);
    const bulkToggleMutation = useMutation(api.subtasks.bulkToggle);

    // Create a new subtask
    const create = useCallback(
        async (title: string) => {
            if (!reminderId) return;
            return await createMutation({
                reminderId,
                title,
            });
        },
        [reminderId, createMutation]
    );

    // Update a subtask's title
    const update = useCallback(
        async (id: Id<'subtasks'>, title: string) => {
            return await updateMutation({
                id,
                title,
            });
        },
        [updateMutation]
    );

    // Toggle completion status
    const toggleComplete = useCallback(
        async (id: Id<'subtasks'>) => {
            return await toggleCompleteMutation({ id });
        },
        [toggleCompleteMutation]
    );

    // Delete a subtask
    const deleteSubtask = useCallback(
        async (id: Id<'subtasks'>) => {
            return await deleteMutation({ id });
        },
        [deleteMutation]
    );

    // Reorder subtasks
    const reorder = useCallback(
        async (subtaskIds: Id<'subtasks'>[]) => {
            if (!reminderId) return;
            return await reorderMutation({
                reminderId,
                subtaskIds,
            });
        },
        [reminderId, reorderMutation]
    );

    // Mark all as complete
    const completeAll = useCallback(async () => {
        if (!reminderId) return;
        return await bulkToggleMutation({
            reminderId,
            isCompleted: true,
        });
    }, [reminderId, bulkToggleMutation]);

    // Mark all as incomplete
    const uncompleteAll = useCallback(async () => {
        if (!reminderId) return;
        return await bulkToggleMutation({
            reminderId,
            isCompleted: false,
        });
    }, [reminderId, bulkToggleMutation]);

    return {
        subtasks: subtasks ?? [],
        isLoading: subtasks === undefined,
        create,
        update,
        toggleComplete,
        delete: deleteSubtask,
        reorder,
        completeAll,
        uncompleteAll,
    };
}

/**
 * Local subtask type for managing subtasks before a reminder is created
 */
export interface LocalSubtask {
    id: string;
    title: string;
    isCompleted: boolean;
}

/**
 * Generate a unique local ID for new subtasks
 */
export function generateLocalSubtaskId(): string {
    return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
