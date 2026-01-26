import * as Crypto from 'expo-crypto';
import { getTimezone } from '../utils/date';

/**
 * Offline-first sync utilities for Last-Write-Wins conflict resolution
 */

export interface SyncMetadata {
    clientId: string;
    updatedAt: number;
    timezone: string;
}

/**
 * Generate a unique client ID for a new entity
 */
export function generateClientId(): string {
    return Crypto.randomUUID();
}

/**
 * Get current timestamp in milliseconds
 */
export function getCurrentTimestamp(): number {
    return Date.now();
}

/**
 * Create sync metadata for a mutation
 */
export function createSyncMetadata(): SyncMetadata {
    return {
        clientId: generateClientId(),
        updatedAt: getCurrentTimestamp(),
        timezone: getTimezone(),
    };
}

/**
 * Update sync metadata (preserves clientId, updates timestamp)
 */
export function updateSyncMetadata(clientId: string): Omit<SyncMetadata, 'clientId'> {
    return {
        updatedAt: getCurrentTimestamp(),
        timezone: getTimezone(),
    };
}

/**
 * Check if local change should override remote (Last-Write-Wins)
 * Returns true if local timestamp is newer
 */
export function shouldOverrideRemote(
    localTimestamp: number,
    remoteTimestamp: number
): boolean {
    return localTimestamp > remoteTimestamp;
}

/**
 * Merge local and remote changes using LWW
 */
export function mergeLWW<T extends { updatedAt: number }>(
    local: T | null,
    remote: T | null
): T | null {
    if (!local) return remote;
    if (!remote) return local;

    return shouldOverrideRemote(local.updatedAt, remote.updatedAt) ? local : remote;
}
