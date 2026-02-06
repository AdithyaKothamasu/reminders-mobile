import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic feedback utilities for consistent feel throughout the app
 */

const TAP_THROTTLE_MS = 45;
let lastTapHapticAt = 0;

function runSafe(effect: () => Promise<void>, useThrottle = false): void {
  if (Platform.OS === 'web') {
    return;
  }

  if (useThrottle) {
    const now = Date.now();
    if (now - lastTapHapticAt < TAP_THROTTLE_MS) {
      return;
    }

    lastTapHapticAt = now;
  }

  void effect().catch(() => {
    // Ignore haptics failures to avoid interrupting interaction flows.
  });
}

export type HapticEvent =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'selection';

export const haptics: Record<HapticEvent, () => void> = {
  /**
   * Light impact for subtle actions like tapping a button
   */
  light: () => runSafe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), true),

  /**
   * Medium impact for standard actions like completing a reminder
   */
  medium: () => runSafe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),

  /**
   * Heavy impact for important actions like deleting
   */
  heavy: () => runSafe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),

  /**
   * Success notification for completed actions
   */
  success: () => runSafe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),

  /**
   * Warning notification for cautionary actions
   */
  warning: () => runSafe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),

  /**
   * Error notification for failed actions
   */
  error: () => runSafe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),

  /**
   * Selection change for pickers and toggles
   */
  selection: () => runSafe(() => Haptics.selectionAsync(), true),
};
