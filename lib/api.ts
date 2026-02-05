/**
 * Mock API definition since the backend 'convex' folder is missing.
 * This allows the frontend to compile and type-check against the expected backend API.
 */

// Mock Id type
export type Id<T> = string;

// Mock API structure matching backend.md
export const api: any = {
    reminders: {
        getByUser: "reminders:getByUser",
        getByList: "reminders:getByList",
        getById: "reminders:getById",
        create: "reminders:create",
        update: "reminders:update",
        deleteReminder: "reminders:deleteReminder",
        completeRecurring: "reminders:completeRecurring",
    },
    lists: {
        getByUser: "lists:getByUser",
        getById: "lists:getById",
        create: "lists:create",
        update: "lists:update",
        deleteList: "lists:deleteList",
    },
    tags: {
        getByUser: "tags:getByUser",
        getById: "tags:getById",
        create: "tags:create",
        update: "tags:update",
        deleteTag: "tags:deleteTag",
        addToReminder: "tags:addToReminder",
        removeFromReminder: "tags:removeFromReminder",
        getByReminder: "tags:getByReminder",
        setTagsForReminder: "tags:setTagsForReminder",
    },
    subtasks: {
        create: "subtasks:create",
        update: "subtasks:update",
        toggleComplete: "subtasks:toggleComplete",
        deleteSubtask: "subtasks:deleteSubtask",
        getByReminder: "subtasks:getByReminder",
        reorder: "subtasks:reorder",
        bulkToggle: "subtasks:bulkToggle",
    },
} as const;
