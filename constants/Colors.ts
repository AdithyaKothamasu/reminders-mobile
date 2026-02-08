/**
 * Colors matching iOS Reminders App
 */

export const ListColors = {
  red: '#FF3B30',
  orange: '#FF9500',
  yellow: '#FFCC00',
  green: '#34C759',
  teal: '#5AC8FA',
  blue: '#007AFF',
  indigo: '#5856D6',
  purple: '#AF52DE',
  pink: '#FF2D55',
  brown: '#A2845E',
  gray: '#8E8E93',
} as const;

export type ListColorKey = keyof typeof ListColors;

export const Colors = {
  light: {
    text: '#000000',
    textInverse: '#FFFFFF',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    background: '#F2F2F7',
    cardBackground: '#FFFFFF',
    surfaceSecondary: '#F2F2F7',
    surfaceTertiary: '#E5E5EA',
    border: '#C6C6C8',
    listColors: ListColors,
    tint: '#007AFF',
    destructive: '#FF3B30',
    destructiveBackground: '#FEF2F2',
    destructiveBorder: '#FECACA',
    success: '#34C759',
    separator: '#E5E5EA',
    overlay: 'rgba(0, 0, 0, 0.4)',
  },
  dark: {
    text: '#FFFFFF',
    textInverse: '#000000',
    textSecondary: '#9CA3AF',
    textTertiary: '#6B7280',
    background: '#0f0f12',
    cardBackground: '#1C1C1E',
    surfaceSecondary: '#2C2C2E',
    surfaceTertiary: '#3A3A3C',
    border: '#38383A',
    listColors: ListColors,
    tint: '#0A84FF',
    destructive: '#FF453A',
    destructiveBackground: 'rgba(255, 69, 58, 0.15)',
    destructiveBorder: 'rgba(255, 69, 58, 0.3)',
    success: '#30D158',
    separator: '#38383A',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
};

export const Priority = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
} as const;

export const PriorityColors = {
  [Priority.none]: 'transparent',
  [Priority.low]: ListColors.blue,
  [Priority.medium]: ListColors.orange,
  [Priority.high]: ListColors.red,
};
