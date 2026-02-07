import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import {
    Dimensions,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    FadeInUp,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedMeshGradient } from '../../components/ui/organisms/mesh-gradient';
import { IMeshGradientColor } from '../../components/ui/organisms/types';
import { haptics } from '../../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

// Premium color palette - Deep purples, vibrant magentas, and cosmic blues
const GRADIENT_COLORS = {
    primary: ['#667eea', '#764ba2'] as const,    // Purple gradient
    accent: ['#f093fb', '#f5576c'] as const,      // Pink/magenta gradient
    cta: ['#4facfe', '#00f2fe'] as const,         // Electric blue gradient
    dark: ['#0c0c0c', '#1a1a2e'] as const,        // Deep dark gradient
};

export default function WelcomeScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    // Rich, vibrant mesh gradient colors - cosmic purple theme
    const meshColors: IMeshGradientColor[] = [
        { r: 0.4, g: 0.35, b: 0.85 },   // Deep violet
        { r: 0.75, g: 0.25, b: 0.65 },  // Magenta
        { r: 0.3, g: 0.2, b: 0.7 },     // Royal purple
        { r: 0.55, g: 0.1, b: 0.55 },   // Deep purple
    ];

    // Animation values
    const buttonScale = useSharedValue(1);
    const buttonGlow = useSharedValue(0);
    const floatingY = useSharedValue(0);
    const iconRotate = useSharedValue(0);
    const pulseScale = useSharedValue(1);

    // Micro-interaction animation values
    const arrowTranslateX = useSharedValue(0);
    const rippleScale = useSharedValue(0);
    const rippleOpacity = useSharedValue(0);
    const screenOpacity = useSharedValue(1);
    const buttonSuccess = useSharedValue(0);

    // Floating animation for the icon
    useEffect(() => {
        // Gentle floating
        floatingY.value = withRepeat(
            withSequence(
                withTiming(-12, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
                withTiming(12, { duration: 2500, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
        );

        // Subtle rotation wobble
        iconRotate.value = withRepeat(
            withSequence(
                withTiming(-3, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
                withTiming(3, { duration: 3000, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
        );

        // Pulse effect for glow
        pulseScale.value = withRepeat(
            withSequence(
                withTiming(1.15, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
                withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
            ),
            -1,
            true
        );

        // Button glow animation
        buttonGlow.value = withDelay(
            1500,
            withRepeat(
                withSequence(
                    withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
                    withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
                ),
                -1,
                true
            )
        );
    }, [floatingY, iconRotate, pulseScale, buttonGlow]);

    const floatingStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: floatingY.value },
            { rotate: `${iconRotate.value}deg` }
        ],
    }));

    const pulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: pulseScale.value }],
        opacity: interpolate(pulseScale.value, [1, 1.15], [0.6, 0.2]),
    }));

    const buttonAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: buttonScale.value }],
    }));

    const buttonGlowStyle = useAnimatedStyle(() => ({
        opacity: interpolate(buttonGlow.value, [0, 1], [0, 0.6]),
    }));

    // Micro-interaction animated styles
    const arrowStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: arrowTranslateX.value }],
    }));

    const rippleStyle = useAnimatedStyle(() => ({
        transform: [{ scale: rippleScale.value }],
        opacity: rippleOpacity.value,
    }));

    const screenFadeStyle = useAnimatedStyle(() => ({
        opacity: screenOpacity.value,
    }));

    const buttonSuccessStyle = useAnimatedStyle(() => ({
        backgroundColor: interpolate(
            buttonSuccess.value,
            [0, 1],
            [0, 0.15]
        ) === 0 ? 'transparent' : `rgba(52, 199, 89, ${interpolate(buttonSuccess.value, [0, 1], [0, 0.15])})`,
    }));

    const handleGetStarted = () => {
        // Initial haptic
        haptics.medium();

        // Ripple effect
        rippleScale.value = 0;
        rippleOpacity.value = 0.6;
        rippleScale.value = withTiming(2.5, { duration: 400, easing: Easing.out(Easing.ease) });
        rippleOpacity.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.ease) });

        // Arrow slide forward animation
        arrowTranslateX.value = withSequence(
            withTiming(6, { duration: 150, easing: Easing.out(Easing.ease) }),
            withTiming(0, { duration: 150, easing: Easing.inOut(Easing.ease) })
        );

        // Button success pulse
        buttonSuccess.value = withSequence(
            withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) }),
            withTiming(0, { duration: 200, easing: Easing.inOut(Easing.ease) })
        );

        // Button bounce
        buttonScale.value = withSequence(
            withSpring(0.97, { damping: 15, stiffness: 400 }),
            withSpring(1.02, { damping: 12, stiffness: 350 }),
            withSpring(1, { damping: 15, stiffness: 300 })
        );

        // Success haptic after a beat
        setTimeout(() => {
            haptics.success();
        }, 150);

        // Screen fade and navigate
        setTimeout(() => {
            screenOpacity.value = withTiming(0, { duration: 250, easing: Easing.inOut(Easing.ease) });
        }, 300);

        // Navigate after animation completes
        setTimeout(() => {
            router.replace('/auth/signin');
        }, 550);
    };

    const handleButtonPressIn = () => {
        buttonScale.value = withSpring(0.96, { damping: 15, stiffness: 300 });
        // Slight arrow anticipation
        arrowTranslateX.value = withTiming(-2, { duration: 100, easing: Easing.out(Easing.ease) });
    };

    const handleButtonPressOut = () => {
        buttonScale.value = withSpring(1, { damping: 15, stiffness: 200 });
        arrowTranslateX.value = withSpring(0, { damping: 15, stiffness: 200 });
    };

    return (
        <Animated.View style={[styles.container, screenFadeStyle]}>
            {/* Animated Mesh Gradient Background */}
            <AnimatedMeshGradient
                speed={3}
                contrast={0.2}
                noise={0.6}
                blur={0}
                animated={true}
                colors={meshColors}
                style={{ ...StyleSheet.absoluteFillObject }}
            />

            {/* Overlay gradient for better text contrast */}
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.5)']}
                locations={[0, 0.6, 1]}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Content Overlay */}
            <View style={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    {/* Floating App Icon with Glow */}
                    <Animated.View
                        entering={FadeInDown.delay(200).duration(800).springify()}
                        style={[styles.iconContainer, floatingStyle]}
                    >
                        {/* Glow effect */}
                        <Animated.View style={[styles.iconGlow, pulseStyle]} />
                        <Animated.View style={[styles.iconGlow2, pulseStyle]} />

                        {/* Main icon with glass effect */}
                        <View style={styles.iconWrapper}>
                            {Platform.OS === 'ios' && (
                                <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
                            )}
                            <LinearGradient
                                colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.05)']}
                                style={styles.iconGradient}
                            >
                                <Ionicons name="notifications" size={52} color="#FFFFFF" />
                            </LinearGradient>
                        </View>
                    </Animated.View>

                    {/* Title with gradient text effect */}
                    <Animated.View entering={FadeInUp.delay(400).duration(600)}>
                        <Text style={styles.title}>Reminders</Text>
                        <Text style={styles.titleAccent}>Reimagined</Text>
                    </Animated.View>

                    {/* Subtitle */}
                    <Animated.Text
                        entering={FadeInUp.delay(500).duration(600)}
                        style={styles.subtitle}
                    >
                        Never forget what matters most.{'\n'}Stay organized, stay focused.
                    </Animated.Text>
                </View>

                {/* Features Section with Glass Cards */}
                <Animated.View
                    entering={FadeIn.delay(700).duration(800)}
                    style={styles.featuresSection}
                >
                    <Text style={styles.sectionLabel}>FEATURES</Text>
                    <FeatureCard
                        icon="sync-outline"
                        title="Seamless Sync"
                        description="Access everywhere"
                        delay={800}
                        gradient={['rgba(79,172,254,0.2)', 'rgba(0,242,254,0.05)']}
                    />
                    <FeatureCard
                        icon="sparkles-outline"
                        title="Smart Alerts"
                        description="Right time, right place"
                        delay={900}
                        gradient={['rgba(240,147,251,0.2)', 'rgba(245,87,108,0.05)']}
                    />
                    <FeatureCard
                        icon="flash-outline"
                        title="Lightning Fast"
                        description="Instant capture"
                        delay={1000}
                        gradient={['rgba(102,126,234,0.2)', 'rgba(118,75,162,0.05)']}
                    />
                </Animated.View>

                {/* Bottom Section with Premium CTA */}
                <View style={styles.bottomSection}>
                    {/* Button Glow Effect */}
                    <Animated.View style={[styles.buttonGlow, buttonGlowStyle]} />

                    <AnimatedTouchable
                        entering={FadeInUp.delay(1100).duration(600)}
                        style={[styles.ctaButtonContainer, buttonAnimatedStyle]}
                        onPress={handleGetStarted}
                        onPressIn={handleButtonPressIn}
                        onPressOut={handleButtonPressOut}
                        activeOpacity={1}
                        accessibilityRole="button"
                        accessibilityLabel="Get Started"
                    >
                        {/* Ripple Effect */}
                        <Animated.View style={[styles.ripple, rippleStyle]} />

                        <LinearGradient
                            colors={['#FFFFFF', '#F0F0F0']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.ctaButton}
                        >
                            <Animated.View style={buttonSuccessStyle}>
                                <Text style={styles.ctaButtonText}>Get Started</Text>
                            </Animated.View>
                            <Animated.View style={[styles.ctaArrowContainer, arrowStyle]}>
                                <Ionicons name="arrow-forward" size={20} color="#000000" />
                            </Animated.View>
                        </LinearGradient>
                    </AnimatedTouchable>

                    <Animated.Text
                        entering={FadeIn.delay(1300).duration(600)}
                        style={styles.termsText}
                    >
                        By continuing, you agree to our{' '}
                        <Text style={styles.termsLink}>Terms</Text> &{' '}
                        <Text style={styles.termsLink}>Privacy Policy</Text>
                    </Animated.Text>
                </View>
            </View>
        </Animated.View>
    );
}

