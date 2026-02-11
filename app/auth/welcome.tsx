import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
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
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors as AppColors, PriorityColors, PriorityLevel, ListColors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { haptics } from '../../utils/haptics';
import { IconSymbol } from '@/components/ui/icon-symbol';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

type WelcomeColors = {
    background: string;
    cardDark: string;
    cardMid: string;
    card: string;
    white: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    borderLight: string;
    priorityRed: string;
    healthBlue: string;
    deepWorkPurple: string;
};

// Dynamic color getter based on color scheme
// Light mode: Premium, refined aesthetic with warm whites and sharp contrast
// Dark mode: Deep blacks with subtle surfaces
function getColors(isDark: boolean): WelcomeColors {
    if (isDark) {
        return {
            // Deep, rich dark theme
            background: '#0a0a0a',
            cardDark: '#111111',
            cardMid: '#161616',
            card: '#1a1a1a',
            white: '#FFFFFF',
            textPrimary: '#FFFFFF',
            textSecondary: '#a1a1aa',
            textMuted: '#52525b',
            border: 'rgba(255, 255, 255, 0.08)',
            borderLight: 'rgba(255, 255, 255, 0.05)',
            priorityRed: '#ef4444',
            healthBlue: '#3b82f6',
            deepWorkPurple: '#a855f7',
        };
    }

    // Premium light theme - refined, warm, elevated
    return {
        background: '#fafaf9',           // Warm off-white
        cardDark: '#e7e5e4',             // Stone-200
        cardMid: '#f5f5f4',              // Stone-100
        card: '#FFFFFF',                  // Pure white cards
        white: '#18181b',                 // Near-black for CTA
        textPrimary: '#09090b',          // Rich black text
        textSecondary: '#3f3f46',        // Zinc-700 for subtitles
        textMuted: '#71717a',            // Zinc-500 for muted
        border: 'rgba(0, 0, 0, 0.08)',
        borderLight: 'rgba(0, 0, 0, 0.04)',
        priorityRed: '#dc2626',          // Red-600
        healthBlue: '#2563eb',           // Blue-600
        deepWorkPurple: '#9333ea',       // Purple-600
    };
}

// Static colors for StyleSheet (default dark theme for initial render)
const COLORS = getColors(true);

// Task item type
interface TaskItem {
    id: string;
    title: string;
    completed: boolean;
    priority?: PriorityLevel;
    notes?: string;
    tag?: {
        label: string;
        color: string;
        icon?: string;
    };
    time?: string;
    typeBadge?: {
        label: string;
        icon: keyof typeof Ionicons.glyphMap;
    };
}

// Sample tasks data matching the real ReminderCard design
const SAMPLE_TASKS: TaskItem[] = [
    {
        id: '1',
        title: 'Q3 Design Review',
        completed: false,
        priority: 'high',
        notes: 'Prepare slides for stakeholders',
        time: '2:00 PM',
        tag: { label: 'Work', color: '#FF9500' },
        typeBadge: { label: 'Today', icon: 'sunny' },
    },
    {
        id: '2',
        title: 'Morning meditation',
        completed: true,
        tag: { label: 'Health', color: '#2563eb' },
    },
    {
        id: '3',
        title: 'Draft Project Proposal',
        completed: false,
        priority: 'medium',
        notes: 'Include timeline and resource estimates',
        tag: { label: 'Deep Work', color: '#AF52DE' },
        typeBadge: { label: 'Scheduled', icon: 'calendar-outline' },
    },
];

