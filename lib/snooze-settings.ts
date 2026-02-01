/**
 * Snooze Settings Storage
 * Manages user's custom snooze options with AsyncStorage persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const SNOOZE_SETTINGS_KEY = '@snooze_settings';
const DEBUG_PREMIUM_KEY = '@debug_premium';

export type SnoozeIconName =
    | 'time-outline'
    | 'alarm-outline'
    | 'sunny-outline'
    | 'moon-outline'
    | 'calendar-outline'
    | 'hourglass-outline'
    | 'timer-outline';

export interface SnoozeOption {
    id: string;
    label: string;
    minutes: number; // -1 for "tomorrow 9 AM", -2 for "this evening" (6 PM)
    icon: SnoozeIconName;
    isEnabled: boolean; // Whether to show in notification actions (max 3)
}

export interface SnoozeSettings {
    options: SnoozeOption[];
    version: number;
}

// Default snooze options
export const DEFAULT_SNOOZE_OPTIONS: SnoozeOption[] = [
    {
        id: 'snooze_5',
        label: '5 minutes',
        minutes: 5,
        icon: 'time-outline',
        isEnabled: true,
    },
    {
        id: 'snooze_15',
        label: '15 minutes',
        minutes: 15,
        icon: 'time-outline',
        isEnabled: true,
    },
    {
        id: 'snooze_60',
        label: '1 hour',
        minutes: 60,
        icon: 'hourglass-outline',
        isEnabled: true,
    },
    {
        id: 'snooze_180',
        label: '3 hours',
        minutes: 180,
        icon: 'hourglass-outline',
        isEnabled: false,
    },
    {
        id: 'snooze_tomorrow',
        label: 'Tomorrow 9 AM',
        minutes: -1,
        icon: 'sunny-outline',
        isEnabled: false,
    },
    {
        id: 'snooze_evening',
        label: 'This evening',
        minutes: -2,
        icon: 'moon-outline',
        isEnabled: false,
    },
];

// Preset options for adding new snooze times
export const SNOOZE_PRESETS = [
    { label: '5 minutes', minutes: 5 },
    { label: '10 minutes', minutes: 10 },
    { label: '15 minutes', minutes: 15 },
    { label: '30 minutes', minutes: 30 },
    { label: '1 hour', minutes: 60 },
    { label: '2 hours', minutes: 120 },
    { label: '3 hours', minutes: 180 },
    { label: '6 hours', minutes: 360 },
    { label: 'Tomorrow 9 AM', minutes: -1 },
    { label: 'This evening', minutes: -2 },
];

/**
 * Get the icon for a snooze option based on its minutes
 */
export function getSnoozeIcon(minutes: number): SnoozeIconName {
    if (minutes === -1) return 'sunny-outline';
    if (minutes === -2) return 'moon-outline';
    if (minutes <= 15) return 'time-outline';
    if (minutes <= 60) return 'alarm-outline';
    if (minutes <= 180) return 'hourglass-outline';
    return 'calendar-outline';
}

/**
 * Generate a unique ID for a snooze option
 */
export function generateSnoozeId(minutes: number): string {
    if (minutes === -1) return 'snooze_tomorrow';
    if (minutes === -2) return 'snooze_evening';
    return `snooze_${minutes}`;
}

/**
 * Get snooze settings from storage
 */
export async function getSnoozeSettings(): Promise<SnoozeSettings> {
    try {
        const stored = await AsyncStorage.getItem(SNOOZE_SETTINGS_KEY);
        if (stored) {
            const parsed = JSON.parse(stored) as SnoozeSettings;

            // Migration: ensure at least some options are enabled
            const enabledCount = parsed.options.filter(o => o.isEnabled).length;
            if (enabledCount === 0 && parsed.options.length > 0) {
                // Enable first 3 options by default
                parsed.options = parsed.options.map((opt, idx) => ({
                    ...opt,
                    isEnabled: idx < 3,
                }));
                // Save the migrated settings
                await saveSnoozeSettings(parsed);
            }

            return parsed;
        }
    } catch (error) {
        console.error('Failed to load snooze settings:', error);
    }

    // Return default settings
    return {
        options: DEFAULT_SNOOZE_OPTIONS,
        version: 1,
    };
}

/**
 * Save snooze settings to storage
 */
export async function saveSnoozeSettings(settings: SnoozeSettings): Promise<void> {
    try {
        await AsyncStorage.setItem(SNOOZE_SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
        console.error('Failed to save snooze settings:', error);
        throw error;
    }
}

/**
 * Reset snooze settings to defaults
 */
export async function resetSnoozeSettings(): Promise<SnoozeSettings> {
    const defaults: SnoozeSettings = {
        options: DEFAULT_SNOOZE_OPTIONS,
        version: 1,
    };
    await saveSnoozeSettings(defaults);
    return defaults;
}

/**
 * Get enabled snooze options for notification actions (max 3)
 */
export function getEnabledSnoozeOptions(options: SnoozeOption[]): SnoozeOption[] {
    return options.filter(opt => opt.isEnabled).slice(0, 3);
}

/**
 * Calculate actual minutes for special snooze types
 */
export function calculateSnoozeMinutes(minutes: number): number {
    if (minutes === -1) {
        // Tomorrow at 9 AM
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0);
        return Math.floor((tomorrow.getTime() - Date.now()) / (1000 * 60));
    }

    if (minutes === -2) {
        // This evening at 6 PM (today if before 6 PM, tomorrow otherwise)
        const now = new Date();
        const evening = new Date();
        evening.setHours(18, 0, 0, 0);

        if (now.getHours() >= 18) {
            evening.setDate(evening.getDate() + 1);
        }

        return Math.floor((evening.getTime() - Date.now()) / (1000 * 60));
    }

    return minutes;
}

// Debug premium mode helpers
export async function getDebugPremium(): Promise<boolean> {
    try {
        const value = await AsyncStorage.getItem(DEBUG_PREMIUM_KEY);
        return value === 'true';
    } catch {
        return false;
    }
}

export async function setDebugPremium(enabled: boolean): Promise<void> {
    try {
        await AsyncStorage.setItem(DEBUG_PREMIUM_KEY, enabled ? 'true' : 'false');
    } catch (error) {
        console.error('Failed to save debug premium setting:', error);
    }
}
