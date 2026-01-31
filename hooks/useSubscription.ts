import { useCallback, useEffect, useState } from 'react';
import { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import {
    checkPremiumAccess,
    ENTITLEMENT_ID,
    getCustomerInfo,
    getPackages,
    purchasePackage,
    restorePurchases,
} from '../lib/revenuecat';

export interface SubscriptionState {
    isLoading: boolean;
    isPremium: boolean;
    customerInfo: CustomerInfo | null;
    packages: PurchasesPackage[];
    error: string | null;
}

export interface UseSubscriptionReturn extends SubscriptionState {
    purchase: (pkg: PurchasesPackage) => Promise<boolean>;
    restore: () => Promise<boolean>;
    refresh: () => Promise<void>;
}

/**
 * Hook for managing subscription state and operations
 */
export function useSubscription(): UseSubscriptionReturn {
    const [state, setState] = useState<SubscriptionState>({
        isLoading: true,
        isPremium: false,
        customerInfo: null,
        packages: [],
        error: null,
    });

    // Load initial subscription state
    const loadSubscriptionState = useCallback(async () => {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        try {
            const [isPremium, customerInfo, packages] = await Promise.all([
                checkPremiumAccess(),
                getCustomerInfo(),
                getPackages(),
            ]);

            setState({
                isLoading: false,
                isPremium,
                customerInfo,
                packages,
                error: null,
            });
        } catch (error: any) {
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: error.message || 'Failed to load subscription state',
            }));
        }
    }, []);

    useEffect(() => {
        loadSubscriptionState();
    }, [loadSubscriptionState]);

    // Purchase a package
    const purchase = useCallback(async (pkg: PurchasesPackage): Promise<boolean> => {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        const result = await purchasePackage(pkg);

        if (result.success && result.customerInfo) {
            const isPremium = result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
            setState(prev => ({
                ...prev,
                isLoading: false,
                isPremium,
                customerInfo: result.customerInfo,
            }));
            return true;
        } else {
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: result.error === 'cancelled' ? null : result.error || null,
            }));
            return false;
        }
    }, []);

    // Restore purchases
    const restore = useCallback(async (): Promise<boolean> => {
        setState(prev => ({ ...prev, isLoading: true, error: null }));

        const result = await restorePurchases();

        if (result.success && result.customerInfo) {
            const isPremium = result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
            setState(prev => ({
                ...prev,
                isLoading: false,
                isPremium,
                customerInfo: result.customerInfo,
            }));
            return true;
        } else {
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: result.error || null,
            }));
            return false;
        }
    }, []);

    return {
        ...state,
        purchase,
        restore,
        refresh: loadSubscriptionState,
    };
}

/**
 * Simple hook to check premium status only
 */
export function usePremiumStatus(): { isPremium: boolean; isLoading: boolean } {
    const [isPremium, setIsPremium] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        checkPremiumAccess()
            .then(setIsPremium)
            .finally(() => setIsLoading(false));
    }, []);

    return { isPremium, isLoading };
}
