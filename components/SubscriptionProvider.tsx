import { useConvexAuth } from 'convex/react';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import {
    checkPremiumAccess,
    ENTITLEMENT_ID,
    getCustomerInfo,
    getPackages,
    initializeRevenueCat,
    loginRevenueCat,
    logoutRevenueCat,
    purchasePackage,
    restorePurchases,
} from '../lib/revenuecat';

interface SubscriptionContextValue {
    isInitialized: boolean;
    isLoading: boolean;
    isPremium: boolean;
    customerInfo: CustomerInfo | null;
    packages: PurchasesPackage[];
    error: string | null;
    purchase: (pkg: PurchasesPackage) => Promise<boolean>;
    restore: () => Promise<boolean>;
    refresh: () => Promise<void>;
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

                // Load initial state
                await loadState();
            } catch (err: any) {
                console.error('Failed to initialize subscription provider:', err);
                setError(err.message || 'Failed to initialize');
                setIsLoading(false);
            }
        }

        init();
    }, [userId]);

    // Handle user ID changes (login/logout)
    useEffect(() => {
        if (!isInitialized) return;

        async function syncUser() {
            if (userId) {
                await loginRevenueCat(userId);
            } else {
                await logoutRevenueCat();
            }
            await loadState();
        }

        syncUser();
    }, [userId, isInitialized]);

    const loadState = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const [premium, info, availablePackages] = await Promise.all([
                checkPremiumAccess(),
                getCustomerInfo(),
                getPackages(),
            ]);

            setIsPremium(premium);
            setCustomerInfo(info);
            setPackages(availablePackages);
        } catch (err: any) {
            setError(err.message || 'Failed to load subscription state');
        } finally {
            setIsLoading(false);
        }
    };

    const purchase = async (pkg: PurchasesPackage): Promise<boolean> => {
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
    };

    const restore = async (): Promise<boolean> => {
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
    };

    return (
        <SubscriptionContext.Provider
            value={{
                isInitialized,
                isLoading,
                isPremium,
                customerInfo,
                packages,
                error,
                purchase,
                restore,
                refresh: loadState,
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
