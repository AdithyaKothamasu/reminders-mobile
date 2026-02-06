import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { haptics } from '../../utils/haptics';

export default function SignInScreen() {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const { signIn } = useAuthActions();
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [error, setError] = useState('');

    const handleRequestOtp = async () => {
        if (!email.trim()) {
            setError('Please enter your email');
            return;
        }

        try {
            setLoading(true);
            setError('');
            haptics.light();

            await signIn('resend-otp', { email: email.trim() });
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
        if (!otp.trim()) {
            setError('Please enter the verification code');
            return;
        }

        try {
            setLoading(true);
            setError('');
            haptics.light();

            await signIn('resend-otp', { email: email.trim(), code: otp.trim() });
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
                <View style={styles.content}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="mail-open-outline" size={56} color={colors.textSecondary} />
                    </View>
                    <Text style={[styles.title, { color: colors.text }]}>Check your inbox</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        We&apos;ve sent a 6-digit code to{'\n'}
                        <Text style={[styles.email, { color: colors.text }]}>{email}</Text>
                    </Text>

                    {/* OTP Input Card */}
                    <View style={styles.inputCard}>
                        {Platform.OS === 'ios' && (
                            <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                        )}
                        <TextInput
                            style={styles.otpInput}
                            placeholder="000000"
                            placeholderTextColor="#d1d5db"
                            value={otp}
                            onChangeText={setOtp}
                            keyboardType="number-pad"
                            textContentType='oneTimeCode'
                            autoComplete='sms-otp'
                            maxLength={6}
                            autoFocus
                        />
                    </View>

                    {error ? <Text style={styles.error}>{error}</Text> : null}

                    <TouchableOpacity
                        style={[styles.button, (loading || otp.length < 6) && styles.buttonDisabled]}
                        onPress={handleVerifyOtp}
                        disabled={loading || otp.length < 6}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel="Verify code"
                    >
                        <Text style={styles.buttonText}>
                            {loading ? 'Verifying...' : 'Verify Code'}
                        </Text>
                    </TouchableOpacity>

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
                        <Text style={styles.link}>Use different email</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleRequestOtp}
                        disabled={loading}
                        style={styles.resendContainer}
                        accessibilityRole="button"
                        accessibilityLabel="Resend verification code"
                    >
                        <Text style={styles.resendLink}>Resend code</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        );
    }

    // Email Entry Screen
    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: colors.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name="notifications-outline" size={56} color={colors.textSecondary} />
                </View>

                <Text style={[styles.title, { color: colors.text }]}>Welcome back</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    Sign in to sync your reminders{'\n'}across all your devices
                </Text>

                {/* Email Input Card */}
                <View style={styles.inputCard}>
                    {Platform.OS === 'ios' && (
                        <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    )}
                    <TextInput
                        style={styles.input}
                        placeholder="you@example.com"
                        placeholderTextColor="#9ca3af"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoComplete="email"
                        autoCorrect={false}
                    />
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <TouchableOpacity
                    style={[styles.button, (loading || !email.trim()) && styles.buttonDisabled]}
                    onPress={handleRequestOtp}
                    disabled={loading || !email.trim()}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with email"
                >
                    <Text style={styles.buttonText}>
                        {loading ? 'Sending...' : 'Continue with Email'}
                    </Text>
                </TouchableOpacity>

                <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
                    By continuing, you agree to our{'\n'}
                    <Text style={[styles.privacyLink, { color: colors.text }]}>Terms of Service</Text> and{' '}
                    <Text style={[styles.privacyLink, { color: colors.text }]}>Privacy Policy</Text>
                </Text>
            </View>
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
        paddingHorizontal: 32,
    },
    iconContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
        letterSpacing: -0.5,
        color: '#111827',
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 17,
        textAlign: 'center',
        marginBottom: 40,
        lineHeight: 24,
    },
    // Input Card
    inputCard: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.8)' : '#FFFFFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        marginBottom: 16,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.06,
                shadowRadius: 12,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    input: {
        fontSize: 17,
        fontWeight: '500',
        color: '#111827',
        paddingVertical: 18,
        paddingHorizontal: 20,
    },
    otpInput: {
        textAlign: 'center',
        fontSize: 32,
        letterSpacing: 12,
        fontWeight: '700',
        color: '#111827',
        paddingVertical: 20,
        paddingHorizontal: 20,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    error: {
        fontSize: 14,
        fontWeight: '500',
        color: '#dc2626',
        textAlign: 'center',
        marginBottom: 16,
    },
    // Button
    button: {
        backgroundColor: '#18181b',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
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
        fontSize: 17,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    // Links
    linkContainer: {
        marginTop: 28,
    },
    link: {
        fontSize: 16,
        color: '#111827',
        textAlign: 'center',
        fontWeight: '600',
    },
    resendContainer: {
        marginTop: 16,
    },
    resendLink: {
        fontSize: 15,
        color: '#6b7280',
        textAlign: 'center',
        fontWeight: '500',
    },
    email: {
        fontWeight: '700',
    },
    // Privacy
    privacyText: {
        fontSize: 13,
        textAlign: 'center',
        marginTop: 32,
        lineHeight: 20,
    },
    privacyLink: {
        fontWeight: '600',
    },
});
