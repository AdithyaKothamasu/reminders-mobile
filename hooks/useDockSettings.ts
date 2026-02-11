import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
    getShowTagsInDock,
    setShowTagsInDock as persistShowTagsInDock,
} from '../lib/dock-settings';

type DockSettingsContextValue = {
    showTagsInDock: boolean;
    setShowTagsInDock: (value: boolean) => void;
};

const DockSettingsContext = createContext<DockSettingsContextValue>({
    showTagsInDock: true,
    setShowTagsInDock: () => {},
});

/**
 * Provider that loads the dock settings once and shares them across all consumers.
 * Wrap this around your app so both Settings and Main page see the same state.
 */
export function DockSettingsProvider({ children }: { children: React.ReactNode }) {
    const [showTagsInDock, setShowTagsInDockState] = useState(true); // default ON

    useEffect(() => {
        getShowTagsInDock().then(setShowTagsInDockState);
    }, []);

    const setShowTagsInDock = useCallback((value: boolean) => {
        setShowTagsInDockState(value);
        persistShowTagsInDock(value);
    }, []);

    const value = React.useMemo(
        () => ({ showTagsInDock, setShowTagsInDock }),
        [showTagsInDock, setShowTagsInDock],
    );

    return React.createElement(DockSettingsContext.Provider, { value }, children);
}

/**
 * Hook to read and update the "show tags in dock" user preference.
 * Must be used inside a DockSettingsProvider.
 */
export function useDockSettings() {
    return useContext(DockSettingsContext);
}
