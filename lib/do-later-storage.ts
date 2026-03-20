/**
 * Do Later Storage
 * Local-only storage for "Do Later" items using AsyncStorage.
 * Items are simple tasks with title + optional description (plain text with auto-link detection).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const DO_LATER_ITEMS_KEY = '@do_later_items';

export interface DoLaterItem {
    id: string;
    title: string;
    description?: string; // Plain text — URLs are auto-detected in the UI
    isCompleted: boolean;
    completedAt?: number;
    createdAt: number;
}

/**
 * Generate a unique ID for a new Do Later item
 */
function generateId(): string {
    return Crypto.randomUUID();
}

/**
 * Get all Do Later items from storage
 */
export async function getDoLaterItems(): Promise<DoLaterItem[]> {
    try {
        const raw = await AsyncStorage.getItem(DO_LATER_ITEMS_KEY);
        if (!raw) return [];
        return JSON.parse(raw) as DoLaterItem[];
    } catch (error) {
        console.error('Failed to load Do Later items:', error);
        return [];
    }
}

/**
 * Save the full list of Do Later items to storage
 */
async function saveDoLaterItems(items: DoLaterItem[]): Promise<void> {
    try {
        await AsyncStorage.setItem(DO_LATER_ITEMS_KEY, JSON.stringify(items));
    } catch (error) {
        console.error('Failed to save Do Later items:', error);
    }
}

/**
 * Create a new Do Later item
 */
export async function createDoLaterItem(
    title: string,
    description?: string
): Promise<DoLaterItem> {
    const items = await getDoLaterItems();
    const newItem: DoLaterItem = {
        id: generateId(),
        title,
        description: description || undefined,
        isCompleted: false,
        createdAt: Date.now(),
    };
    items.unshift(newItem); // Add to top
    await saveDoLaterItems(items);
    return newItem;
}

/**
 * Update a Do Later item
 */
export async function updateDoLaterItem(
    id: string,
    updates: Partial<Pick<DoLaterItem, 'title' | 'description'>>
): Promise<DoLaterItem | null> {
    const items = await getDoLaterItems();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;

    items[index] = { ...items[index], ...updates };
    await saveDoLaterItems(items);
    return items[index];
}

/**
 * Toggle completion status of a Do Later item
 */
export async function toggleDoLaterItem(id: string): Promise<DoLaterItem | null> {
    const items = await getDoLaterItems();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const item = items[index];
    item.isCompleted = !item.isCompleted;
    item.completedAt = item.isCompleted ? Date.now() : undefined;
    await saveDoLaterItems(items);
    return item;
}

/**
 * Delete a Do Later item permanently
 */
export async function deleteDoLaterItem(id: string): Promise<void> {
    const items = await getDoLaterItems();
    const filtered = items.filter((item) => item.id !== id);
    await saveDoLaterItems(filtered);
}

/**
 * Get a random active (not completed) Do Later item.
 * Used by the app monitor to show a notification.
 */
export async function getRandomActiveDoLaterItem(): Promise<DoLaterItem | null> {
    const items = await getDoLaterItems();
    const active = items.filter((item) => !item.isCompleted);
    if (active.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * active.length);
    return active[randomIndex];
}

/**
 * Get count of active (not completed) Do Later items
 */
export async function getActiveDoLaterCount(): Promise<number> {
    const items = await getDoLaterItems();
    return items.filter((item) => !item.isCompleted).length;
}
