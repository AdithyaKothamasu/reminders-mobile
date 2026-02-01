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
} as const;
