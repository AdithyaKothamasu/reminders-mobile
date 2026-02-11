import { useConvexAuth } from 'convex/react';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import {
    ENTITLEMENT_ID,
    getCustomerInfo,
    getPackages,
    initializeRevenueCat,
    loginRevenueCat,
    logoutRevenueCat,
    purchasePackage,
    restorePurchases,
} from '../lib/revenuecat';
import { getDebugPremium, setDebugPremium as saveDebugPremium } from '../lib/snooze-settings';

interface SubscriptionContextValue {
    isInitialized: boolean;
    isLoading: boolean;
    isPremium: boolean;
    isDebugPremium: boolean;
    customerInfo: CustomerInfo | null;
    packages: PurchasesPackage[];
    error: string | null;
    purchase: (pkg: PurchasesPackage) => Promise<boolean>;
    restore: () => Promise<boolean>;
    refresh: () => Promise<void>;
    setDebugPremium: (enabled: boolean) => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(undefined);

interface SubscriptionProviderProps {
    children: React.ReactNode;
    userId?: string;
}

export function SubscriptionProvider({ children, userId }: SubscriptionProviderProps) {
    const [isInitialized, setIsInitialized] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isPremium, setIsPremium] = useState(false);
    const [isDebugPremium, setIsDebugPremium] = useState(false);
    const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
    const [packages, setPackages] = useState<PurchasesPackage[]>([]);
    const [error, setError] = useState<string | null>(null);

    // Initialize RevenueCat when component mounts
    useEffect(() => {
        async function init() {
            try {
                await initializeRevenueCat(userId);
                setIsInitialized(true);

                // If user ID is provided, log them in
                if (userId) {
                    await loginRevenueCat(userId);
                }

                // Load debug premium state
                const debugPremium = await getDebugPremium();
                setIsDebugPremium(debugPremium);

                // Load initial state
                await loadState();
            } catch (err: any) {
                console.error('Failed to initialize subscription provider:', err);
                setError(err.message || 'Failed to initialize');
                setIsLoading(false);
            }
        }

        init();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once on mount

    // Track previous userId to detect login/logout changes
    const prevUserIdRef = React.useRef<string | undefined>(userId);

    // Handle user ID changes (login/logout) - only after initial mount
    useEffect(() => {
        if (!isInitialized) return;

        const prevUserId = prevUserIdRef.current;
        prevUserIdRef.current = userId;

        // Skip if this is the initial mount (same as initial value)
        if (prevUserId === undefined && userId === undefined) {
            return;
        }

        async function syncUser() {
            if (userId && userId !== prevUserId) {
                // User logged in or changed
                await loginRevenueCat(userId);
                await loadState();
            } else if (!userId && prevUserId) {
                // User logged out (was logged in, now not)
                await logoutRevenueCat();
                await loadState();
            }
        }

        syncUser();
    }, [userId, isInitialized]);

    const loadState = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            // Get customer info and packages in parallel
            // Note: We only call getCustomerInfo once to avoid rate limiting (429 errors)
            const [info, availablePackages] = await Promise.all([
                getCustomerInfo(),
                getPackages(),
            ]);

            // Derive premium status from customer info instead of making another API call
            const premium = info?.entitlements?.active?.[ENTITLEMENT_ID] !== undefined;

            setIsPremium(premium);
            setCustomerInfo(info);
            setPackages(availablePackages);
        } catch (err: any) {
            setError(err.message || 'Failed to load subscription state');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const purchase = useCallback(async (pkg: PurchasesPackage): Promise<boolean> => {
        setIsLoading(true);
        setError(null);

        const result = await purchasePackage(pkg);

        if (result.success && result.customerInfo) {
            const premium = result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
            setIsPremium(premium);
            setCustomerInfo(result.customerInfo);
            setIsLoading(false);
            return true;
        } else {
            if (result.error !== 'cancelled') {
                setError(result.error || null);
            }
            setIsLoading(false);
            return false;
        }
    }, []);

    const restore = useCallback(async (): Promise<boolean> => {
        setIsLoading(true);
        setError(null);

        const result = await restorePurchases();

        if (result.success && result.customerInfo) {
            const premium = result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
            setIsPremium(premium);
            setCustomerInfo(result.customerInfo);
            setIsLoading(false);
            return true;
        } else {
            setError(result.error || null);
            setIsLoading(false);
            return false;
        }
    }, []);

    const handleSetDebugPremium = useCallback(async (enabled: boolean) => {
        await saveDebugPremium(enabled);
        setIsDebugPremium(enabled);
    }, []);

    // Compute effective premium status (actual premium OR debug premium in dev mode)
    const effectivePremium = isPremium || (__DEV__ && isDebugPremium);

    return (
        <SubscriptionContext.Provider
            value={{
                isInitialized,
                isLoading,
                isPremium: effectivePremium,
                isDebugPremium,
                customerInfo,
                packages,
                error,
                purchase,
                restore,
                refresh: loadState,
                setDebugPremium: handleSetDebugPremium,
            }}
        >
            {children}
        </SubscriptionContext.Provider>
    );
}

/**
 * Hook to access subscription context
 */
export function useSubscriptionContext(): SubscriptionContextValue {
    const context = useContext(SubscriptionContext);
    if (!context) {
        throw new Error('useSubscriptionContext must be used within a SubscriptionProvider');
    }
    return context;
}

/**
 * Wrapper component that integrates with Convex Auth
 */
export function ConvexSubscriptionProvider({ children }: { children: React.ReactNode }) {
    const { isAuthenticated } = useConvexAuth();
    // Note: You'll need to get the actual user ID from your auth system
    // For now, we'll use undefined for unauthenticated users
    const userId = isAuthenticated ? undefined : undefined; // Replace with actual user ID

    return <SubscriptionProvider userId={userId}>{children}</SubscriptionProvider>;
}
