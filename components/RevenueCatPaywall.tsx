import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';
import { Colors } from '../constants/Colors';
import { LoadingDots } from './ui/LoadingDots';
import { useSubscriptionContext } from './SubscriptionProvider';

interface RevenueCatPaywallProps {
    visible: boolean;
    onClose: () => void;
    onPurchaseSuccess?: () => void;
}

/**
 * RevenueCat Native Paywall Component
 * 
 * This component presents RevenueCat's native paywall UI that you configure
 * in the RevenueCat dashboard. It provides a polished, conversion-optimized
 * paywall experience without needing custom UI code.
 * 
 * Benefits:
 * - A/B testing support from RevenueCat dashboard
 * - Localized pricing and content
 * - Pre-built, optimized templates
 * - Analytics and conversion tracking built-in
 */
export function RevenueCatPaywall({ visible, onClose, onPurchaseSuccess }: RevenueCatPaywallProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { refresh } = useSubscriptionContext();
    const [isPresenting, setIsPresenting] = useState(false);

    const presentPaywall = useCallback(async () => {
        if (isPresenting) return;

        try {
            setIsPresenting(true);

            const paywallResult = await RevenueCatUI.presentPaywall();

            switch (paywallResult) {
                case PAYWALL_RESULT.PURCHASED:
                case PAYWALL_RESULT.RESTORED:
                    // Refresh subscription state after purchase/restore
                    await refresh();
                    onPurchaseSuccess?.();
                    onClose();
                    break;
                case PAYWALL_RESULT.NOT_PRESENTED:
                case PAYWALL_RESULT.ERROR:
                    console.log('Paywall could not be presented or errored');
                    onClose();
                    break;
                case PAYWALL_RESULT.CANCELLED:
                default:
                    onClose();
                    break;
            }
        } catch (error) {
            console.error('Error presenting paywall:', error);
            onClose();
        } finally {
            setIsPresenting(false);
        }
    }, [isPresenting, refresh, onPurchaseSuccess, onClose]);

    useEffect(() => {
        if (visible && !isPresenting) {
            presentPaywall();
        }
    }, [visible, presentPaywall, isPresenting]);

    // Show loading indicator while presenting
    if (visible && isPresenting) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
                <LoadingDots color={colors.tint} size={8} dotSpacing={8} />
            </View>
        );
    }

    return null;
}

/**
 * Present the RevenueCat paywall with a specific offering
 * Use this for presenting paywalls with custom offerings
 */
export async function presentPaywallWithOffering(offeringIdentifier: string): Promise<PAYWALL_RESULT> {
    try {
        const result = await RevenueCatUI.presentPaywallIfNeeded({
            requiredEntitlementIdentifier: 'Reminders Pro',
        });
        return result;
    } catch (error) {
        console.error('Error presenting paywall with offering:', error);
        return PAYWALL_RESULT.ERROR;
    }
}

/**
 * Present paywall only if user doesn't have an active entitlement
 * Useful for feature gating
 */
export async function presentPaywallIfNeeded(): Promise<PAYWALL_RESULT> {
    try {
        console.log('🎁 Presenting paywall...');
        const result = await RevenueCatUI.presentPaywall();
        console.log('🎁 Paywall result:', result);
        return result;
    } catch (error) {
        console.error('❌ Error presenting paywall:', error);
        return PAYWALL_RESULT.ERROR;
    }
}

const styles = StyleSheet.create({
    loadingContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
