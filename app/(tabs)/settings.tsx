import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomerCenter } from '../../components/CustomerCenter';
import { Paywall } from '../../components/Paywall';
import { SnoozeSettingsSheet } from '../../components/SnoozeSettingsSheet';
import { useSubscriptionContext } from '../../components/SubscriptionProvider';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { ENTITLEMENT_ID } from '../../lib/revenuecat';

export default function SettingsScreen() {
    const { signOut } = useAuthActions();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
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
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
            </View>

            <ScrollView style={styles.content}>
                {/* Premium Section */}
                <View style={[styles.section, { backgroundColor: colors.cardBackground }]}>
                    <TouchableOpacity
                        style={styles.row}
                        onPress={() => isPremium ? setShowCustomerCenter(true) : setShowPaywall(true)}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: isPremium ? '#FFD700' : colors.tint }]}>
                            <Ionicons name={isPremium ? 'star' : 'star-outline'} size={20} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>
                                {isPremium ? 'Manage Subscription' : 'Upgrade to Premium'}
                            </Text>
                            {subscriptionLoading ? (
                                <ActivityIndicator size="small" color={colors.textSecondary} />
                            ) : isPremium ? (
                                <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>
                                    {getSubscriptionInfo()}
                                </Text>
                            ) : (
                                <Text style={[styles.rowSubtext, { color: colors.tint }]}>
                                    Unlock all features
                                </Text>
                            )}
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                        {isPremium && (
                            <View style={[styles.premiumBadge, { backgroundColor: '#FFD700' }]}>
                                <Text style={styles.premiumBadgeText}>PRO</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* General Settings Section */}
                <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>GENERAL</Text>
                <View style={[styles.section, { backgroundColor: colors.cardBackground }]}>
                    <TouchableOpacity style={styles.row}>
                        <View style={[styles.iconContainer, { backgroundColor: '#FF3B30' }]}>
                            <Ionicons name="notifications" size={20} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.rowText, { color: colors.text }]}>Notifications</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.row} onPress={handleSnoozePress}>
                        <View style={[styles.iconContainer, { backgroundColor: '#5856D6' }]}>
                            <Ionicons name="time" size={20} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>Customize Snooze</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>
                                Configure notification snooze options
                            </Text>
                        </View>
                        {!isPremium && (
                            <Ionicons name="lock-closed" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
                        )}
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Support Section */}
                <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>SUPPORT</Text>
                <View style={[styles.section, { backgroundColor: colors.cardBackground }]}>
                    <TouchableOpacity
                        style={styles.row}
                        onPress={() => setShowPaywall(true)}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#007AFF' }]}>
                            <Ionicons name="refresh" size={20} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.rowText, { color: colors.text }]}>Restore Purchases</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Debug Section - Only in DEV mode */}
                {__DEV__ && (
                    <>
                        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>DEBUG</Text>
                        <View style={[styles.section, { backgroundColor: colors.cardBackground }]}>
                            <View style={styles.row}>
                                <View style={[styles.iconContainer, { backgroundColor: '#FF9500' }]}>
                                    <Ionicons name="bug" size={20} color="#FFFFFF" />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={[styles.rowText, { color: colors.text }]}>Simulate Premium</Text>
                                    <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>
                                        Test premium features without subscription
                                    </Text>
                                </View>
                                <Switch
                                    value={isDebugPremium}
                                    onValueChange={(value) => setDebugPremium(value)}
                                    trackColor={{ false: colors.border, true: colors.tint }}
                                />
                            </View>
                        </View>
                    </>
                )}

                <View style={styles.sectionContainer}>
                    <Button
                        title="Sign Out"
                        onPress={() => signOut()}
                        variant="destructive"
                    />
                </View>

                {/* Version Info */}
                <Text style={[styles.versionText, { color: colors.textSecondary }]}>
                    Version 1.0.0
                </Text>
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
    },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    title: {
        fontSize: 34,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    sectionHeader: {
        fontSize: 13,
        fontWeight: '600',
        marginTop: 24,
        marginBottom: 8,
        marginHorizontal: 16,
        letterSpacing: 0.5,
    },
    sectionContainer: {
        marginTop: 32,
        paddingHorizontal: 16,
    },
    section: {
        borderRadius: 10,
        marginHorizontal: 16,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    rowContent: {
        flex: 1,
    },
    iconContainer: {
        width: 28,
        height: 28,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    rowText: {
        fontSize: 17,
    },
    rowSubtext: {
        fontSize: 13,
        marginTop: 2,
    },
    premiumBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    premiumBadgeText: {
        color: '#000000',
        fontSize: 12,
        fontWeight: '700',
    },
    versionText: {
        textAlign: 'center',
        fontSize: 13,
        marginTop: 32,
        marginBottom: 16,
    },
});
