import { format, formatDistanceToNow, isPast, isToday, isTomorrow, parseISO } from 'date-fns';

/**
 * Date utilities for formatting and comparison
 */

/**
 * Get the user's timezone (IANA format)
 */
export function getTimezone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Format a date for display based on context
 */
export function formatDate(date: Date | string | number): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);

    if (isToday(d)) {
        return `Today ${format(d, 'h:mm a')}`;
    }
    if (isTomorrow(d)) {
        return `Tomorrow ${format(d, 'h:mm a')}`;
    }
    if (isPast(d)) {
        return format(d, 'MMM d, h:mm a');
    }
    return format(d, 'EEE, MMM d, h:mm a');
}

/**
 * Format a date for the date picker display
 */
export function formatDateShort(date: Date | string | number): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);

    if (isToday(d)) {
        return 'Today';
    }
    if (isTomorrow(d)) {
        return 'Tomorrow';
    }
    return format(d, 'MMM d, yyyy');
}

/**
 * Format time only
 */
export function formatTime(date: Date | string | number): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    return format(d, 'h:mm a');
}

/**
 * Check if a reminder is overdue
 */
export function isOverdue(dueAt: Date | string | number | null | undefined): boolean {
    if (!dueAt) return false;
    const d = typeof dueAt === 'string' ? parseISO(dueAt) : new Date(dueAt);
    return isPast(d) && !isToday(d);
}

/**
 * Get relative time string
 */
export function getRelativeTime(date: Date | string | number): string {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * Check if date is today
 */
export function isTodayDate(date: Date | string | number | null | undefined): boolean {
    if (!date) return false;
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    return isToday(d);
}

/**
 * Check if date is tomorrow
 */
export function isTomorrowDate(date: Date | string | number | null | undefined): boolean {
    if (!date) return false;
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    return isTomorrow(d);
}
