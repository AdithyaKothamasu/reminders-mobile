import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { PurchasesPackage } from 'react-native-purchases';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../constants/Colors';
import { useSubscriptionContext } from './SubscriptionProvider';

interface PaywallProps {
    visible: boolean;
    onClose: () => void;
    onPurchaseSuccess?: () => void;
}

export function Paywall({ visible, onClose, onPurchaseSuccess }: PaywallProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { packages, isLoading, error, purchase, restore, refresh } = useSubscriptionContext();
    const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
    const [isPurchasing, setIsPurchasing] = useState(false);

    useEffect(() => {
        if (visible) {
            refresh();
        }
    }, [visible, refresh]);

    // Auto-select first package
    useEffect(() => {
        if (packages.length > 0 && !selectedPackage) {
            setSelectedPackage(packages[0]);
        }
    }, [packages, selectedPackage]);

    const handlePurchase = async () => {
        if (!selectedPackage) return;

        setIsPurchasing(true);
        const success = await purchase(selectedPackage);
        setIsPurchasing(false);

        if (success) {
            Alert.alert('Success!', 'Welcome to Premium! Enjoy all the features.', [
                { text: 'OK', onPress: onPurchaseSuccess || onClose },
            ]);
        }
    };

    const handleRestore = async () => {
        setIsPurchasing(true);
        const success = await restore();
        setIsPurchasing(false);

        if (success) {
            Alert.alert('Restored!', 'Your purchases have been restored.', [
                { text: 'OK', onPress: onPurchaseSuccess || onClose },
            ]);
        } else {
            Alert.alert('No Purchases Found', 'We could not find any previous purchases to restore.');
        }
    };

    const formatPrice = (pkg: PurchasesPackage) => {
        return pkg.product.priceString;
    };

    const formatPeriod = (pkg: PurchasesPackage) => {
        const identifier = pkg.packageType;
        switch (identifier) {
            case 'WEEKLY':
                return 'per week';
            case 'MONTHLY':
                return 'per month';
            case 'ANNUAL':
                return 'per year';
            case 'LIFETIME':
                return 'one time';
            default:
                return '';
        }
    };

    const features = [
        { icon: 'infinite', text: 'Unlimited Reminders' },
        { icon: 'color-palette', text: 'Custom Themes & Icons' },
        { icon: 'cloud', text: 'Cloud Sync Across Devices' },
        { icon: 'notifications', text: 'Advanced Notifications' },
        { icon: 'shield-checkmark', text: 'Priority Support' },
    ];

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={28} color={colors.text} />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={[styles.iconCircle, { backgroundColor: colors.tint }]}>
                            <Ionicons name="star" size={40} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.title, { color: colors.text }]}>Upgrade to Premium</Text>
                        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                            Unlock all features and take your productivity to the next level
                        </Text>
                    </View>

                    {/* Features List */}
                    <View style={[styles.featuresContainer, { backgroundColor: colors.cardBackground }]}>
                        {features.map((feature, index) => (
                            <View key={index} style={styles.featureRow}>
                                <View style={[styles.featureIcon, { backgroundColor: colors.tint + '20' }]}>
                                    <Ionicons name={feature.icon as any} size={20} color={colors.tint} />
                                </View>
                                <Text style={[styles.featureText, { color: colors.text }]}>{feature.text}</Text>
                                <Ionicons name="checkmark-circle" size={22} color={colors.tint} />
                            </View>
                        ))}
                    </View>

                    {/* Loading State */}
                    {isLoading && !isPurchasing && (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={colors.tint} />
                            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                                Loading plans...
                            </Text>
                        </View>
                    )}

                    {/* Error State */}
                    {error && (
                        <View style={[styles.errorContainer, { backgroundColor: '#FFE5E5' }]}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    {/* Package Selection */}
                    {!isLoading && packages.length > 0 && (
                        <View style={styles.packagesContainer}>
                            {packages.map(pkg => (
                                <TouchableOpacity
                                    key={pkg.identifier}
                                    style={[
                                        styles.packageCard,
                                        { backgroundColor: colors.cardBackground },
                                        selectedPackage?.identifier === pkg.identifier && {
                                            borderColor: colors.tint,
                                            borderWidth: 2,
                                        },
                                    ]}
                                    onPress={() => setSelectedPackage(pkg)}
                                >
                                    <View style={styles.packageInfo}>
                                        <Text style={[styles.packageTitle, { color: colors.text }]}>
                                            {pkg.product.title}
                                        </Text>
                                        <Text style={[styles.packagePrice, { color: colors.tint }]}>
                                            {formatPrice(pkg)} {formatPeriod(pkg)}
                                        </Text>
                                    </View>
                                    <View
                                        style={[
                                            styles.radioButton,
                                            selectedPackage?.identifier === pkg.identifier
                                                ? { backgroundColor: colors.tint }
                                                : { borderColor: colors.textSecondary, borderWidth: 2 },
                                        ]}
                                    >
                                        {selectedPackage?.identifier === pkg.identifier && (
                                            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    {/* No packages available */}
                    {!isLoading && packages.length === 0 && !error && (
                        <View style={styles.noPackagesContainer}>
                            <Text style={[styles.noPackagesText, { color: colors.textSecondary }]}>
                                No subscription plans available at the moment.
                            </Text>
                        </View>
                    )}
                </ScrollView>

                {/* Bottom Actions */}
                <View style={[styles.bottomActions, { borderTopColor: colors.cardBackground }]}>
                    {/* Purchase Button */}
                    <TouchableOpacity
                        style={[
                            styles.purchaseButton,
                            { backgroundColor: colors.tint },
                            (isPurchasing || !selectedPackage) && styles.disabledButton,
                        ]}
                        onPress={handlePurchase}
                        disabled={isPurchasing || !selectedPackage}
                    >
                        {isPurchasing ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.purchaseButtonText}>
                                {selectedPackage ? `Subscribe for ${formatPrice(selectedPackage)}` : 'Select a Plan'}
                            </Text>
                        )}
                    </TouchableOpacity>

                    {/* Restore Button */}
                    <TouchableOpacity style={styles.restoreButton} onPress={handleRestore} disabled={isPurchasing}>
                        <Text style={[styles.restoreButtonText, { color: colors.tint }]}>Restore Purchases</Text>
                    </TouchableOpacity>

                    {/* Terms */}
                    <Text style={[styles.termsText, { color: colors.textSecondary }]}>
                        By subscribing, you agree to our Terms of Service and Privacy Policy. Subscriptions
                        automatically renew unless cancelled at least 24 hours before the end of the current period.
                    </Text>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    closeButton: {
        padding: 8,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    titleSection: {
        alignItems: 'center',
        marginBottom: 24,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 20,
    },
    featuresContainer: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    featureIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    featureText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
    },
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
    },
    errorContainer: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    errorText: {
        color: '#D32F2F',
        fontSize: 14,
        textAlign: 'center',
    },
    packagesContainer: {
        gap: 12,
    },
    packageCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    packageInfo: {
        flex: 1,
    },
    packageTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    packagePrice: {
        fontSize: 14,
        fontWeight: '500',
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    noPackagesContainer: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    noPackagesText: {
        fontSize: 14,
        textAlign: 'center',
    },
    bottomActions: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
    },
    purchaseButton: {
        height: 52,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    disabledButton: {
        opacity: 0.6,
    },
    purchaseButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '600',
    },
    restoreButton: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    restoreButtonText: {
        fontSize: 15,
        fontWeight: '500',
    },
    termsText: {
        fontSize: 11,
        textAlign: 'center',
        lineHeight: 16,
        marginTop: 8,
    },
});
