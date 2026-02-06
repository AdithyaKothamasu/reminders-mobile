import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import {
    Dimensions,
    Modal,
    Platform,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { formatDate } from '../utils/date';
import { haptics } from '../utils/haptics';

const { width } = Dimensions.get('window');

export interface NotificationData {
    reminderId: string;
    title: string;
    notes?: string;
    dueAt?: number;
}

interface NotificationModalProps {
    visible: boolean;
    data: NotificationData | null;
    onComplete: () => void;
    onSnooze: () => void;
    onReschedule: () => void;
    onViewDetails: () => void;
    onDismiss: () => void;
}

export function NotificationModal({
    visible,
    data,
    onComplete,
    onSnooze,
    onReschedule,
    onViewDetails,
    onDismiss,
}: NotificationModalProps) {
    const reducedMotion = useReducedMotion();
    const scale = useSharedValue(0.96);
    const translateY = useSharedValue(10);
    const opacity = useSharedValue(0);

    useEffect(() => {
        if (visible) {
            if (reducedMotion) {
                scale.value = 1;
                translateY.value = 0;
                opacity.value = 1;
                return;
            }

            scale.value = withSequence(
                withTiming(1.02, { duration: 130 }),
                withSpring(1, {
                    damping: 16,
                    stiffness: 210,
                    mass: 0.9,
                })
            );
            translateY.value = withSpring(0, {
                damping: 18,
                stiffness: 220,
                mass: 0.9,
            });
            opacity.value = withTiming(1, { duration: 180 });
        } else {
            scale.value = withTiming(0.96, { duration: 160 });
            translateY.value = withTiming(10, { duration: 160 });
            opacity.value = withTiming(0, { duration: 160 });
        }
    }, [opacity, reducedMotion, scale, translateY, visible]);

    const animatedCardStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }, { translateY: translateY.value }],
        };
    });

    const animatedOverlayStyle = useAnimatedStyle(() => {
        return {
            opacity: opacity.value,
        };
    });

    if (!data) return null;

    const handleAction = (action: () => void) => {
        haptics.light();
        action();
    };

    const actions = [
        { icon: 'checkmark', label: 'Complete', color: '#22c55e', onPress: onComplete },
        { icon: 'time', label: 'Snooze', color: '#3b82f6', onPress: onSnooze },
        { icon: 'calendar', label: 'Reschedule', color: '#f59e0b', onPress: onReschedule },
        { icon: 'open-outline', label: 'View', color: '#8b5cf6', onPress: onViewDetails },
    ];

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onDismiss}
        >
            <Animated.View style={[styles.overlay, animatedOverlayStyle]}>
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={50} style={StyleSheet.absoluteFill} />
                ) : (
                    <View style={styles.androidOverlay} />
                )}

                <HapticTouchable
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={() => handleAction(onDismiss)}
                />

                <Animated.View style={[styles.card, animatedCardStyle]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerIcon}>
                            <Ionicons name="notifications" size={20} color="#FFFFFF" />
                        </View>
                        <Text style={styles.headerTitle}>Reminder</Text>
                    </View>

                    {/* Content */}
                    <View style={styles.content}>
                        <Text style={styles.title}>{data.title}</Text>
                        {data.notes && <Text style={styles.notes}>{data.notes}</Text>}
                        {data.dueAt && (
                            <Text style={styles.dueDate}>{formatDate(data.dueAt)}</Text>
                        )}
                    </View>

                    {/* Actions */}
                    <View style={styles.actions}>
                        {actions.map((action) => (
                            <HapticTouchable
                                key={action.label}
                                style={styles.actionButton}
                                onPress={() => handleAction(action.onPress)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.actionIcon, { backgroundColor: action.color }]}>
                                    <Ionicons name={action.icon as any} size={22} color="#FFFFFF" />
                                </View>
                                <Text style={styles.actionText}>{action.label}</Text>
                            </HapticTouchable>
                        ))}
                    </View>

                    {/* Dismiss */}
                    <HapticTouchable
                        style={styles.dismissButton}
                        onPress={() => handleAction(onDismiss)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.dismissText}>Dismiss</Text>
                    </HapticTouchable>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    androidOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    card: {
        width: width - 48,
        backgroundColor: '#f2f2f2',
        borderRadius: 24,
        padding: 24,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 16 },
                shadowOpacity: 0.2,
                shadowRadius: 32,
            },
            android: {
                elevation: 16,
            },
        }),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    headerIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#18181b',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#111827',
    },
    content: {
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 8,
        letterSpacing: -0.5,
    },
    notes: {
        fontSize: 16,
        color: '#6b7280',
        marginBottom: 8,
        lineHeight: 22,
    },
    dueDate: {
        fontSize: 14,
        color: '#6b7280',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 20,
    },
    actionButton: {
        alignItems: 'center',
    },
    actionIcon: {
        width: 52,
        height: 52,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    actionText: {
        fontSize: 12,
        color: '#111827',
        fontWeight: '600',
    },
    dismissButton: {
        alignItems: 'center',
        paddingVertical: 14,
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 14,
    },
    dismissText: {
        fontSize: 16,
        color: '#6b7280',
        fontWeight: '600',
    },
});
