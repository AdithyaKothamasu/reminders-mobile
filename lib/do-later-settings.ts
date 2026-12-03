/**
 * Do Later Settings
 * Manages which apps the user wants to be monitored for "Do Later" nudge notifications.
 * Also stores the Screen Time family activity selection (serialized from Apple's API).
 *
 * Storage is local-only via AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const DO_LATER_ENABLED_KEY = '@do_later_monitoring_enabled';
const DO_LATER_FAMILY_SELECTION_KEY = '@do_later_family_activity_selection';

/**
 * Whether the Do Later app monitoring feature is enabled
 */
export async function isDoLaterMonitoringEnabled(): Promise<boolean> {
    try {
        const value = await AsyncStorage.getItem(DO_LATER_ENABLED_KEY);
        if (value === null) return false; // default OFF — user opts in
        return value === 'true';
    } catch {
        return false;
    }
}

/**
 * Enable or disable Do Later app monitoring
 */
export async function setDoLaterMonitoringEnabled(enabled: boolean): Promise<void> {
    try {
        await AsyncStorage.setItem(DO_LATER_ENABLED_KEY, enabled ? 'true' : 'false');
    } catch (error) {
        console.error('Failed to save Do Later monitoring setting:', error);
    }
}

/**
 * Get the stored family activity selection (serialized base64 string from Apple's API).
 * This represents the apps the user selected to monitor via DeviceActivitySelectionView.
 */
export async function getFamilyActivitySelection(): Promise<string | null> {
    try {
        return await AsyncStorage.getItem(DO_LATER_FAMILY_SELECTION_KEY);
    } catch {
        return null;
    }
}

/**
 * Store the family activity selection from Apple's DeviceActivitySelectionView
 */
export async function setFamilyActivitySelection(selection: string | null): Promise<void> {
    try {
        if (selection === null) {
            await AsyncStorage.removeItem(DO_LATER_FAMILY_SELECTION_KEY);
        } else {
            await AsyncStorage.setItem(DO_LATER_FAMILY_SELECTION_KEY, selection);
        }
    } catch (error) {
        console.error('Failed to save family activity selection:', error);
    }
}
