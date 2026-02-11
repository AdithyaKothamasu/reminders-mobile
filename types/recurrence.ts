/**
 * Recurrence configuration types for recurring reminders
 * Matches the backend API schema
 */

// Recurrence pattern options
export type RecurrencePattern =
    | "daily"       // Every day
    | "weekdays"    // Mon-Fri only
    | "weekly"      // Same day(s) each week
    | "biweekly"    // Same day(s) every 2 weeks
    | "monthly"     // Same day each month
    | "yearly"      // Same day each year
    | "custom";     // Custom interval

// Interval unit for custom patterns
export type IntervalUnit = "hour" | "day" | "week" | "month" | "year";

// End condition types
export type EndType = "never" | "date" | "count";

// Full recurrence configuration
export interface RecurrenceConfig {
    pattern: RecurrencePattern;

    // For custom patterns
    interval?: number;           // Every N...
    intervalUnit?: IntervalUnit;

    // Day selection (0=Sun, 1=Mon, ..., 6=Sat)
    daysOfWeek?: number[];

    // Monthly options
    dayOfMonth?: number;         // 1-31, or -1 for last day
    daysOfMonth?: number[];      // Multiple specific days (1-31) for custom monthly
    weekOfMonth?: number;        // 1-5, or -1 for last week

    // Yearly options
    monthsOfYear?: number[];     // Months 1-12 for custom yearly

    // End conditions
    endType: EndType;
    endDate?: number;            // Unix timestamp
    endCount?: number;           // Stop after N occurrences
    completedCount?: number;     // Backend tracks this
}
