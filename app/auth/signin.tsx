import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { haptics } from '../../utils/haptics';

const APPLE_REVIEW_LOGIN_ENABLED = process.env.EXPO_PUBLIC_APPLE_REVIEW_LOGIN_ENABLED === 'true';
const APPLE_REVIEW_EMAIL = process.env.EXPO_PUBLIC_APPLE_REVIEW_EMAIL?.trim().toLowerCase();

function normalizeEmail(value: string): string {
    return value.trim().toLowerCase();
}

// Premium theme colors matching welcome screen
function getThemeColors(isDark: boolean) {
    if (isDark) {
        return {
            background: '#0a0a0a',
            surface: '#141414',
            surfaceElevated: '#1a1a1a',
            text: '#FFFFFF',
            textSecondary: '#a1a1aa',
            textMuted: '#52525b',
            border: 'rgba(255, 255, 255, 0.08)',
            buttonBg: '#FFFFFF',
            buttonText: '#000000',
            inputBg: 'rgba(255, 255, 255, 0.06)',
            inputBorder: 'rgba(255, 255, 255, 0.10)',
            error: '#ef4444',
            accent: '#3b82f6',
        };
    }
    return {
        background: '#fafaf9',
        surface: '#FFFFFF',
        surfaceElevated: '#FFFFFF',
        text: '#09090b',
        textSecondary: '#3f3f46',
        textMuted: '#71717a',
        border: 'rgba(0, 0, 0, 0.06)',
        buttonBg: '#18181b',
        buttonText: '#FFFFFF',
        inputBg: '#FFFFFF',
        inputBorder: 'rgba(0, 0, 0, 0.08)',
        error: '#dc2626',
        accent: '#2563eb',
    };
}

