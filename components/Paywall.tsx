import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { PurchasesPackage } from 'react-native-purchases';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadingDots } from './ui/LoadingDots';
import { useSubscriptionContext } from './SubscriptionProvider';

interface PaywallProps {
    visible: boolean;
    onClose: () => void;
    onPurchaseSuccess?: () => void;
}

export function Paywall({ visible, onClose, onPurchaseSuccess }: PaywallProps) {
    const { packages, isLoading, error, purchase, restore, refresh } = useSubscriptionContext();
    const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
    const [isPurchasing, setIsPurchasing] = useState(false);

    useEffect(() => {
        if (visible) {
            refresh();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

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
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <HapticTouchable onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={24} color="#6b7280" />
                    </HapticTouchable>
                </View>

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={styles.iconCircle}>
                            <Ionicons name="star" size={40} color="#FFFFFF" />
                        </View>
                        <Text style={styles.title}>Upgrade to Premium</Text>
                        <Text style={styles.subtitle}>
                            Unlock all features and take your productivity to the next level
                        </Text>
                    </View>

                    {/* Features List */}
                    <View style={styles.featuresCard}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <View style={styles.featuresContent}>
                            {features.map((feature, index) => (
                                <View key={index} style={styles.featureRow}>
                                    <View style={styles.featureIcon}>
                                        <Ionicons name={feature.icon as any} size={20} color="#18181b" />
                                    </View>
                                    <Text style={styles.featureText}>{feature.text}</Text>
                                    <Ionicons name="checkmark-circle" size={22} color="#22c55e" />
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Loading State */}
                    {isLoading && !isPurchasing && (
                        <View style={styles.loadingContainer}>
                            <LoadingDots color="#18181b" size={8} dotSpacing={8} />
                            <Text style={styles.loadingText}>Loading plans...</Text>
                        </View>
                    )}

                    {/* Error State */}
                    {error && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    {/* Package Selection */}
                    {!isLoading && packages.length > 0 && (
                        <View style={styles.packagesContainer}>
                            {packages.map(pkg => (
                                <HapticTouchable
                                    key={pkg.identifier}
                                    style={[
                                        styles.packageCard,
                                        selectedPackage?.identifier === pkg.identifier && styles.packageCardSelected,
                                    ]}
                                    onPress={() => setSelectedPackage(pkg)}
                                    activeOpacity={0.7}
                                >
                                    {Platform.OS === 'ios' && (
                                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                    )}
                                    <View style={styles.packageContent}>
                                        <View style={styles.packageInfo}>
                                            <Text style={styles.packageTitle}>{pkg.product.title}</Text>
                                            <Text style={styles.packagePrice}>
                                                {formatPrice(pkg)} {formatPeriod(pkg)}
                                            </Text>
                                        </View>
                                        <View
                                            style={[
                                                styles.radioButton,
                                                selectedPackage?.identifier === pkg.identifier && styles.radioButtonSelected,
                                            ]}
                                        >
                                            {selectedPackage?.identifier === pkg.identifier && (
                                                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                            )}
                                        </View>
                                    </View>
                                </HapticTouchable>
                            ))}
                        </View>
                    )}

                    {/* No packages available */}
                    {!isLoading && packages.length === 0 && !error && (
                        <View style={styles.noPackagesContainer}>
                            <Text style={styles.noPackagesText}>
                                No subscription plans available at the moment.
                            </Text>
                        </View>
                    )}
                </ScrollView>

                {/* Bottom Actions */}
                <View style={styles.bottomActions}>
                    {/* Purchase Button */}
                    <HapticTouchable
                        style={[
                            styles.purchaseButton,
                            (isPurchasing || !selectedPackage) && styles.disabledButton,
                        ]}
                        onPress={handlePurchase}
                        disabled={isPurchasing || !selectedPackage}
                        activeOpacity={0.7}
                    >
                        {isPurchasing ? (
                            <LoadingDots color="#FFFFFF" size={6} dotSpacing={6} />
                        ) : (
                            <Text style={styles.purchaseButtonText}>
                                {selectedPackage ? `Subscribe for ${formatPrice(selectedPackage)}` : 'Select a Plan'}
                            </Text>
                        )}
                    </HapticTouchable>

                    {/* Restore Button */}
                    <HapticTouchable
                        style={styles.restoreButton}
                        onPress={handleRestore}
                        disabled={isPurchasing}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.restoreButtonText}>Restore Purchases</Text>
                    </HapticTouchable>

                    {/* Terms */}
                    <Text style={styles.termsText}>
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
        backgroundColor: '#f2f2f2',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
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
        borderRadius: 20,
        backgroundColor: '#18181b',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 8,
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: 20,
        color: '#6b7280',
    },
    // Features Card
    featuresCard: {
        borderRadius: 20,
        marginBottom: 24,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.04,
                shadowRadius: 12,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    featuresContent: {
        padding: 20,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    featureIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#f2f2f2',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    featureText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    // Loading
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#6b7280',
    },
    // Error
    errorContainer: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 16,
        backgroundColor: '#fef2f2',
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    errorText: {
        color: '#dc2626',
        fontSize: 14,
        textAlign: 'center',
        fontWeight: '500',
    },
    // Packages
    packagesContainer: {
        gap: 12,
    },
    packageCard: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 2,
        borderColor: 'transparent',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.04,
                shadowRadius: 12,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    packageCardSelected: {
        borderColor: '#18181b',
    },
    packageContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
    },
    packageInfo: {
        flex: 1,
    },
    packageTitle: {
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 4,
        color: '#111827',
    },
    packagePrice: {
        fontSize: 15,
        fontWeight: '600',
        color: '#18181b',
    },
    radioButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#d1d5db',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f2f2f2',
    },
    radioButtonSelected: {
        borderColor: '#18181b',
        backgroundColor: '#18181b',
    },
    noPackagesContainer: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    noPackagesText: {
        fontSize: 14,
        textAlign: 'center',
        color: '#6b7280',
    },
    // Bottom Actions
    bottomActions: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        backgroundColor: '#f2f2f2',
    },
    purchaseButton: {
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        backgroundColor: '#18181b',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
            },
            android: {
                elevation: 6,
            },
        }),
    },
    disabledButton: {
        opacity: 0.4,
    },
    purchaseButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '700',
    },
    restoreButton: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    restoreButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#6b7280',
    },
    termsText: {
        fontSize: 11,
        textAlign: 'center',
        lineHeight: 16,
        marginTop: 8,
        color: '#9ca3af',
    },
});
