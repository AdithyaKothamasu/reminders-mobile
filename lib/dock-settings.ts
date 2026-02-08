/**
 * Dock Settings Storage
 * Manages whether tags are shown in the dock bar via AsyncStorage persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const SHOW_TAGS_IN_DOCK_KEY = '@show_tags_in_dock';

/**
 * Get the "show tags in dock" preference from storage.
 * Defaults to `true` when no value is stored.
 */
export async function getShowTagsInDock(): Promise<boolean> {
    try {
        const value = await AsyncStorage.getItem(SHOW_TAGS_IN_DOCK_KEY);
        if (value === null) return true; // default ON
        return value === 'true';
    } catch {
        return true;
    }
}

/**
 * Persist the "show tags in dock" preference.
 */
export async function setShowTagsInDock(enabled: boolean): Promise<void> {
    try {
        await AsyncStorage.setItem(SHOW_TAGS_IN_DOCK_KEY, enabled ? 'true' : 'false');
    } catch (error) {
        console.error('Failed to save dock tags setting:', error);
    }
}