export default function WelcomeScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const COLORS = getColors(isDark);

    // Animation values
    const buttonScale = useSharedValue(1);
    const arrowTranslateX = useSharedValue(0);
    const rippleScale = useSharedValue(0);
    const rippleOpacity = useSharedValue(0);
    const screenOpacity = useSharedValue(1);

    // Animated styles
    const buttonAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: buttonScale.value }],
    }));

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

    const handleGetStarted = () => {
        haptics.medium();

        // Ripple effect
        rippleScale.value = 0;
        rippleOpacity.value = 0.4;
        rippleScale.value = withTiming(2.5, { duration: 400, easing: Easing.out(Easing.ease) });
        rippleOpacity.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.ease) });

        // Arrow slide forward
        arrowTranslateX.value = withSequence(
            withTiming(4, { duration: 150, easing: Easing.out(Easing.ease) }),
            withTiming(0, { duration: 150, easing: Easing.inOut(Easing.ease) })
        );

        // Button bounce
        buttonScale.value = withSequence(
            withSpring(0.97, { damping: 15, stiffness: 400 }),
            withSpring(1.02, { damping: 12, stiffness: 350 }),
            withSpring(1, { damping: 15, stiffness: 300 })
        );

        // Success haptic
        setTimeout(() => {
            haptics.success();
        }, 150);

        // Screen fade and navigate
        setTimeout(() => {
            screenOpacity.value = withTiming(0, { duration: 250, easing: Easing.inOut(Easing.ease) });
        }, 300);

        setTimeout(() => {
            router.replace('/auth/signin');
        }, 550);
    };

    const handleLogin = () => {
        haptics.light();
        router.replace('/auth/signin');
    };

    const handleButtonPressIn = () => {
        buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
        arrowTranslateX.value = withTiming(-2, { duration: 100, easing: Easing.out(Easing.ease) });
    };

    const handleButtonPressOut = () => {
        buttonScale.value = withSpring(1, { damping: 15, stiffness: 200 });
        arrowTranslateX.value = withSpring(0, { damping: 15, stiffness: 200 });
    };

    // Dynamic colors for this render
    const colors = getColors(isDark);

    return (
        <Animated.View style={[styles.container, screenFadeStyle, { backgroundColor: colors.background }]}>
            {/* Background Blur Effects - only visible in dark mode */}
            {isDark && (
                <>
                    <View style={styles.blurCircleTop} />
                    <View style={styles.blurCircleBottom} />
                </>
            )}

            {/* Navigation Bar */}
            <Animated.View
                entering={FadeInDown.delay(100).duration(500)}
                style={[styles.navbar, { paddingTop: insets.top + 12 }]}
            >
                <View style={styles.logoContainer}>
                    <View style={[styles.logoIcon, { backgroundColor: colors.white }]}>
                        <Ionicons name="checkmark-sharp" size={18} color={isDark ? '#000' : '#FFF'} />
                    </View>
                    <Text style={[styles.logoText, { color: colors.textPrimary }]}>Mono</Text>
                </View>
                <TouchableOpacity onPress={handleLogin} activeOpacity={0.7}>
                    <Text style={[styles.loginButton, { color: colors.textMuted }]}>Log in</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Main Content */}
            <View style={styles.content}>
                {/* Hero Section */}
                <Animated.View
                    entering={FadeInUp.delay(200).duration(600)}
                    style={styles.heroSection}
                >
                    <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
                        Organize{'\n'}your <Text style={[styles.heroTitleMuted, { color: colors.textMuted }]}>chaos.</Text>
                    </Text>
                </Animated.View>

                {/* Task Cards Preview */}
                <Animated.View
                    entering={FadeIn.delay(400).duration(800)}
                    style={styles.cardsSection}
                >
                    {/* Stacked background cards */}
                    <View style={[styles.stackedCard, styles.stackedCardBack, { backgroundColor: colors.cardDark, borderColor: colors.border }]} />
                    <View style={[styles.stackedCard, styles.stackedCardMiddle, { backgroundColor: colors.cardMid, borderColor: colors.border }]} />

                    {/* Main task card */}
                    <View style={[
                        styles.taskCard,
                        { backgroundColor: colors.card, borderColor: colors.borderLight },
                        !isDark && {
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 8 },
                            shadowOpacity: 0.08,
                            shadowRadius: 24,
                            elevation: 8,
                        }
                    ]}>
                        {/* Card Header */}
                        <View style={[styles.cardHeader, { borderBottomColor: colors.border }]}>
                            <View style={styles.cardHeaderLeft}>
                                <Ionicons name="list" size={16} color={colors.textMuted} />
                                <Text style={[styles.cardHeaderTitle, { color: colors.textMuted }]}>Today's Focus</Text>
                            </View>
                            <View style={styles.cardDots}>
                                <View style={[styles.dot, styles.dotActive]} />
                                <View style={styles.dot} />
                                <View style={styles.dot} />
                            </View>
                        </View>

                        {/* Task Items */}
                        <View style={styles.taskList}>
                            {SAMPLE_TASKS.map((task) => (
                                <TaskItemRow key={task.id} task={task} colors={colors} isDark={isDark} />
                            ))}

                            {/* New reminder input */}
                            <View style={styles.newReminderRow}>
                                <Ionicons name="add" size={20} color={colors.textMuted} />
                                <Text style={[styles.newReminderText, { color: colors.textMuted }]}>New reminder</Text>
                            </View>
                        </View>
                    </View>
                </Animated.View>
            </View>

            {/* Footer / CTA */}
            <Animated.View
                entering={FadeInUp.delay(600).duration(600)}
                style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}
            >
                {/* CTA Button */}
                <AnimatedTouchable
                    style={[styles.ctaButton, buttonAnimatedStyle, { backgroundColor: colors.white }]}
                    onPress={handleGetStarted}
                    onPressIn={handleButtonPressIn}
                    onPressOut={handleButtonPressOut}
                    activeOpacity={1}
                    accessibilityRole="button"
                    accessibilityLabel="Get Started Free"
                >
                    <Animated.View style={[styles.ripple, rippleStyle]} />
                    <Text style={[styles.ctaButtonText, { color: isDark ? '#000' : '#FFF' }]}>Get Started Free</Text>
                    <Animated.View style={arrowStyle}>
                        <Ionicons name="arrow-forward" size={18} color={isDark ? '#000' : '#FFF'} />
                    </Animated.View>
                </AnimatedTouchable>

                {/* Social Proof */}
                <View style={styles.socialProof}>
                    <View style={styles.proofItem}>
                        <Ionicons name="star" size={14} color={colors.textMuted} />
                        <Text style={[styles.proofText, { color: colors.textMuted }]}>4.9 App Store</Text>
                    </View>
                    <View style={[styles.proofDivider, { backgroundColor: colors.textMuted }]} />
                    <View style={styles.proofItem}>
                        <Ionicons name="people" size={14} color={colors.textMuted} />
                        <Text style={[styles.proofText, { color: colors.textMuted }]}>1M+ Users</Text>
                    </View>
                </View>
            </Animated.View>
        </Animated.View>
    );
}

