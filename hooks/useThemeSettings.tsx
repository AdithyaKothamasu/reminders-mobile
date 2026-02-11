import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import {
    getThemePreference,
    setThemePreference as persistThemePreference,
    ThemePreference,
} from '../lib/theme-settings';

type ThemeSettingsContextValue = {
    /** User's selected preference: 'light', 'dark', or 'system' */
    themePreference: ThemePreference;
    /** Function to update the theme preference */
    setThemePreference: (value: ThemePreference) => void;
    /** The resolved color scheme based on preference and system settings */
    resolvedColorScheme: 'light' | 'dark';
};

const ThemeSettingsContext = createContext<ThemeSettingsContextValue>({
    themePreference: 'system',
    setThemePreference: () => { },
    resolvedColorScheme: 'light',
});

/**
 * Provider that manages theme settings and resolves the active color scheme.
 * Wrap this around your app to enable theme preferences.
 */
export function ThemeSettingsProvider({ children }: { children: React.ReactNode }) {
    const [themePreference, setThemePreferenceState] = useState<ThemePreference>('system');
    const [isLoaded, setIsLoaded] = useState(false);
    const systemColorScheme = useSystemColorScheme();

    // Load saved preference on mount
    useEffect(() => {
        getThemePreference().then((pref) => {
            setThemePreferenceState(pref);
            setIsLoaded(true);
        });
    }, []);

    const setThemePreference = useCallback((value: ThemePreference) => {
        setThemePreferenceState(value);
        persistThemePreference(value);
    }, []);

    // Resolve the actual color scheme based on preference
    const resolvedColorScheme: 'light' | 'dark' = React.useMemo(() => {
        if (themePreference === 'system') {
            return systemColorScheme ?? 'light';
        }
        return themePreference;
    }, [themePreference, systemColorScheme]);

    const value = React.useMemo(
        () => ({ themePreference, setThemePreference, resolvedColorScheme }),
        [themePreference, setThemePreference, resolvedColorScheme],
    );

    // Don't render children until preference is loaded to prevent flicker
    if (!isLoaded) {
        return null;
    }

    return React.createElement(ThemeSettingsContext.Provider, { value }, children);
}

/**
 * Hook to access theme settings and the resolved color scheme.
 * Must be used inside a ThemeSettingsProvider.
 */
export function useThemeSettings() {
    return useContext(ThemeSettingsContext);
}
