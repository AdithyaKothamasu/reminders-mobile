import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomerCenter } from '../../components/CustomerCenter';
import { Paywall } from '../../components/Paywall';
import { SnoozeSettingsSheet } from '../../components/SnoozeSettingsSheet';
import { useSubscriptionContext } from '../../components/SubscriptionProvider';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { LoadingDots } from '../../components/ui/LoadingDots';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { useDockSettings } from '../../hooks/useDockSettings';
import { useDoLaterMonitoring } from '../../hooks/useDoLater';
import { useThemeSettings } from '../../hooks/useThemeSettings';
import { ENTITLEMENT_ID } from '../../lib/revenuecat';
import type { ThemePreference } from '../../lib/theme-settings';

export default function SettingsScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';
    const { signOut } = useAuthActions();
    const {
        isPremium,
        isLoading: subscriptionLoading,
        customerInfo,
        isDebugPremium,
        setDebugPremium,
    } = useSubscriptionContext();
    const { showTagsInDock, setShowTagsInDock } = useDockSettings();
    const { themePreference, setThemePreference } = useThemeSettings();
    const [showPaywall, setShowPaywall] = useState(false);
    const [showCustomerCenter, setShowCustomerCenter] = useState(false);
    const [showSnoozeSettings, setShowSnoozeSettings] = useState(false);
    const {
        isEnabled: doLaterEnabled,
        toggleMonitoring: toggleDoLaterMonitoring,
        requestAuthorization: requestDoLaterAuth,
        authStatus: doLaterAuthStatus,
    } = useDoLaterMonitoring();

    const themeOptions: { label: string; value: ThemePreference; icon: string }[] = [
        { label: 'Light', value: 'light', icon: 'sunny' },
        { label: 'Dark', value: 'dark', icon: 'moon' },
        { label: 'System', value: 'system', icon: 'phone-portrait' },
    ];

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

    const handleNotificationsPress = async () => {
        try {
            await Linking.openSettings();
        } catch (error) {
            console.warn('Failed to open notification settings', error);
            Alert.alert(
                'Unable to open settings',
                'Please open your system settings to configure notifications.'
            );
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header matching main screen design */}
            <View style={styles.header}>
                <HapticTouchable
                    style={styles.backButton}
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                >
                    <Ionicons name="chevron-back" size={24} color={colors.text} />
                </HapticTouchable>
                <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
                <View style={styles.backButton} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Premium Section - Featured Card */}
                <HapticTouchable
                    style={[styles.premiumCard, {
                        backgroundColor: isDark
                            ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                            : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                    }]}
                    onPress={() => isPremium ? setShowCustomerCenter(true) : setShowPaywall(true)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={isPremium ? 'Manage premium subscription' : 'Upgrade to premium'}
                >
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.premiumCardContent}>
                        <View style={[styles.premiumIconContainer, isPremium && styles.premiumIconActive]}>
                            <Ionicons name={isPremium ? 'star' : 'star-outline'} size={24} color="#FFFFFF" />
                        </View>
                        <View style={styles.premiumTextContainer}>
                            <View style={styles.premiumTitleRow}>
                                <Text style={[styles.premiumTitle, { color: colors.text }]}>
                                    {isPremium ? 'Premium Active' : 'Upgrade to Premium'}
                                </Text>
                                {isPremium && (
                                    <View style={styles.proBadge}>
                                        <Text style={styles.proBadgeText}>PRO</Text>
                                    </View>
                                )}
                            </View>
                            {subscriptionLoading ? (
                                <LoadingDots color={colors.textSecondary} size={6} dotSpacing={5} />
                            ) : (
                                <Text style={[styles.premiumSubtitle, { color: colors.textSecondary }]}>
                                    {isPremium ? getSubscriptionInfo() : 'Unlock all features'}
                                </Text>
                            )}
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </View>
                </HapticTouchable>

                {/* Appearance Section */}
                <Text style={[styles.sectionHeader, { color: colors.textTertiary }]}>APPEARANCE</Text>
                <View style={[styles.section, {
                    backgroundColor: isDark
                        ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                        : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                }]}>
                    <View style={styles.row}>
                        <View style={[styles.iconContainer, { backgroundColor: '#6366f1' }]}>
                            <Ionicons name="color-palette" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>Theme</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>Choose your preferred appearance</Text>
                        </View>
                    </View>
                    <View style={[styles.themeSelector, {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                    }]}>
                        {themeOptions.map((option) => (
                            <HapticTouchable
                                key={option.value}
                                style={[
                                    styles.themeOption,
                                    themePreference === option.value && [styles.themeOptionActive, {
                                        backgroundColor: isDark ? '#FFFFFF' : '#18181b',
                                    }],
                                ]}
                                onPress={() => setThemePreference(option.value)}
                                activeOpacity={0.7}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: themePreference === option.value }}
                                accessibilityLabel={`${option.label} theme`}
                            >
                                <Ionicons
                                    name={option.icon as any}
                                    size={16}
                                    color={themePreference === option.value
                                        ? (isDark ? '#18181b' : '#FFFFFF')
                                        : colors.textSecondary
                                    }
                                />
                                <Text style={[
                                    styles.themeOptionText,
                                    {
                                        color: themePreference === option.value
                                            ? (isDark ? '#18181b' : '#FFFFFF')
                                            : colors.textSecondary
                                    },
                                ]}>
                                    {option.label}
                                </Text>
                            </HapticTouchable>
                        ))}
                    </View>
                </View>

                {/* General Settings Section */}
                <Text style={[styles.sectionHeader, { color: colors.textTertiary }]}>GENERAL</Text>
                <View style={[styles.section, {
                    backgroundColor: isDark
                        ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                        : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                }]}>
                    <HapticTouchable
                        style={styles.row}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Notification settings"
                        onPress={handleNotificationsPress}
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#ef4444' }]}>
                            <Ionicons name="notifications" size={18} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.rowText, { color: colors.text }]}>Notifications</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </HapticTouchable>

                    <View style={[styles.separator, { backgroundColor: colors.separator }]} />

                    <HapticTouchable
                        style={styles.row}
                        onPress={handleSnoozePress}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Customize snooze"
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#8b5cf6' }]}>
                            <Ionicons name="time" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>Customize Snooze</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>Configure notification snooze</Text>
                        </View>
                        {!isPremium && (
                            <Ionicons name="lock-closed" size={14} color={colors.textSecondary} style={{ marginRight: 8 }} />
                        )}
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </HapticTouchable>

                    <View style={[styles.separator, { backgroundColor: colors.separator }]} />

                    <View style={styles.row}>
                        <View style={[styles.iconContainer, { backgroundColor: '#10b981' }]}>
                            <Ionicons name="pricetag" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>Tags in Dock</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>Show tag filters in the dock bar</Text>
                        </View>
                        <Switch
                            value={showTagsInDock}
                            onValueChange={setShowTagsInDock}
                            trackColor={{
                                false: isDark ? '#38383A' : '#e5e7eb',
                                true: isDark ? '#FFFFFF' : '#18181b',
                            }}
                            thumbColor={isDark && showTagsInDock ? '#18181b' : '#FFFFFF'}
                        />
                    </View>
                </View>

                {/* Do Later Section */}
                <Text style={[styles.sectionHeader, { color: colors.textTertiary }]}>DO LATER</Text>
                <View style={[styles.section, {
                    backgroundColor: isDark
                        ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                        : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                }]}>
                    <View style={styles.row}>
                        <View style={[styles.iconContainer, { backgroundColor: '#f59e0b' }]}>
                            <Ionicons name="bookmark" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>App Nudges</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>
                                Notify when you open distracting apps
                            </Text>
                        </View>
                        <Switch
                            value={doLaterEnabled}
                            onValueChange={async (value) => {
                                if (value) {
                                    const status = await requestDoLaterAuth();
                                    if (status === 'authorized') {
                                        await toggleDoLaterMonitoring(true);
                                    } else {
                                        Alert.alert(
                                            'Screen Time Access Required',
                                            'To monitor app usage, please grant Screen Time access in Settings.',
                                            [{ text: 'OK' }]
                                        );
                                    }
                                } else {
                                    await toggleDoLaterMonitoring(false);
                                }
                            }}
                            trackColor={{
                                false: isDark ? '#38383A' : '#e5e7eb',
                                true: isDark ? '#FFFFFF' : '#18181b',
                            }}
                            thumbColor={isDark && doLaterEnabled ? '#18181b' : '#FFFFFF'}
                        />
                    </View>

                    <View style={[styles.separator, { backgroundColor: colors.separator }]} />

                    <HapticTouchable
                        style={styles.row}
                        onPress={() => router.push('/(tabs)/do-later')}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Open Do Later list"
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#06b6d4' }]}>
                            <Ionicons name="list" size={18} color="#FFFFFF" />
                        </View>
                        <View style={styles.rowContent}>
                            <Text style={[styles.rowText, { color: colors.text }]}>My Do Later List</Text>
                            <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>
                                Manage saved items
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </HapticTouchable>
                </View>

                {/* Support Section */}
                <Text style={[styles.sectionHeader, { color: colors.textTertiary }]}>SUPPORT</Text>
                <View style={[styles.section, {
                    backgroundColor: isDark
                        ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                        : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                }]}>
                    <HapticTouchable
                        style={styles.row}
                        onPress={() => setShowPaywall(true)}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Restore purchases"
                    >
                        <View style={[styles.iconContainer, { backgroundColor: '#3b82f6' }]}>
                            <Ionicons name="refresh" size={18} color="#FFFFFF" />
                        </View>
                        <Text style={[styles.rowText, { color: colors.text }]}>Restore Purchases</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </HapticTouchable>
                </View>

                {/* Debug Section - Only in DEV mode */}
                {__DEV__ && (
                    <>
                        <Text style={[styles.sectionHeader, { color: colors.textTertiary }]}>DEBUG</Text>
                        <View style={[styles.section, {
                            backgroundColor: isDark
                                ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.8)' : colors.cardBackground)
                                : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF'),
                            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                        }]}>
                            <View style={styles.row}>
                                <View style={[styles.iconContainer, { backgroundColor: '#f59e0b' }]}>
                                    <Ionicons name="bug" size={18} color="#FFFFFF" />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={[styles.rowText, { color: colors.text }]}>Simulate Premium</Text>
                                    <Text style={[styles.rowSubtext, { color: colors.textSecondary }]}>Test premium features</Text>
                                </View>
                                <Switch
                                    value={isDebugPremium}
                                    onValueChange={(value) => setDebugPremium(value)}
                                    trackColor={{
                                        false: isDark ? '#38383A' : '#e5e7eb',
                                        true: isDark ? '#FFFFFF' : '#18181b',
                                    }}
                                    thumbColor={isDark && isDebugPremium ? '#18181b' : '#FFFFFF'}
                                />
                            </View>
                        </View>
                    </>
                )}

                {/* Sign Out Button */}
                <HapticTouchable
                    style={[styles.signOutButton, {
                        backgroundColor: isDark ? 'rgba(220,38,38,0.12)' : '#fef2f2',
                        borderColor: isDark ? 'rgba(220,38,38,0.25)' : '#fecaca',
                    }]}
                    onPress={() => signOut()}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Sign out"
                >
                    <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out</Text>
                </HapticTouchable>

                {/* Version Info */}
                <Text style={[styles.versionText, { color: colors.textSecondary }]}>Version 1.0.0</Text>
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
    },
    content: {
        flex: 1,
        paddingHorizontal: 16,
    },
    // Premium Card
    premiumCard: {
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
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
    },
    premiumSubtitle: {
        fontSize: 13,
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
        marginTop: 28,
        marginBottom: 10,
        marginLeft: 4,
        letterSpacing: 0.8,
    },
    // Section Card
    section: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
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
    },
    rowSubtext: {
        fontSize: 13,
        marginTop: 1,
    },
    // Sign Out Button
    signOutButton: {
        marginTop: 32,
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        borderWidth: 1,
    },
    signOutText: {
        fontSize: 16,
        fontWeight: '600',
    },
    // Version
    versionText: {
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '500',
        marginTop: 24,
        marginBottom: 40,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    // Theme Selector
    themeSelector: {
        flexDirection: 'row',
        marginHorizontal: 14,
        marginBottom: 14,
        borderRadius: 10,
        padding: 4,
    },
    themeOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 8,
        gap: 6,
    },
    themeOptionActive: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    themeOptionText: {
        fontSize: 14,
        fontWeight: '600',
    },
});
