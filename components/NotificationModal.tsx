import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect } from 'react';
import {
    Dimensions,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { Colors } from '../constants/Colors';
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
    const scale = useSharedValue(0);
    const opacity = useSharedValue(0);

    useEffect(() => {
        if (visible) {
            scale.value = withSpring(1, {
                damping: 15,
                stiffness: 150,
            });
            opacity.value = withTiming(1, { duration: 200 });
        } else {
            scale.value = withTiming(0, { duration: 200 });
            opacity.value = withTiming(0, { duration: 200 });
        }
    }, [visible, scale, opacity]);

    const animatedCardStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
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

                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={() => handleAction(onDismiss)}
                />

                <Animated.View style={[styles.card, animatedCardStyle]}>
                    <View style={styles.header}>
                        <Ionicons name="notifications" size={24} color={Colors.light.tint} />
                        <Text style={styles.headerTitle}>Reminder</Text>
                    </View>

                    <View style={styles.content}>
                        <Text style={styles.title}>{data.title}</Text>
                        {data.notes && <Text style={styles.notes}>{data.notes}</Text>}
                        {data.dueAt && (
                            <Text style={styles.dueDate}>{formatDate(data.dueAt)}</Text>
                        )}
                    </View>

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleAction(onComplete)}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: Colors.light.success }]}>
                                <Ionicons name="checkmark" size={24} color="#FFFFFF" />
                            </View>
                            <Text style={styles.actionText}>Complete</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleAction(onSnooze)}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: Colors.light.tint }]}>
                                <Ionicons name="time" size={24} color="#FFFFFF" />
                            </View>
                            <Text style={styles.actionText}>Snooze</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleAction(onReschedule)}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: Colors.listColors.orange }]}>
                                <Ionicons name="calendar" size={24} color="#FFFFFF" />
                            </View>
                            <Text style={styles.actionText}>Reschedule</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleAction(onViewDetails)}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: Colors.listColors.purple }]}>
                                <Ionicons name="open-outline" size={24} color="#FFFFFF" />
                            </View>
                            <Text style={styles.actionText}>View</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={styles.dismissButton}
                        onPress={() => handleAction(onDismiss)}
                    >
                        <Text style={styles.dismissText}>Dismiss</Text>
                    </TouchableOpacity>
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
        backgroundColor: Colors.light.overlay,
    },
    androidOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    card: {
        width: width - 48,
        backgroundColor: Colors.light.cardBackground,
        borderRadius: 20,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: Colors.light.text,
        marginLeft: 8,
    },
    content: {
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.light.text,
        marginBottom: 8,
    },
    notes: {
        fontSize: 16,
        color: Colors.light.textSecondary,
        marginBottom: 8,
    },
    dueDate: {
        fontSize: 14,
        color: Colors.light.textSecondary,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 16,
    },
    actionButton: {
        alignItems: 'center',
    },
    actionIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    actionText: {
        fontSize: 12,
        color: Colors.light.text,
        fontWeight: '500',
    },
    dismissButton: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    dismissText: {
        fontSize: 16,
        color: Colors.light.textSecondary,
        fontWeight: '500',
    },
});