export default function SignInScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const colors = getThemeColors(isDark);
    const insets = useSafeAreaInsets();
    const { signIn } = useAuthActions();
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [error, setError] = useState('');
    const normalizedEmail = normalizeEmail(email);
    const isAppleReviewFlow =
        APPLE_REVIEW_LOGIN_ENABLED &&
        !!APPLE_REVIEW_EMAIL &&
        normalizedEmail === APPLE_REVIEW_EMAIL;

    const handleRequestOtp = async () => {
        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setError('Please enter your email');
            return;
        }

        try {
            setLoading(true);
            setError('');
            haptics.light();

            if (isAppleReviewFlow) {
                setOtpSent(true);
                haptics.success();
                return;
            }

            await signIn('resend-otp', { email: trimmedEmail });
            setOtpSent(true);
            haptics.success();
        } catch (err) {
            console.error('Request OTP error:', err);
            setError('Failed to send verification code. Please try again.');
            haptics.error();
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        const trimmedOtp = otp.trim();
        if (!trimmedOtp) {
            setError('Please enter the verification code');
            return;
        }

        try {
            setLoading(true);
            setError('');
            haptics.light();

            if (isAppleReviewFlow) {
                await signIn('apple-review', { identifier: normalizedEmail, otp: trimmedOtp });
            } else {
                await signIn('resend-otp', { email: email.trim(), code: trimmedOtp });
            }
            haptics.success();
        } catch (err) {
            console.error('Verify OTP error:', err);
            setError('Invalid verification code. Please try again.');
            haptics.error();
        } finally {
            setLoading(false);
        }
    };

    // OTP Verification Screen
    if (otpSent) {
        return (
            <KeyboardAvoidingView
                style={[styles.container, { backgroundColor: colors.background }]}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <Animated.View
                    entering={FadeIn.duration(300)}
                    style={[styles.content, { paddingTop: insets.top + 40 }]}
                >
                    {/* Icon */}
                    <Animated.View
                        entering={FadeInDown.delay(100).duration(500)}
                        style={[styles.iconContainer, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
                    >
                        <Ionicons name="mail-open-outline" size={32} color={colors.textSecondary} />
                    </Animated.View>

                    {/* Title */}
                    <Animated.Text
                        entering={FadeInUp.delay(200).duration(500)}
                        style={[styles.title, { color: colors.text }]}
                    >
                        {isAppleReviewFlow ? 'Enter code' : 'Check your inbox'}
                    </Animated.Text>

                    {/* Subtitle */}
                    <Animated.Text
                        entering={FadeInUp.delay(250).duration(500)}
                        style={[styles.subtitle, { color: colors.textSecondary }]}
                    >
                        {isAppleReviewFlow ? 'Enter the 6-digit code for' : "We've sent a 6-digit code to"}
                        {'\n'}
                        <Text style={[styles.emailHighlight, { color: colors.text }]}>{email}</Text>
                    </Animated.Text>

                    {/* OTP Input Card */}
                    <Animated.View
                        entering={FadeInUp.delay(300).duration(500)}
                        style={[
                            styles.inputCard,
                            {
                                backgroundColor: colors.inputBg,
                                borderColor: colors.inputBorder,
                            },
                            !isDark && styles.inputCardLight,
                        ]}
                    >
                        {Platform.OS === 'ios' && isDark && (
                            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                        )}
                        <TextInput
                            style={[styles.otpInput, { color: colors.text }]}
                            placeholder="000000"
                            placeholderTextColor={colors.textMuted}
                            value={otp}
                            onChangeText={setOtp}
                            keyboardType="number-pad"
                            textContentType='oneTimeCode'
                            autoComplete='sms-otp'
                            maxLength={6}
                            autoFocus
                        />
                    </Animated.View>

                    {error ? (
                        <Animated.Text
                            entering={FadeIn.duration(200)}
                            style={[styles.error, { color: colors.error }]}
                        >
                            {error}
                        </Animated.Text>
                    ) : null}

                    {/* Verify Button */}
                    <Animated.View entering={FadeInUp.delay(350).duration(500)}>
                        <TouchableOpacity
                            style={[
                                styles.button,
                                { backgroundColor: colors.buttonBg },
                                (loading || otp.length < 6) && styles.buttonDisabled
                            ]}
                            onPress={handleVerifyOtp}
                            disabled={loading || otp.length < 6}
                            activeOpacity={0.8}
                            accessibilityRole="button"
                            accessibilityLabel="Verify code"
                        >
                            <Text style={[styles.buttonText, { color: colors.buttonText }]}>
                                {loading ? 'Verifying...' : 'Verify Code'}
                            </Text>
                            {!loading && <Ionicons name="arrow-forward" size={18} color={colors.buttonText} />}
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Secondary Actions */}
                    <Animated.View entering={FadeInUp.delay(400).duration(500)} style={styles.secondaryActions}>
                        <TouchableOpacity
                            onPress={() => {
                                setOtpSent(false);
                                setOtp('');
                                setError('');
                            }}
                            style={styles.linkContainer}
                            accessibilityRole="button"
                            accessibilityLabel="Use different email"
                        >
                            <Text style={[styles.link, { color: colors.textSecondary }]}>Use different email</Text>
                        </TouchableOpacity>

                        {isAppleReviewFlow ? (
                            <Text style={[styles.reviewHint, { color: colors.textMuted }]}>
                                Use the static review code provided in App Store Connect review notes.
                            </Text>
                        ) : (
                            <TouchableOpacity
                                onPress={handleRequestOtp}
                                disabled={loading}
                                style={styles.resendContainer}
                                accessibilityRole="button"
                                accessibilityLabel="Resend verification code"
                            >
                                <Text style={[styles.resendLink, { color: colors.textMuted }]}>
                                    Didn&apos;t receive it? <Text style={{ color: colors.accent }}>Resend</Text>
                                </Text>
                            </TouchableOpacity>
                        )}
                    </Animated.View>
                </Animated.View>
            </KeyboardAvoidingView>
        );
    }

    // Email Entry Screen
    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <Animated.View
                entering={FadeIn.duration(300)}
                style={[styles.content, { paddingTop: insets.top + 40 }]}
            >
                {/* Logo */}
                <Animated.Image
                    entering={FadeInDown.delay(100).duration(500)}
                    source={require('../../assets/images/mono-logo.png')}
                    style={styles.logoImage}
                />

                {/* Title */}
                <Animated.Text
                    entering={FadeInUp.delay(200).duration(500)}
                    style={[styles.title, { color: colors.text }]}
                >
                    Welcome To mono
                </Animated.Text>

                {/* Subtitle */}
                <Animated.Text
                    entering={FadeInUp.delay(250).duration(500)}
                    style={[styles.subtitle, { color: colors.textSecondary }]}
                >
                    Sign in to sync your reminders{'\n'}across all your devices
                </Animated.Text>

                {/* Email Input Card */}
                <Animated.View
                    entering={FadeInUp.delay(300).duration(500)}
                    style={[
                        styles.inputCard,
                        {
                            backgroundColor: colors.inputBg,
                            borderColor: colors.inputBorder,
                        },
                        !isDark && styles.inputCardLight,
                    ]}
                >
                    {Platform.OS === 'ios' && isDark && (
                        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                    )}
                    <View style={styles.inputRow}>
                        <Ionicons name="mail-outline" size={20} color={colors.textMuted} />
                        <TextInput
                            style={[styles.input, { color: colors.text }]}
                            placeholder="you@example.com"
                            placeholderTextColor={colors.textMuted}
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            autoCorrect={false}
                        />
                    </View>
                </Animated.View>

                {error ? (
                    <Animated.Text
                        entering={FadeIn.duration(200)}
                        style={[styles.error, { color: colors.error }]}
                    >
                        {error}
                    </Animated.Text>
                ) : null}

                {/* Continue Button */}
                <Animated.View entering={FadeInUp.delay(350).duration(500)}>
                    <TouchableOpacity
                        style={[
                            styles.button,
                            { backgroundColor: colors.buttonBg },
                            (loading || !email.trim()) && styles.buttonDisabled
                        ]}
                        onPress={handleRequestOtp}
                        disabled={loading || !email.trim()}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel="Continue with email"
                    >
                        <Text style={[styles.buttonText, { color: colors.buttonText }]}>
                            {loading ? 'Sending...' : 'Continue'}
                        </Text>
                        {!loading && <Ionicons name="arrow-forward" size={18} color={colors.buttonText} />}
                    </TouchableOpacity>
                </Animated.View>

                {/* Privacy Policy */}
                <Animated.Text
                    entering={FadeInUp.delay(400).duration(500)}
                    style={[styles.privacyText, { color: colors.textMuted }]}
                >
                    By continuing, you agree to our{'\n'}
                    <Text style={[styles.privacyLink, { color: colors.textSecondary }]}>Terms of Service</Text> and{' '}
                    <Text style={[styles.privacyLink, { color: colors.textSecondary }]}>Privacy Policy</Text>
                </Animated.Text>
            </Animated.View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 28,
    },
    // Icon
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginBottom: 28,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    // Typography
    logoImage: {
        width: 80,
        height: 80,
        borderRadius: 14,
        alignSelf: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        letterSpacing: -0.8,
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '400',
        textAlign: 'center',
        marginBottom: 36,
        lineHeight: 24,
    },
    emailHighlight: {
        fontWeight: '600',
    },
    // Input Card
    inputCard: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        marginBottom: 16,
    },
    inputCardLight: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.04,
                shadowRadius: 8,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        paddingVertical: 16,
    },
    otpInput: {
        textAlign: 'center',
        fontSize: 28,
        letterSpacing: 8,
        fontWeight: '600',
        paddingVertical: 18,
        paddingHorizontal: 20,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    error: {
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: 16,
    },
    // Button
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 14,
        paddingVertical: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.12,
                shadowRadius: 12,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    buttonDisabled: {
        opacity: 0.4,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    // Secondary Actions
    secondaryActions: {
        marginTop: 24,
        alignItems: 'center',
    },
    linkContainer: {
        paddingVertical: 8,
    },
    link: {
        fontSize: 15,
        fontWeight: '500',
        textAlign: 'center',
    },
    resendContainer: {
        marginTop: 12,
        paddingVertical: 8,
    },
    resendLink: {
        fontSize: 14,
        textAlign: 'center',
        fontWeight: '400',
    },
    reviewHint: {
        marginTop: 16,
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    // Privacy
    privacyText: {
        fontSize: 13,
        textAlign: 'center',
        marginTop: 28,
        lineHeight: 20,
    },
    privacyLink: {
        fontWeight: '500',
    },
});