// Premium Feature Card Component
function FeatureCard({
    icon,
    title,
    description,
    delay,
    gradient,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    description: string;
    delay: number;
    gradient: readonly [string, string];
}) {
    return (
        <Animated.View
            entering={FadeInUp.delay(delay).duration(500).springify()}
            style={styles.featureCard}
        >
            {Platform.OS === 'ios' && (
                <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
            )}
            <LinearGradient
                colors={gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.featureGradient}
            >
                <View style={styles.featureIconContainer}>
                    <LinearGradient
                        colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
                        style={styles.featureIconGradient}
                    >
                        <Ionicons name={icon} size={22} color="rgba(255,255,255,0.95)" />
                    </LinearGradient>
                </View>
                <View style={styles.featureTextContainer}>
                    <Text style={styles.featureTitle}>{title}</Text>
                    <Text style={styles.featureDescription}>{description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.4)" />
            </LinearGradient>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
    },
    content: {
        flex: 1,
        paddingHorizontal: 28,
    },
    heroSection: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Icon Styles
    iconContainer: {
        width: 110,
        height: 110,
        marginBottom: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconGlow: {
        position: 'absolute',
        width: 130,
        height: 130,
        borderRadius: 65,
        backgroundColor: 'rgba(102,126,234,0.4)',
    },
    iconGlow2: {
        position: 'absolute',
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: 'rgba(118,75,162,0.2)',
    },
    iconWrapper: {
        width: 88,
        height: 88,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        ...Platform.select({
            ios: {
                shadowColor: '#667eea',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.4,
                shadowRadius: 24,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    iconGradient: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Title Styles
    title: {
        fontSize: 42,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -1.5,
        textAlign: 'center',
        textShadowColor: 'rgba(102,126,234,0.5)',
        textShadowOffset: { width: 0, height: 4 },
        textShadowRadius: 20,
    },
    titleAccent: {
        fontSize: 42,
        fontWeight: '300',
        color: 'rgba(255,255,255,0.7)',
        letterSpacing: -1,
        textAlign: 'center',
        marginTop: -6,
    },
    subtitle: {
        fontSize: 15,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.55)',
        textAlign: 'center',
        lineHeight: 22,
        marginTop: 12,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.35)',
        letterSpacing: 1.5,
        marginBottom: 8,
    },
    // Features Section
    featuresSection: {
        gap: 10,
        marginBottom: 16,
    },
    featureCard: {
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'ios' ? 'transparent' : 'rgba(255,255,255,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    featureGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 14,
        gap: 12,
    },
    featureIconContainer: {
        width: 38,
        height: 38,
        borderRadius: 12,
        overflow: 'hidden',
    },
    featureIconGradient: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    featureTextContainer: {
        flex: 1,
    },
    featureTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 2,
    },
    featureDescription: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.5)',
    },
    // Bottom Section
    bottomSection: {
        gap: 14,
        position: 'relative',
    },
    buttonGlow: {
        position: 'absolute',
        top: -20,
        left: SCREEN_WIDTH * 0.15,
        right: SCREEN_WIDTH * 0.15,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    ctaButtonContainer: {
        borderRadius: 18,
        overflow: 'hidden',
        position: 'relative',
        ...Platform.select({
            ios: {
                shadowColor: '#FFFFFF',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.25,
                shadowRadius: 24,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    ripple: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: 100,
        height: 100,
        marginLeft: -50,
        marginTop: -50,
        borderRadius: 50,
        backgroundColor: 'rgba(102, 126, 234, 0.4)',
        zIndex: 10,
    },
    ctaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 10,
    },
    ctaButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000000',
        letterSpacing: -0.3,
    },
    ctaArrowContainer: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(0,0,0,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    termsText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.4)',
        textAlign: 'center',
        lineHeight: 20,
    },
    termsLink: {
        fontWeight: '600',
        color: 'rgba(255,255,255,0.6)',
    },
});
