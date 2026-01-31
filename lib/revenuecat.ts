import { Platform } from 'react-native';
import Purchases, { CustomerInfo, LOG_LEVEL, PurchasesPackage } from 'react-native-purchases';

// RevenueCat API keys - you'll need to replace these with your actual keys from the RevenueCat dashboard
const REVENUECAT_API_KEY_IOS = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS || '';
const REVENUECAT_API_KEY_ANDROID = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID || '';

// Entitlement ID - this is the identifier you set up in RevenueCat for premium access
export const ENTITLEMENT_ID = 'Reminders Pro';

/**
 * Initialize RevenueCat SDK
 * Call this once when the app starts
 */
export async function initializeRevenueCat(userId?: string): Promise<void> {
    const apiKey = Platform.OS === 'ios' ? REVENUECAT_API_KEY_IOS : REVENUECAT_API_KEY_ANDROID;

    if (!apiKey) {
        console.warn('⚠️ RevenueCat API key not configured. Subscriptions will not work.');
        return;
    }

    try {
        // Set log level for debugging (change to LOG_LEVEL.ERROR in production)
        Purchases.setLogLevel(LOG_LEVEL.DEBUG);

        // Configure RevenueCat with the platform-specific API key
        await Purchases.configure({
            apiKey,
            appUserID: userId || null, // Use null for anonymous users
        });

        console.log('✅ RevenueCat initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize RevenueCat:', error);
    }
}

/**
 * Log in a user to RevenueCat (call when user signs in)
 */
export async function loginRevenueCat(userId: string): Promise<CustomerInfo | null> {
    try {
        const { customerInfo } = await Purchases.logIn(userId);
        console.log('✅ RevenueCat user logged in:', userId);
        return customerInfo;
    } catch (error) {
        console.error('❌ Failed to login to RevenueCat:', error);
        return null;
    }
}

/**
 * Log out user from RevenueCat (call when user signs out)
 */
export async function logoutRevenueCat(): Promise<void> {
    try {
        await Purchases.logOut();
        console.log('✅ RevenueCat user logged out');
    } catch (error) {
        console.error('❌ Failed to logout from RevenueCat:', error);
    }
}

/**
 * Get current customer info
 */
export async function getCustomerInfo(): Promise<CustomerInfo | null> {
    try {
        const customerInfo = await Purchases.getCustomerInfo();
        return customerInfo;
    } catch (error) {
        console.error('❌ Failed to get customer info:', error);
        return null;
    }
}

/**
 * Check if user has premium access
 */
export async function checkPremiumAccess(): Promise<boolean> {
    try {
        const customerInfo = await Purchases.getCustomerInfo();
        return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    } catch (error) {
        console.error('❌ Failed to check premium access:', error);
        return false;
    }
}

/**
 * Get available subscription packages
 */
export async function getPackages(): Promise<PurchasesPackage[]> {
    try {
        const offerings = await Purchases.getOfferings();
        if (offerings.current && offerings.current.availablePackages.length > 0) {
            return offerings.current.availablePackages;
        }
        return [];
    } catch (error) {
        console.error('❌ Failed to get offerings:', error);
        return [];
    }
}

/**
 * Purchase a subscription package
 */
export async function purchasePackage(pkg: PurchasesPackage): Promise<{ success: boolean; customerInfo: CustomerInfo | null; error?: string }> {
    try {
        const { customerInfo } = await Purchases.purchasePackage(pkg);
        const isPremium = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

        if (isPremium) {
            console.log('✅ Purchase successful - Premium access granted');
            return { success: true, customerInfo };
        } else {
            return { success: false, customerInfo, error: 'Purchase completed but premium access not granted' };
        }
    } catch (error: any) {
        // Handle user cancellation separately
        if (error.userCancelled) {
            console.log('ℹ️ Purchase cancelled by user');
            return { success: false, customerInfo: null, error: 'cancelled' };
        }
        console.error('❌ Purchase failed:', error);
        return { success: false, customerInfo: null, error: error.message || 'Purchase failed' };
    }
}

/**
 * Restore previous purchases
 */
export async function restorePurchases(): Promise<{ success: boolean; customerInfo: CustomerInfo | null; error?: string }> {
    try {
        const customerInfo = await Purchases.restorePurchases();
        const isPremium = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

        if (isPremium) {
            console.log('✅ Purchases restored - Premium access granted');
            return { success: true, customerInfo };
        } else {
            return { success: false, customerInfo, error: 'No previous purchases found' };
        }
    } catch (error: any) {
        console.error('❌ Restore failed:', error);
        return { success: false, customerInfo: null, error: error.message || 'Restore failed' };
    }
}
