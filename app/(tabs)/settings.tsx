import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomerCenter } from '../../components/CustomerCenter';
import { Paywall } from '../../components/Paywall';
import { SnoozeSettingsSheet } from '../../components/SnoozeSettingsSheet';
import { useSubscriptionContext } from '../../components/SubscriptionProvider';
import { ENTITLEMENT_ID } from '../../lib/revenuecat';

export default function SettingsScreen() {
    const router = useRouter();
    const { signOut } = useAuthActions();
    const {
        isPremium,
        isLoading: subscriptionLoading,
        customerInfo,
        isDebugPremium,
        setDebugPremium,
    } = useSubscriptionContext();
    const [showPaywall, setShowPaywall] = useState(false);
    const [showCustomerCenter, setShowCustomerCenter] = useState(false);
    const [showSnoozeSettings, setShowSnoozeSettings] = useState(false);

    // Get subscription expiration date if available
    const getSubscriptionInfo = () => {
        if (!isPremium || !customerInfo) return null;
        const premiumEntitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];
        if (premiumEntitlement?.expirationDate) {
            const expDate = new Date(premiumEntitlement.expirationDate);
            return `Renews ${expDate.toLocaleDateString()}`;
        }
        return 'Active';
    };

    const handleSnoozePress = () => {
        if (isPremium) {
            setShowSnoozeSettings(true);
        } else {
            setShowPaywall(true);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header matching main screen design */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                >
                    <Ionicons name="chevron-back" size={24} color="#111827" />
                </TouchableOpacity>
                <Text style={styles.title}>Settings</Text>
                <View style={styles.backButton} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Premium Section - Featured Card */}
                <TouchableOpacity
                    style={styles.premiumCard}
                    onPress={() => isPremium ? setShowCustomerCenter(true) : setShowPaywall(true)}
                    activeOpacity={0.7}
                >
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.premiumCardContent}>
                        <View style={[styles.premiumIconContainer, isPremium && styles.premiumIconActive]}>
                            <Ionicons name={isPremium ? 'star' : 'star-outline'} size={24} color="#FFFFFF" />
                        </View>
                        <View style={styles.premiumTextContainer}>
                            <View style={styles.premiumTitleRow}>
                                <Text style={styles.premiumTitle}>
                                    {isPremium ? 'Premium Active' : 'Upgrade to Premium'}
                                </Text>
                                {isPremium && (
                                    <View style={styles.proBadge}>
                                        <Text style={styles.proBadgeText}>PRO</Text>
                                    </View>
                                )}
                            </View>
                            {subscriptionLoading ? (
                                <ActivityIndicator size="small" color="#6b7280" />
                            ) : (
                                <Text style={styles.premiumSubtitle}>
                                    {isPremium ? getSubscriptionInfo() : 'Unlock all features'}
                                </Text>
                            )}
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                    </View>
                </TouchableOpacity>

                {/* General Settings Section */}
                <Text style={styles.sectionHeader}>GENERAL</Text>
                <View style={styles.section}>
                    <TouchableOpacity style={styles.row} activeOpacity={0.7}>
                        <View style={[styles.iconContainer, { backgroundColor: '#ef4444' }]}>
                            <Ionicons name="notifications" size={18} color="#FFFFFF" />
                        </View>
                        <Text style={styles.rowText}>Notifications</Text>
                        <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                    </TouchableOpacity>

                    <View style={styles.separator} />

                    <TouchableOpacity style={styles.row} onPress={handleSnoozePress} activeOpacity={0.7}>
                        <View style={[styles.iconContainer, { backgroundColor: '#8b5cf6' }]}>
                            <Ionicons name="time" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={styles.rowText}>Customize Snooze</Text>
                            <Text style={styles.rowSubtext}>Configure notification snooze</Text>
                        </View>
                        {!isPremium && (
                            <Ionicons name="lock-closed" size={14} color="#9ca3af" style={{ marginRight: 8 }} />
                        )}
                        <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                    </TouchableOpacity>
                </View>

                {/* Support Section */}
                <Text style={styles.sectionHeader}>SUPPORT</Text>
                <View style={styles.section}>
                    <TouchableOpacity
                        style={styles.row}
                        onPress={() => setShowPaywall(true)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#3b82f6' }]}>
                            <Ionicons name="refresh" size={18} color="#FFFFFF" />
                        </View>
                        <Text style={styles.rowText}>Restore Purchases</Text>
                        <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
                    </TouchableOpacity>
                </View>

                {/* Debug Section - Only in DEV mode */}
                {__DEV__ && (
                    <>
                        <Text style={styles.sectionHeader}>DEBUG</Text>
                        <View style={styles.section}>
                            <View style={styles.row}>
                                <View style={[styles.iconContainer, { backgroundColor: '#f59e0b' }]}>
                                    <Ionicons name="bug" size={18} color="#FFFFFF" />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={styles.rowText}>Simulate Premium</Text>
                                    <Text style={styles.rowSubtext}>Test premium features</Text>
                                </View>
                                <Switch
                                    value={isDebugPremium}
                                    onValueChange={(value) => setDebugPremium(value)}
                                    trackColor={{ false: '#e5e7eb', true: '#18181b' }}
                                    thumbColor={isDebugPremium ? '#FFFFFF' : '#FFFFFF'}
                                />
                            </View>
                        </View>
                    </>
                )}

                {/* Sign Out Button */}
                <TouchableOpacity
                    style={styles.signOutButton}
                    onPress={() => signOut()}
                    activeOpacity={0.7}
                >
                    <Text style={styles.signOutText}>Sign Out</Text>
                </TouchableOpacity>

                {/* Version Info */}
                <Text style={styles.versionText}>Version 1.0.0</Text>
            </ScrollView>

            {/* Paywall Modal */}
            <Paywall
                visible={showPaywall}
                onClose={() => setShowPaywall(false)}
                onPurchaseSuccess={() => setShowPaywall(false)}
            />

            {/* Customer Center for subscription management */}
            <CustomerCenter
                visible={showCustomerCenter}
                onClose={() => setShowCustomerCenter(false)}
            />

            {/* Snooze Settings Sheet */}
            <SnoozeSettingsSheet
                visible={showSnoozeSettings}
                onClose={() => setShowSnoozeSettings(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f2f2f2',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
        letterSpacing: -0.5,
        color: '#111827',
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    // Premium Card
    premiumCard: {
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.08,
                shadowRadius: 24,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    premiumCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    premiumIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#6b7280',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    premiumIconActive: {
        backgroundColor: '#eab308',
    },
    premiumTextContainer: {
        flex: 1,
    },
    premiumTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    premiumTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#111827',
    },
    premiumSubtitle: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 2,
    },
    proBadge: {
        backgroundColor: '#eab308',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    proBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#000000',
        letterSpacing: 0.5,
    },
    // Section Header
    sectionHeader: {
        fontSize: 12,
        fontWeight: '700',
        color: '#9ca3af',
        marginTop: 28,
        marginBottom: 10,
        marginLeft: 4,
        letterSpacing: 0.8,
    },
    // Section Card
    section: {
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderRadius: 16,
        overflow: 'hidden',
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
    separator: {
        height: 1,
        backgroundColor: '#e5e7eb',
        marginLeft: 56,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
    },
    rowContent: {
        flex: 1,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    rowText: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        color: '#111827',
    },
    rowSubtext: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 1,
    },
    // Sign Out Button
    signOutButton: {
        marginTop: 32,
        backgroundColor: '#fef2f2',
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    signOutText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#dc2626',
    },
    // Version
    versionText: {
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '500',
        color: '#9ca3af',
        marginTop: 24,
        marginBottom: 40,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
});