// Task Item Component — mirrors ReminderCard design
function TaskItemRow({ task, colors, isDark }: { task: TaskItem; colors: WelcomeColors; isDark: boolean }) {
    const hasPriority = !!task.priority && task.priority !== 'low' && task.priority !== 'none';
    const checkboxColor = task.tag?.color ?? '#007AFF';

    return (
        <View style={styles.taskItem}>
            {/* Priority left border accent */}
            {hasPriority && task.priority && (
                <View
                    style={[
                        styles.priorityBar,
                        { backgroundColor: PriorityColors[task.priority] },
                    ]}
                />
            )}

            {/* Row 1: Checkbox + Title + Priority indicator */}
            <View style={styles.taskTopRow}>
                <View style={styles.taskCheckboxArea}>
                    <View
                        style={[
                            styles.checkbox,
                            {
                                borderColor: task.completed ? checkboxColor : (isDark ? '#555' : '#d1d5db'),
                                backgroundColor: task.completed ? checkboxColor : 'transparent',
                            },
                        ]}
                    >
                        {task.completed && (
                            <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                        )}
                    </View>
                </View>

                <View style={styles.taskTitleArea}>
                    <Text
                        style={[
                            styles.taskTitle,
                            { color: colors.textPrimary },
                            task.completed && styles.taskTitleCompleted,
                            task.completed && { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                    >
                        {task.title}
                    </Text>
                </View>

                {hasPriority && task.priority && !task.completed && (
                    <View style={styles.priorityIndicator}>
                        {task.priority === 'urgent' ? (
                            <Ionicons name="warning" size={16} color={PriorityColors[task.priority]} />
                        ) : (
                            <Text style={[
                                styles.priorityExclamation,
                                { color: PriorityColors[task.priority] },
                            ]}>
                                {task.priority === 'medium' ? '!' : '!!'}
                            </Text>
                        )}
                    </View>
                )}
            </View>

            {/* Row 2: Notes */}
            {task.notes && !task.completed ? (
                <View style={styles.taskNotesRow}>
                    <Text
                        style={[styles.taskNotes, { color: colors.textSecondary }]}
                        numberOfLines={1}
                    >
                        {task.notes}
                    </Text>
                </View>
            ) : null}

            {/* Row 3: Date/Time + Type Badge */}
            {(task.time || task.typeBadge) && !task.completed ? (
                <View style={styles.taskMetaRow}>
                    {task.time ? (
                        <View style={styles.taskDateChip}>
                            <Ionicons name="time-outline" size={11} color={colors.textMuted} />
                            <Text style={[styles.taskDateText, { color: colors.textMuted }]}>
                                {task.time}
                            </Text>
                        </View>
                    ) : null}

                    {task.time && task.typeBadge ? (
                        <Text style={[styles.taskMetaSeparator, { color: colors.textMuted }]}>·</Text>
                    ) : null}

                    {task.typeBadge ? (
                        <View style={[styles.taskTypeBadge, {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                        }]}>
                            <Ionicons name={task.typeBadge.icon} size={10} color={colors.textMuted} />
                            <Text style={[styles.taskTypeBadgeText, { color: colors.textMuted }]}>
                                {task.typeBadge.label}
                            </Text>
                        </View>
                    ) : null}
                </View>
            ) : null}

            {/* Row 4: Tag */}
            {task.tag && !task.completed ? (
                <View style={styles.taskTagsRow}>
                    <View style={[styles.tagChip, {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                    }]}>
                        {task.tag.icon ? (
                            <Text style={styles.tagIcon}>{task.tag.icon}</Text>
                        ) : (
                            <View style={[styles.tagDot, { backgroundColor: task.tag.color }]} />
                        )}
                        <Text style={[styles.tagName, { color: colors.textPrimary }]}>
                            {task.tag.label}
                        </Text>
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    // Background effects
    blurCircleTop: {
        position: 'absolute',
        top: -SCREEN_HEIGHT * 0.2,
        left: -SCREEN_WIDTH * 0.1,
        width: 500,
        height: 500,
        borderRadius: 250,
        backgroundColor: 'rgba(40, 40, 40, 0.3)',
        ...Platform.select({
            ios: {
                shadowColor: '#333',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 1,
                shadowRadius: 120,
            },
        }),
    },
    blurCircleBottom: {
        position: 'absolute',
        bottom: -SCREEN_HEIGHT * 0.1,
        right: -SCREEN_WIDTH * 0.1,
        width: 400,
        height: 400,
        borderRadius: 200,
        backgroundColor: 'rgba(40, 40, 40, 0.2)',
        ...Platform.select({
            ios: {
                shadowColor: '#333',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 1,
                shadowRadius: 100,
            },
        }),
    },
    // Navigation
    navbar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 16,
        zIndex: 20,
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        opacity: 0.9,
    },
    logoIcon: {
        width: 32,
        height: 32,
        backgroundColor: COLORS.white,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.white,
        letterSpacing: -0.5,
    },
    loginButton: {
        fontSize: 14,
        fontWeight: '500',
        color: COLORS.textMuted,
    },
    // Content
    content: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 16,
    },
    // Hero Section
    heroSection: {
        marginBottom: 10,
    },
    heroTitle: {
        fontSize: 48,
        fontWeight: '700',
        color: COLORS.white,
        letterSpacing: -2,
        lineHeight: 52,
        marginBottom: 6,
    },
    heroTitleMuted: {
        color: COLORS.textMuted,
    },
    heroSubtitle: {
        fontSize: 16,
        fontWeight: '300',
        color: COLORS.textSecondary,
        lineHeight: 24,
        maxWidth: '95%',
    },
    // Cards Section
    cardsSection: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 24,
        position: 'relative',
    },
    stackedCard: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 280,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    stackedCardBack: {
        bottom: 40,
        backgroundColor: COLORS.cardDark,
        opacity: 0.4,
        transform: [{ scale: 0.92 }],
    },
    stackedCardMiddle: {
        bottom: 32,
        backgroundColor: COLORS.cardMid,
        opacity: 0.7,
        transform: [{ scale: 0.96 }],
    },
    taskCard: {
        backgroundColor: COLORS.card,
        borderRadius: 14,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: COLORS.borderLight,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.15,
                shadowRadius: 24,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        backgroundColor: COLORS.card,
    },
    cardHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardHeaderTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(255, 255, 255, 0.8)',
    },
    cardDots: {
        flexDirection: 'row',
        gap: 6,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(82, 82, 82, 0.5)',
    },
    dotActive: {
        backgroundColor: '#525252',
    },
    taskList: {
        borderColor: COLORS.border,
        borderWidth: 2,
        padding: 6,
    },
    // Task Item — mirrors ReminderCard styles
    taskItem: {
        borderRadius: 14,
        borderCurve: 'continuous',
        paddingVertical: 12,
        paddingHorizontal: 14,
        gap: 6,
        overflow: 'hidden',
        position: 'relative',
    },
    // Priority left border accent
    priorityBar: {
        position: 'absolute',
        left: 0,
        top: 8,
        bottom: 8,
        width: 3,
        borderRadius: 2,
    },
    // Top row: checkbox + title + priority
    taskTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    taskCheckboxArea: {
        paddingTop: 1,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    taskTitleArea: {
        flex: 1,
    },
    taskTitle: {
        fontSize: 15,
        fontWeight: '600',
        lineHeight: 20,
    },
    taskTitleCompleted: {
        textDecorationLine: 'line-through',
    },
    priorityIndicator: {
        paddingTop: 2,
        marginLeft: 4,
    },
    priorityExclamation: {
        fontSize: 16,
        fontWeight: '900',
    },
    // Notes row
    taskNotesRow: {
        paddingLeft: 30,
    },
    taskNotes: {
        fontSize: 13,
        fontWeight: '400',
        lineHeight: 18,
    },
    // Meta row: date/time + type badge
    taskMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 30,
        gap: 6,
        flexWrap: 'wrap',
    },
    taskDateChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    taskDateText: {
        fontSize: 12,
        fontWeight: '500',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    taskMetaSeparator: {
        fontSize: 12,
        fontWeight: '600',
    },
    taskTypeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        borderCurve: 'continuous',
    },
    taskTypeBadgeText: {
        fontSize: 10,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    // Tags row
    taskTagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        paddingLeft: 30,
    },
    tagChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'transparent',
        gap: 4,
    },
    tagDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    tagIcon: {
        fontSize: 12,
        lineHeight: 12,
    },
    tagName: {
        fontSize: 12,
        fontWeight: '500',
    },
    newReminderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 10,
        paddingHorizontal: 14,
        opacity: 0.5,
    },
    newReminderText: {
        fontSize: 14,
        color: COLORS.textMuted,
    },
    // Footer
    footer: {
        paddingHorizontal: 24,
        paddingTop: 8,
        zIndex: 20,
    },
    ctaButton: {
        height: 56,
        backgroundColor: COLORS.white,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        overflow: 'hidden',
        position: 'relative',
        ...Platform.select({
            ios: {
                shadowColor: '#FFF',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.1,
                shadowRadius: 20,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    ripple: {
        position: 'absolute',
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(0, 0, 0, 0.1)',
    },
    ctaButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000',
    },
    socialProof: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 24,
        marginTop: 24,
    },
    proofItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    proofText: {
        fontSize: 12,
        fontWeight: '500',
        color: COLORS.textMuted,
    },
    proofDivider: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#404040',
    },
});
