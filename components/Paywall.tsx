import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Modal,
    Platform,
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
        { icon: 'cloud', text: 'Cloud Sync Across Devices' },
        { icon: 'repeat', text: 'Powerful Recurring Reminders' },
        { icon: 'time', text: 'Custom Snooze' },
        { icon: 'rocket', text: 'Notification Actions' },
    ];

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <HapticTouchable onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={20} color="#6b7280" />
                    </HapticTouchable>
                </View>

                <View style={styles.content}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={styles.iconCircle}>
                            <Image 
                                source={require('@/assets/images/icon.png')} 
                                style={styles.logoImage}
                            />
                        </View>
                        <Text style={styles.title}>Upgrade to Premium</Text>
                        <Text style={styles.subtitle}>
                            Unlock all features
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
                                        <Ionicons name={feature.icon as any} size={18} color="#18181b" />
                                    </View>
                                    <Text style={styles.featureText}>{feature.text}</Text>
                                    <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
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
                </View>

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
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    titleSection: {
        alignItems: 'center',
        marginBottom: 12,
    },
    iconCircle: {
        width: 60,
        height: 60,
        borderRadius: 16,
        backgroundColor: '#18181b',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        overflow: 'hidden',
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
    logoImage: {
        width: 60,
        height: 60,
        resizeMode: 'contain',
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 4,
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        color: '#6b7280',
    },
    // Features Card
    featuresCard: {
        borderRadius: 16,
        marginBottom: 12,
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
        padding: 14,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    featureIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#f2f2f2',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    featureText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#111827',
    },
    // Loading
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    loadingText: {
        marginTop: 8,
        fontSize: 13,
        color: '#6b7280',
    },
    // Error
    errorContainer: {
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
        backgroundColor: '#fef2f2',
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    errorText: {
        color: '#dc2626',
        fontSize: 13,
        textAlign: 'center',
        fontWeight: '500',
    },
    // Packages
    packagesContainer: {
        gap: 8,
    },
    packageCard: {
        borderRadius: 14,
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
        padding: 14,
    },
    packageInfo: {
        flex: 1,
    },
    packageTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 3,
        color: '#111827',
    },
    packagePrice: {
        fontSize: 14,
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
        paddingVertical: 20,
    },
    noPackagesText: {
        fontSize: 13,
        textAlign: 'center',
        color: '#6b7280',
    },
    // Bottom Actions
    bottomActions: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 8,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        backgroundColor: '#f2f2f2',
    },
    purchaseButton: {
        height: 50,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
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
        fontSize: 16,
        fontWeight: '700',
    },
    restoreButton: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    restoreButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#6b7280',
    },
    termsText: {
        fontSize: 9,
        textAlign: 'center',
        lineHeight: 13,
        marginTop: 4,
        color: '#9ca3af',
    },
});
