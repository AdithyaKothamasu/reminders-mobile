import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { ListColorKey } from '../constants/Colors';
import { api, Id } from '../lib/api';
import { createSyncMetadata, updateSyncMetadata } from '../lib/offline-sync';

/**
 * Hook for managing lists
 */

export interface CreateListInput {
    name: string;
    color: ListColorKey;
    isDefault?: boolean;
}

export interface UpdateListInput {
    id: Id<'lists'>;
    name?: string;
    color?: ListColorKey;
}

export function useLists() {
    // Query all lists
    const lists = useQuery(api.lists.getByUser);

    // Mutations
    const createMutation = useMutation(api.lists.create);
    const updateMutation = useMutation(api.lists.update);
    const deleteMutation = useMutation(api.lists.deleteList);

    // Create a new list
    const createList = useCallback(
        async (input: CreateListInput) => {
            const metadata = createSyncMetadata();

            return await createMutation({
                name: input.name,
                color: input.color,
                isDefault: input.isDefault ?? false,
                ...metadata,
            });
        },
        [createMutation]
    );

    // Update an existing list
    const updateList = useCallback(
        async (input: UpdateListInput) => {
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

    // Delete a list (soft delete, moves reminders to Inbox)
    const deleteList = useCallback(
        async (id: Id<'lists'>) => {
            return await deleteMutation({ id });
        },
        [deleteMutation]
    );

    return {
        lists,
        createList,
        updateList,
        deleteList,
    };
}

/**
 * Hook for getting a single list by ID
 */
export function useList(id: Id<'lists'>) {
    return useQuery(api.lists.getById, { id });
}

/**
 * Hook for getting smart list counts
 */
export function useSmartListCounts() {
    const allReminders = useQuery(api.reminders.getByUser);

    if (!allReminders) {
        return {
            today: 0,
            scheduled: 0,
            all: 0,
            flagged: 0,
        };
    }

    const now = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const activeReminders = allReminders.filter((r: any) => !r.isCompleted);

    return {
        today: activeReminders.filter(
            (r: any) =>
                r.dueAt && r.dueAt >= startOfDay.getTime() && r.dueAt <= endOfDay.getTime()
        ).length,
        scheduled: activeReminders.filter((r: any) => r.dueAt).length,
        all: activeReminders.length,
        flagged: activeReminders.filter((r: any) => r.priority && r.priority > 0).length,
    };
}
