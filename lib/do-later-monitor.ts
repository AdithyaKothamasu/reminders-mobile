/**
 * Do Later Monitor
 *
 * Uses Apple's Screen Time / DeviceActivity APIs (via react-native-device-activity)
 * to detect when the user opens a monitored "doomscrolling" app and show a
 * notification nudging them with a random item from their Do Later list.
 *
 * Notification behavior:
 * - Fires once per monitored-app open.
 * - If the user dismisses it, no repeat until the next app-open event.
 * - Non-blocking: appears as a standard iOS notification banner.
 *
 * iOS only — requires Family Controls entitlement.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getRandomActiveDoLaterItem } from './do-later-storage';

// Notification category for Do Later nudges (separate from regular reminders)
export const DO_LATER_CATEGORY_ID = 'do_later_nudge';

// Notification channel for Android (not used but keeps the code defensive)
const DO_LATER_CHANNEL_ID = 'do_later';

/**
 * Register the Do Later notification category.
 * Called once during app initialization.
 */
export async function setupDoLaterNotificationCategory(): Promise<void> {
    if (Platform.OS !== 'ios') return;

    await Notifications.setNotificationCategoryAsync(DO_LATER_CATEGORY_ID, [
        // No interactive actions — just a plain notification the user can tap or dismiss
    ]);
}

/**
 * Show an immediate "Do Later" nudge notification with a random active item.
 *
 * This is called from the DeviceActivity event listener when a monitored app
 * threshold is reached.
 *
 * Returns the notification ID, or null if no items are available.
 */
export async function showDoLaterNudge(): Promise<string | null> {
    const item = await getRandomActiveDoLaterItem();
    if (!item) return null;

    try {
        const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
                title: 'You could be doing this instead',
                body: item.title,
                data: {
                    type: 'do_later_nudge',
                    doLaterItemId: item.id,
                },
                sound: 'default',
                categoryIdentifier: DO_LATER_CATEGORY_ID,
            },
            trigger: null, // Immediate
        });

        console.log('📋 Do Later nudge sent:', item.title);
        return notificationId;
    } catch (error) {
        console.error('Failed to show Do Later nudge:', error);
        return null;
    }
}

/**
 * Start monitoring the selected apps using DeviceActivity APIs.
 *
 * This requires `react-native-device-activity` to be installed and configured.
 * The function expects the familyActivitySelection string from the native picker.
 *
 * It sets up a 24-hour repeating monitor window with a low usage threshold
 * (1 minute) so the event fires shortly after the user opens a monitored app.
 *
 * NOTE: react-native-device-activity must be installed as a dependency.
 * If the library is not available, monitoring will gracefully degrade to a no-op.
 */
export async function startAppMonitoring(familyActivitySelection: string): Promise<boolean> {
    if (Platform.OS !== 'ios') return false;

    try {
        // Dynamic import so the app doesn't crash if the library isn't installed
        const DeviceActivity = await import('react-native-device-activity');

        // Store the selection so the extension can access it
        const SELECTION_ID = 'do_later_apps';
        DeviceActivity.setFamilyActivitySelectionId({
            id: SELECTION_ID,
            familyActivitySelection,
        });

        // Start monitoring with a 24-hour repeating window.
        // The "eventDidReachThreshold" callback fires when any of the selected
        // apps accumulate 1 minute of usage within the window, which effectively
        // means "shortly after they open the app".
        await DeviceActivity.startMonitoring(
            'do_later_monitor',
            {
                // Monitor all day, repeating
                intervalStart: { hour: 0, minute: 0, second: 0 },
                intervalEnd: { hour: 23, minute: 59, second: 59 },
                repeats: true,
            },
            [
                {
                    // Fire when selected apps accumulate 1 minute of usage
                    familyActivitySelectionId: SELECTION_ID,
                    threshold: { minute: 1 },
                },
            ]
        );

        console.log('📋 Do Later app monitoring started');
        return true;
    } catch (error) {
        console.error('Failed to start Do Later app monitoring:', error);
        return false;
    }
}

/**
 * Stop monitoring apps for Do Later nudges
 */
export async function stopAppMonitoring(): Promise<void> {
    if (Platform.OS !== 'ios') return;

    try {
        const DeviceActivity = await import('react-native-device-activity');
        await DeviceActivity.stopMonitoring('do_later_monitor');
        console.log('📋 Do Later app monitoring stopped');
    } catch (error) {
        console.error('Failed to stop Do Later app monitoring:', error);
    }
}

/**
 * Request Screen Time authorization.
 * Must be called before starting monitoring.
 */
export async function requestScreenTimeAuthorization(): Promise<string> {
    if (Platform.OS !== 'ios') return 'unsupported';

    try {
        const DeviceActivity = await import('react-native-device-activity');
        const status = await DeviceActivity.requestAuthorization();
        console.log('📋 Screen Time authorization status:', status);
        return status;
    } catch (error) {
        console.error('Failed to request Screen Time authorization:', error);
        return 'error';
    }
}

/**
 * Set up the DeviceActivity event listener to show nudge notifications.
 * Should be called once during app startup.
 *
 * Returns a cleanup function to remove the listener.
 */
export function setupDeviceActivityListener(): (() => void) | null {
    if (Platform.OS !== 'ios') return null;

    try {
        // Dynamic import
        const DeviceActivity = require('react-native-device-activity');

        const listener = DeviceActivity.onDeviceActivityMonitorEvent(
            (event: { nativeEvent: { callbackName: string } }) => {
                const { callbackName } = event.nativeEvent;

                if (callbackName === 'eventDidReachThreshold') {
                    // User has been using a monitored app — show a nudge
                    showDoLaterNudge();
                }
            }
        );

        console.log('📋 DeviceActivity event listener set up');
        return () => {
            if (listener && typeof listener.remove === 'function') {
                listener.remove();
            }
        };
    } catch (error) {
        console.warn('react-native-device-activity not available, monitoring disabled:', error);
        return null;
    }
}
