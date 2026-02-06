import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { RecurrenceConfig } from '../types/recurrence';
import { formatDate, isOverdue } from '../utils/date';
import { haptics } from '../utils/haptics';
import { TagChip } from './TagChip';
import { Checkbox } from './ui/Checkbox';
import { SwipeableRow, SwipeAction } from './ui/SwipeableRow';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Simplified Tag type for display purposes
 */
export interface Tag {
    _id: string;
    name: string;
    color?: string;
    icon?: string;
}

export interface Reminder {
    _id: string;
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: PriorityLevel;
    isCompleted: boolean;
    isRecurring?: boolean;
    recurrence?: RecurrenceConfig;
    clientId?: string;
    listId?: string;
    listColor?: string;
    tags?: Tag[];
}

interface ReminderItemProps {
    reminder: Reminder;
    onToggleComplete: (reminder: Reminder) => void;
    onPress: (reminder: Reminder) => void;
    onDelete: (id: string) => void;
    onTogglePriority: (id: string, newPriority: PriorityLevel) => void;
    index?: number;
}

const priorityColors: Record<PriorityLevel, string> = {
    low: '#6b7280',
    medium: '#3b82f6',
    high: '#f59e0b',
    urgent: '#dc2626',
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Animated priority flag with pulse for urgent items
function AnimatedPriorityFlag({ priority }: { priority: PriorityLevel }) {
    const scale = useSharedValue(1);
    const priorityColor = priorityColors[priority];

    useEffect(() => {
        if (priority === 'urgent') {
            // Subtle pulse for urgent items
            scale.value = withRepeat(
                withSequence(
                    withTiming(1.15, { duration: 800, easing: Easing.inOut(Easing.ease) }),
                    withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
                ),
                -1,
                false
            );
        } else {
            scale.value = 1;
        }
    }, [priority, scale]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    return (
        <Animated.View style={[styles.priorityContainer, animatedStyle]}>
            <Ionicons name="flag" size={18} color={priorityColor} />
        </Animated.View>
    );
}

export function ReminderItem({
    reminder,
    onToggleComplete,
    onPress,
    onDelete,
    onTogglePriority,
    index = 0,
}: ReminderItemProps) {
    const scale = useSharedValue(1);
    const backgroundColor = useSharedValue(0);

    const handlePress = () => {
        haptics.light();
        onPress(reminder);
    };

    const handleToggleComplete = () => {
        haptics.light();
        onToggleComplete(reminder);
    };

    const handleDelete = () => {
        haptics.medium();
        onDelete(reminder._id);
    };

    const handleTogglePriority = () => {
        haptics.light();
        const newPriority: PriorityLevel = reminder.priority === 'high' || reminder.priority === 'urgent' ? 'low' : 'high';
        onTogglePriority(reminder._id, newPriority);
    };

    const handlePressIn = () => {
        scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
        backgroundColor.value = withTiming(1, { duration: 100 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
        backgroundColor.value = withTiming(0, { duration: 150 });
    };

    const animatedContainerStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const hasPriority = reminder.priority && reminder.priority !== 'low';

    const leftActions: SwipeAction[] = [
        {
            label: 'Flag',
            color: '#f59e0b',
            icon: (
                <Ionicons
                    name={hasPriority ? 'flag' : 'flag-outline'}
                    size={22}
                    color="#FFFFFF"
                />
            ),
            onPress: handleTogglePriority,
        },
    ];

    const rightActions: SwipeAction[] = [
        {
            label: 'Delete',
            color: '#dc2626',
            icon: <Ionicons name="trash-outline" size={22} color="#FFFFFF" />,
            onPress: handleDelete,
        },
    ];

    const isOverdueReminder = isOverdue(reminder.dueAt);

    return (
        <Animated.View
            entering={FadeIn.delay(index * 40).duration(300).springify().damping(18)}
            exiting={FadeOut.duration(200)}
        >
            <SwipeableRow leftActions={leftActions} rightActions={rightActions}>
                <AnimatedPressable
                    style={[styles.container, animatedContainerStyle]}
                    onPress={handlePress}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    accessibilityRole="button"
                    accessibilityLabel={`Reminder ${reminder.title}`}
                    accessibilityHint="Opens reminder details"
                >
                    <View style={styles.checkboxContainer}>
                        <Checkbox
                            checked={reminder.isCompleted}
                            onToggle={handleToggleComplete}
                            color={reminder.listColor || '#18181b'}
                            accessibilityLabel={`Mark ${reminder.title} as ${reminder.isCompleted ? 'incomplete' : 'complete'}`}
                        />
                    </View>

                    <View style={styles.content}>
                        <Text
                            style={[
                                styles.title,
                                reminder.isCompleted && styles.titleCompleted,
                            ]}
                            numberOfLines={1}
                        >
                            {reminder.title}
                        </Text>

                        {reminder.notes && (
                            <Text style={styles.notes} numberOfLines={1}>
                                {reminder.notes}
                            </Text>
                        )}

                        {reminder.dueAt && (
                            <Text
                                style={[
                                    styles.dueDate,
                                    isOverdueReminder && styles.dueDateOverdue,
                                ]}
                            >
                                {formatDate(reminder.dueAt)}
                            </Text>
                        )}

                        {/* Tags Display */}
                        {reminder.tags && reminder.tags.length > 0 && (
                            <View style={styles.tagsContainer}>
                                {reminder.tags.slice(0, 3).map((tag: Tag) => (
                                    <TagChip
                                        key={tag._id}
                                        name={tag.name}
                                        color={tag.color}
                                        icon={tag.icon}
                                        size="small"
                                    />
                                ))}
                                {reminder.tags.length > 3 && (
                                    <Text style={styles.moreTagsText}>
                                        +{reminder.tags.length - 3}
                                    </Text>
                                )}
                            </View>
                        )}
                    </View>

                    {hasPriority && reminder.priority && (
                        <AnimatedPriorityFlag priority={reminder.priority} />
                    )}

                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9ca3af"
                    />
                </AnimatedPressable>
            </SwipeableRow>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.9)' : '#FFFFFF',
        borderRadius: 14,
        marginBottom: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.04,
                shadowRadius: 8,
            },
            android: {
                elevation: 1,
            },
        }),
    },
    checkboxContainer: {
        marginRight: 14,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 2,
    },
    titleCompleted: {
        textDecorationLine: 'line-through',
        color: '#9ca3af',
    },
    notes: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 2,
    },
    dueDate: {
        fontSize: 13,
        color: '#6b7280',
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    dueDateOverdue: {
        color: '#dc2626',
    },
    priorityContainer: {
        marginRight: 10,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 6,
    },
    moreTagsText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#9ca3af',
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
});
