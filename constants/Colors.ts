/**
 * Design System Colors for Reminders App
 * Single source of truth for all color, typography, and spacing tokens
 */

// ============================================================
// LIST COLORS - For reminder lists and tags
// ============================================================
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

// ============================================================
// PRIORITY SYSTEM - Single source of truth for priority colors
// ============================================================
export const Priority = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
} as const;

export type PriorityLevel = 'none' | 'low' | 'medium' | 'high' | 'urgent';

/** Priority colors - use these for all priority indicators */
export const PriorityColors: Record<PriorityLevel, string> = {
  none: 'transparent',
  low: '#6b7280',      // Gray - subtle
  medium: '#3b82f6',   // Blue - informational
  high: '#f59e0b',     // Amber - attention
  urgent: '#dc2626',   // Red - critical
};

// ============================================================
// TYPOGRAPHY SCALE
// ============================================================
export const FontSizes = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 34,
  '5xl': 48,
} as const;

export const FontWeights = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
  black: '900' as const,
};

export const LetterSpacing = {
  tighter: -0.5,
  tight: -0.3,
  normal: 0,
  wide: 0.3,
  wider: 0.5,
  widest: 1,
};

// ============================================================
// BORDER RADIUS SCALE
// ============================================================
export const BorderRadius = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  '2xl': 24,
  full: 9999,
} as const;

// ============================================================
// MAIN COLOR PALETTE
// ============================================================
export const Colors = {
  light: {
    // Core text
    text: '#000000',
    textInverse: '#FFFFFF',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    textMuted: '#A3A3A3',

    // Backgrounds
    background: '#F2F2F7',
    cardBackground: '#FFFFFF',
    surfaceSecondary: '#F2F2F7',
    surfaceTertiary: '#E5E5EA',

    // Borders
    border: '#C6C6C8',
    borderLight: 'rgba(0, 0, 0, 0.06)',
    separator: '#E5E5EA',

    // Primary action
    tint: '#007AFF',

    // Semantic colors
    destructive: '#FF3B30',
    destructiveBackground: '#FEF2F2',
    destructiveBorder: '#FECACA',
    success: '#34C759',
    successBackground: '#F0FDF4',
    successBorder: '#BBF7D0',
    warning: '#F59E0B',
    warningBackground: '#FFFBEB',
    warningBorder: '#FDE68A',
    info: '#3B82F6',
    infoBackground: '#EFF6FF',
    infoBorder: '#BFDBFE',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.4)',

    // List colors
    listColors: ListColors,
  },
  dark: {
    // Core text
    text: '#FFFFFF',
    textInverse: '#000000',
    textSecondary: '#A3A3A3',
    textTertiary: '#737373',
    textMuted: '#737373',

    // Backgrounds - deep dark palette
    background: '#0a0a0a',
    cardBackground: '#141414',
    surfaceSecondary: '#1a1a1a',
    surfaceTertiary: '#1f1f1f',

    // Borders
    border: 'rgba(255, 255, 255, 0.12)',
    borderLight: 'rgba(255, 255, 255, 0.08)',
    separator: 'rgba(255, 255, 255, 0.10)',

    // Primary action
    tint: '#0A84FF',

    // Semantic colors
    destructive: '#FF453A',
    destructiveBackground: 'rgba(255, 69, 58, 0.15)',
    destructiveBorder: 'rgba(255, 69, 58, 0.3)',
    success: '#30D158',
    successBackground: 'rgba(48, 209, 88, 0.15)',
    successBorder: 'rgba(48, 209, 88, 0.3)',
    warning: '#FFD60A',
    warningBackground: 'rgba(255, 214, 10, 0.15)',
    warningBorder: 'rgba(255, 214, 10, 0.3)',
    info: '#64D2FF',
    infoBackground: 'rgba(100, 210, 255, 0.15)',
    infoBorder: 'rgba(100, 210, 255, 0.3)',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.6)',

    // List colors
    listColors: ListColors,
  },
};

