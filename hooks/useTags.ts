import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { api, Id } from '../lib/api';
import { generateClientId, getCurrentTimestamp } from '../lib/offline-sync';

/**
 * Tag interface matching backend schema
 */
export interface Tag {
    _id: Id<'tags'>;
    userId: Id<'users'>;
    name: string;
    color?: string;
    icon?: string;
    isDeleted?: boolean;
    createdAt: number;
    updatedAt: number;
}

/**
 * Hook for managing tags
 */
export function useTags() {
    // Query all user's tags
    const tags = useQuery(api.tags.getByUser);

    // Mutations
    const createMutation = useMutation(api.tags.create);
    const updateMutation = useMutation(api.tags.update);
    const deleteMutation = useMutation(api.tags.deleteTag);

    // Create a new tag
    const createTag = useCallback(
        async (input: { name: string; color?: string; icon?: string }) => {
            return await createMutation({
                name: input.name,
                color: input.color,
                icon: input.icon,
                clientId: generateClientId(),
                updatedAt: getCurrentTimestamp(),
            });
        },
        [createMutation]
    );

    // Update an existing tag
    const updateTag = useCallback(
        async (input: { id: Id<'tags'>; name?: string; color?: string; icon?: string }) => {
            const { id, ...updates } = input;
            return await updateMutation({
                id,
                ...updates,
                updatedAt: getCurrentTimestamp(),
            });
        },
        [updateMutation]
    );

    // Delete a tag (soft delete)
    const deleteTag = useCallback(
        async (id: Id<'tags'>) => {
            return await deleteMutation({ id });
        },
        [deleteMutation]
    );

    // Filter out deleted tags
    const activeTags = tags?.filter((tag: Tag) => !tag.isDeleted) ?? [];

    return {
        tags: activeTags,
        isLoading: tags === undefined,
        createTag,
        updateTag,
        deleteTag,
    };
}

/**
 * Hook for managing tags on a specific reminder
 */
export function useReminderTags(reminderId?: Id<'reminders'>) {
    // Mutations for reminder-tag associations
    const addToReminderMutation = useMutation(api.tags.addToReminder);
    const removeFromReminderMutation = useMutation(api.tags.removeFromReminder);
    const setTagsMutation = useMutation(api.tags.setTagsForReminder);

    // Add a tag to the reminder
    const addTagToReminder = useCallback(
        async (tagId: Id<'tags'>) => {
            if (!reminderId) return;
            return await addToReminderMutation({
                reminderId,
                tagId,
            });
        },
        [reminderId, addToReminderMutation]
    );

    // Remove a tag from the reminder
    const removeTagFromReminder = useCallback(
        async (tagId: Id<'tags'>) => {
            if (!reminderId) return;
            return await removeFromReminderMutation({
                reminderId,
                tagId,
            });
        },
        [reminderId, removeFromReminderMutation]
    );

    // Set all tags for the reminder (replaces existing)
    const setTagsForReminder = useCallback(
        async (tagIds: Id<'tags'>[]) => {
            if (!reminderId) return;
            return await setTagsMutation({
                reminderId,
                tagIds,
            });
        },
        [reminderId, setTagsMutation]
    );

    return {
        addTagToReminder,
        removeTagFromReminder,
        setTagsForReminder,
    };
}

/**
 * Hook for setting tags on any reminder (without requiring reminderId upfront)
 */
export function useSetReminderTags() {
    const setTagsMutation = useMutation(api.tags.setTagsForReminder);

    const setTagsForReminder = useCallback(
        async (reminderId: Id<'reminders'>, tagIds: Id<'tags'>[]) => {
            return await setTagsMutation({
                reminderId,
                tagIds,
            });
        },
        [setTagsMutation]
    );

    return { setTagsForReminder };
}
