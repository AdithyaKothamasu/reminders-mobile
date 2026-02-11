import { useThemeSettings } from './useThemeSettings';

/**
 * Custom hook that returns the resolved color scheme based on user preference.
 * - If user preference is 'system', returns the system color scheme
 * - If user preference is 'light' or 'dark', returns that preference
 * 
 * Must be used within a ThemeSettingsProvider.
 */
export function useColorScheme(): 'light' | 'dark' {
    const { resolvedColorScheme } = useThemeSettings();
    return resolvedColorScheme;
}
