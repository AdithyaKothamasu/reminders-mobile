/**
 * Theme configuration extending the Colors design system.
 * Re-exports Colors and adds platform-specific font families and typography presets.
 */

import { Platform } from 'react-native';
import {
  Colors as AppColors,
  FontSizes,
  FontWeights,
  LetterSpacing,
  BorderRadius,
} from './Colors';

// Re-export color tokens for convenience
export const Colors = {
  light: {
    text: AppColors.light.text,
    background: AppColors.light.background,
    tint: AppColors.light.tint,
    icon: AppColors.light.textSecondary,
    tabIconDefault: AppColors.light.textSecondary,
    tabIconSelected: AppColors.light.tint,
  },
  dark: {
    text: AppColors.dark.text,
    background: AppColors.dark.background,
    tint: AppColors.dark.tint,
    icon: AppColors.dark.textSecondary,
    tabIconDefault: AppColors.dark.textSecondary,
    tabIconSelected: AppColors.dark.tint,
  },
};

// Platform-specific font families
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// Typography presets for common use cases
export const Typography = {
  // Page titles
  title: {
    fontSize: FontSizes['4xl'],
    fontWeight: FontWeights.extrabold,
    letterSpacing: LetterSpacing.tighter,
  },
  // Section headings
  heading: {
    fontSize: FontSizes['2xl'],
    fontWeight: FontWeights.bold,
    letterSpacing: LetterSpacing.tight,
  },
  // Card titles
  subtitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
    letterSpacing: LetterSpacing.normal,
  },
  // Body text
  body: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.normal,
    letterSpacing: LetterSpacing.normal,
  },
  // Secondary text
  caption: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    letterSpacing: LetterSpacing.normal,
  },
  // Labels and badges
  label: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    letterSpacing: LetterSpacing.wide,
  },
} as const;

// Re-export design tokens
export { FontSizes, FontWeights, LetterSpacing, BorderRadius };

