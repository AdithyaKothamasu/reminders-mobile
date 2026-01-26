import { useAuthActions } from '@convex-dev/auth/react';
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
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { haptics } from '../../utils/haptics';

export default function SignInScreen() {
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
            // Auth state will update automatically and redirect via _layout.tsx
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
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View style={styles.content}>
                    <View style={styles.iconContainer}>
                        <Text style={styles.iconEmoji}>🔢</Text>
                    </View>
                    <Text style={styles.title}>Enter verification code</Text>
                    <Text style={styles.subtitle}>
                        We've sent an 8-digit code to{'\n'}
                        <Text style={styles.email}>{email}</Text>
                    </Text>

                    <View style={styles.form}>
                        <TextInput
                            style={[styles.input, styles.otpInput]}
                            placeholder="Enter 8-digit code"
                            placeholderTextColor={Colors.light.textSecondary}
                            value={otp}
                            onChangeText={setOtp}
                            keyboardType="number-pad"
                            maxLength={8}
                            autoFocus
                        />

                        {error ? <Text style={styles.error}>{error}</Text> : null}

                        <Button
                            title={loading ? 'Verifying...' : 'Verify Code'}
                            onPress={handleVerifyOtp}
                            loading={loading}
                            disabled={loading || otp.length < 8}
                            size="large"
                        />
                    </View>

                    <TouchableOpacity
                        onPress={() => {
                            setOtpSent(false);
                            setOtp('');
                            setError('');
                        }}
                        style={styles.backLinkContainer}
                    >
                        <Text style={styles.backLink}>Use different email</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleRequestOtp}
                        disabled={loading}
                        style={styles.resendContainer}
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
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Text style={styles.iconEmoji}>🔔</Text>
                </View>

                <Text style={styles.title}>Welcome to Reminders</Text>
                <Text style={styles.subtitle}>
                    Sign in with your email to get started
                </Text>

                <View style={styles.form}>
                    <TextInput
                        style={styles.input}
                        placeholder="Email address"
                        placeholderTextColor={Colors.light.textSecondary}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoComplete="email"
                        autoCorrect={false}
                    />

                    {error ? <Text style={styles.error}>{error}</Text> : null}

                    <Button
                        title={loading ? 'Sending...' : 'Send Verification Code'}
                        onPress={handleRequestOtp}
                        loading={loading}
                        disabled={loading || !email.trim()}
                        size="large"
                    />
                </View>

                <Text style={styles.privacyText}>
                    By continuing, you agree to our Terms of Service and Privacy Policy
                </Text>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 32,
    },
    iconContainer: {
        alignItems: 'center',
        marginBottom: 32,
    },
    iconEmoji: {
        fontSize: 72,
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        color: Colors.light.text,
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 17,
        color: Colors.light.textSecondary,
        textAlign: 'center',
        marginBottom: 48,
        lineHeight: 24,
    },
    form: {
        gap: 16,
    },
    input: {
        fontSize: 17,
        color: Colors.light.text,
        paddingVertical: 16,
        paddingHorizontal: 16,
        backgroundColor: Colors.light.cardBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.light.border,
    },
    otpInput: {
        textAlign: 'center',
        fontSize: 24,
        letterSpacing: 8,
        fontWeight: '600',
    },
    error: {
        fontSize: 14,
        color: Colors.light.destructive,
        textAlign: 'center',
    },
    privacyText: {
        fontSize: 13,
        color: Colors.light.textSecondary,
        textAlign: 'center',
        marginTop: 32,
        lineHeight: 18,
    },
    email: {
        fontWeight: '600',
        color: Colors.light.tint,
    },
    backLinkContainer: {
        marginTop: 32,
    },
    backLink: {
        fontSize: 17,
        color: Colors.light.tint,
        textAlign: 'center',
        fontWeight: '600',
    },
    resendContainer: {
        marginTop: 16,
    },
    resendLink: {
        fontSize: 15,
        color: Colors.light.textSecondary,
        textAlign: 'center',
    },
});
