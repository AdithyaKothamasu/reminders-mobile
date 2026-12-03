/**
 * Hook for managing Do Later items and monitoring settings.
 * Provides CRUD operations backed by AsyncStorage and
 * controls for the app monitoring feature.
 */

import { useCallback, useEffect, useState } from 'react';
import {
    createDoLaterItem,
    deleteDoLaterItem,
    DoLaterItem,
    getDoLaterItems,
    toggleDoLaterItem,
    updateDoLaterItem,
} from '../lib/do-later-storage';
import {
    getFamilyActivitySelection,
    isDoLaterMonitoringEnabled,
    setDoLaterMonitoringEnabled,
    setFamilyActivitySelection,
} from '../lib/do-later-settings';
import {
    requestScreenTimeAuthorization,
    startAppMonitoring,
    stopAppMonitoring,
} from '../lib/do-later-monitor';

export function useDoLater() {
    const [items, setItems] = useState<DoLaterItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Load items from storage on mount
    useEffect(() => {
        loadItems();
    }, []);

    const loadItems = useCallback(async () => {
        setIsLoading(true);
        const loaded = await getDoLaterItems();
        setItems(loaded);
        setIsLoading(false);
    }, []);

    const addItem = useCallback(async (title: string, description?: string) => {
        const newItem = await createDoLaterItem(title, description);
        setItems((prev) => [newItem, ...prev]);
        return newItem;
    }, []);

    const editItem = useCallback(async (id: string, updates: { title?: string; description?: string }) => {
        const updated = await updateDoLaterItem(id, updates);
        if (updated) {
            setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        }
        return updated;
    }, []);

    const toggleItem = useCallback(async (id: string) => {
        const updated = await toggleDoLaterItem(id);
        if (updated) {
            setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        }
        return updated;
    }, []);

    const removeItem = useCallback(async (id: string) => {
        await deleteDoLaterItem(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    // Derived data
    const activeItems = items.filter((item) => !item.isCompleted);
    const completedItems = items.filter((item) => item.isCompleted);

    return {
        items,
        activeItems,
        completedItems,
        isLoading,
        addItem,
        editItem,
        toggleItem,
        removeItem,
        reload: loadItems,
    };
}

/**
 * Hook for managing the Do Later monitoring settings.
 * Handles Screen Time authorization, app selection, and monitoring toggle.
 */
export function useDoLaterMonitoring() {
    const [isEnabled, setIsEnabled] = useState(false);
    const [familySelection, setFamilySelection] = useState<string | null>(null);
    const [authStatus, setAuthStatus] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Load settings on mount
    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = useCallback(async () => {
        setIsLoading(true);
        const [enabled, selection] = await Promise.all([
            isDoLaterMonitoringEnabled(),
            getFamilyActivitySelection(),
        ]);
        setIsEnabled(enabled);
        setFamilySelection(selection);
        setIsLoading(false);
    }, []);

    const requestAuthorization = useCallback(async () => {
        const status = await requestScreenTimeAuthorization();
        setAuthStatus(status);
        return status;
    }, []);

    const toggleMonitoring = useCallback(async (enabled: boolean) => {
        setIsEnabled(enabled);
        await setDoLaterMonitoringEnabled(enabled);

        if (enabled && familySelection) {
            await startAppMonitoring(familySelection);
        } else {
            await stopAppMonitoring();
        }
    }, [familySelection]);

    const updateAppSelection = useCallback(async (selection: string | null) => {
        setFamilySelection(selection);
        await setFamilyActivitySelection(selection);

        // If monitoring is enabled and we have a new selection, restart monitoring
        if (isEnabled && selection) {
            await startAppMonitoring(selection);
        }
    }, [isEnabled]);

    return {
        isEnabled,
        familySelection,
        authStatus,
        isLoading,
        requestAuthorization,
        toggleMonitoring,
        updateAppSelection,
        reload: loadSettings,
    };
}
