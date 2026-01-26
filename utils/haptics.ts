import * as Haptics from 'expo-haptics';

/**
 * Haptic feedback utilities for consistent feel throughout the app
 */

export const haptics = {
    /**
     * Light impact for subtle actions like tapping a button
     */
    light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),

    /**
     * Medium impact for standard actions like completing a reminder
     */
    medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),

    /**
     * Heavy impact for important actions like deleting
     */
    heavy: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),

    /**
     * Success notification for completed actions
     */
    success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),

    /**
     * Warning notification for cautionary actions
     */
    warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),

    /**
     * Error notification for failed actions
     */
    error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),

    /**
     * Selection change for pickers and toggles
     */
    selection: () => Haptics.selectionAsync(),
};
