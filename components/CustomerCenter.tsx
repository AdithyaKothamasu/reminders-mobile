import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import RevenueCatUI from 'react-native-purchases-ui';
import { Colors } from '../constants/Colors';
import { LoadingDots } from './ui/LoadingDots';
import { useSubscriptionContext } from './SubscriptionProvider';

interface CustomerCenterProps {
    visible: boolean;
    onClose: () => void;
}

/**
 * RevenueCat Customer Center Component
 * 
 * The Customer Center provides a self-service portal for subscribers to:
 * - View their subscription status
 * - Cancel subscriptions
 * - Request refunds
 * - Restore purchases
 * - Contact support
 * 
 * This reduces support tickets and improves user experience.
 * Configure the Customer Center in your RevenueCat dashboard.
 */
export function CustomerCenter({ visible, onClose }: CustomerCenterProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { refresh } = useSubscriptionContext();
    const [isPresenting, setIsPresenting] = useState(false);

    const presentCustomerCenter = useCallback(async () => {
        if (isPresenting) return;

        try {
            setIsPresenting(true);

            await RevenueCatUI.presentCustomerCenter();

            // Refresh subscription state after customer center closes
            // as user might have cancelled or changed subscription
            await refresh();
            onClose();
        } catch (error) {
            console.error('Error presenting customer center:', error);
            onClose();
        } finally {
            setIsPresenting(false);
        }
    }, [isPresenting, refresh, onClose]);

    useEffect(() => {
        if (visible && !isPresenting) {
            presentCustomerCenter();
        }
    }, [visible, presentCustomerCenter, isPresenting]);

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
 * Programmatically present the Customer Center
 * Useful for showing from navigation or button press
 */
export async function presentCustomerCenter(): Promise<void> {
    try {
        await RevenueCatUI.presentCustomerCenter();
    } catch (error) {
        console.error('Error presenting customer center:', error);
        throw error;
    }
}

const styles = StyleSheet.create({
    loadingContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
