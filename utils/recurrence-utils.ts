/**
 * Utility functions for recurrence display and manipulation
 */

import { RecurrenceConfig, RecurrencePattern } from '../types/recurrence';

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

export interface PatternOption {
    label: string;
    value: RecurrencePattern;
    icon: string;
}

export const PATTERN_OPTIONS: PatternOption[] = [
    { label: "Daily", value: "daily", icon: "today" },
    { label: "Weekdays", value: "weekdays", icon: "briefcase" },
    { label: "Weekly", value: "weekly", icon: "calendar" },
    { label: "Every 2 Weeks", value: "biweekly", icon: "calendar-outline" },
    { label: "Monthly", value: "monthly", icon: "calendar-number" },
    { label: "Yearly", value: "yearly", icon: "gift" },
    { label: "Custom...", value: "custom", icon: "options" },
];

export const END_TYPE_OPTIONS = [
    { label: "Never", value: "never" as const },
    { label: "On date", value: "date" as const },
    { label: "After", value: "count" as const },
];

/**
 * Format day indices to readable names
 */
export function formatDays(days?: number[]): string {
    if (!days || days.length === 0) return "";
    return days.map(d => DAY_NAMES[d]).join(", ");
}

/**
 * Get human-readable label for recurrence config
 */
export function getRecurrenceLabel(recurrence: RecurrenceConfig | null | undefined): string {
    if (!recurrence) return "None";

    switch (recurrence.pattern) {
        case "daily":
            return "Daily";
        case "weekdays":
            return "Weekdays";
        case "weekly":
            if (recurrence.daysOfWeek && recurrence.daysOfWeek.length > 1) {
                return `Weekly on ${formatDays(recurrence.daysOfWeek)}`;
            }
            return "Weekly";
        case "biweekly":
            return "Every 2 weeks";
        case "monthly":
            if (recurrence.dayOfMonth) {
                if (recurrence.dayOfMonth === -1) {
                    return "Monthly on last day";
                }
                return `Monthly on ${getOrdinal(recurrence.dayOfMonth)}`;
            }
            return "Monthly";
        case "yearly":
            return "Yearly";
        case "custom":
            const interval = recurrence.interval || 1;
            const unit = recurrence.intervalUnit || "day";
            const plural = interval > 1 ? "s" : "";
            return `Every ${interval} ${unit}${plural}`;
        default:
            return "Custom";
    }
}

/**
 * Get ordinal suffix for a number (1st, 2nd, 3rd, etc.)
 */
function getOrdinal(n: number): string {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * Get default recurrence config for a pattern
 */
export function getDefaultRecurrence(pattern: RecurrencePattern): RecurrenceConfig {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const dayOfMonth = today.getDate();

    switch (pattern) {
        case "daily":
            return { pattern: "daily", endType: "never" };
        case "weekdays":
            return { pattern: "weekdays", daysOfWeek: [1, 2, 3, 4, 5], endType: "never" };
        case "weekly":
            return { pattern: "weekly", daysOfWeek: [dayOfWeek], endType: "never" };
        case "biweekly":
            return { pattern: "biweekly", daysOfWeek: [dayOfWeek], endType: "never" };
        case "monthly":
            return { pattern: "monthly", dayOfMonth, endType: "never" };
        case "yearly":
            return { pattern: "yearly", endType: "never" };
        case "custom":
            return { pattern: "custom", interval: 1, intervalUnit: "day", endType: "never" };
        default:
            return { pattern: "daily", endType: "never" };
    }
}

export { DAY_LETTERS, DAY_NAMES };

