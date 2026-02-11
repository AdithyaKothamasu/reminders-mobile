/**
 * Theme Settings Storage
 * Manages user theme preference (light, dark, system) via AsyncStorage persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_PREFERENCE_KEY = '@theme_preference';

export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * Get the user's theme preference from storage.
 * Defaults to 'system' when no value is stored.
 */
export async function getThemePreference(): Promise<ThemePreference> {
    try {
        const value = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);
        if (value === 'light' || value === 'dark' || value === 'system') {
            return value;
        }
        return 'system'; // default to system
    } catch {
        return 'system';
    }
}

/**
 * Persist the user's theme preference.
 */
export async function setThemePreference(preference: ThemePreference): Promise<void> {
    try {
        await AsyncStorage.setItem(THEME_PREFERENCE_KEY, preference);
    } catch (error) {
        console.error('Failed to save theme preference:', error);
    }
}
