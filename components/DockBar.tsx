import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useEffect, useMemo } from 'react';
import {
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { Tag } from '../hooks/useTags';
import { haptics } from '../utils/haptics';

// Category types for the dock (left side - single select)
export type DockCategory = 'all' | 'today' | 'scheduled' | 'recurring' | 'completed';

// Category configuration
const CATEGORIES: {
    id: DockCategory;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
    label: string;
}[] = [
        { id: 'all', icon: 'grid-outline', activeIcon: 'grid', label: 'All' },
        { id: 'today', icon: 'sunny-outline', activeIcon: 'sunny', label: 'Today' },
        { id: 'scheduled', icon: 'calendar-outline', activeIcon: 'calendar', label: 'Scheduled' },
        { id: 'recurring', icon: 'repeat-outline', activeIcon: 'repeat', label: 'Recurring' },
        { id: 'completed', icon: 'checkmark-circle-outline', activeIcon: 'checkmark-circle', label: 'Completed' },
    ];

const ICON_BUTTON_SIZE = 44;
const ICON_BUTTON_GAP = 2;

interface DockBarProps {
    activeCategory: DockCategory | null;
    selectedTags: string[];
    tags: Tag[];
    onCategoryChange: (category: DockCategory) => void;
    onTagToggle: (tagId: string) => void;
    onAddTag?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Animated category button with scale effect
function CategoryButton({
    category,
    isActive,
    onPress,
}: {
    category: (typeof CATEGORIES)[0];
    isActive: boolean;
    onPress: () => void;
}) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.9, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    return (
        <AnimatedPressable
            style={[
                styles.iconButton,
                animatedStyle,
            ]}
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="tab"
            accessibilityLabel={`${category.label} reminders`}
            accessibilityState={{ selected: isActive }}
        >
            <Ionicons
                name={isActive ? category.activeIcon : category.icon}
                size={20}
                color={isActive ? '#FFFFFF' : '#6b7280'}
            />
        </AnimatedPressable>
    );
}

// Animated tag button with scale effect
function TagButton({
    tag,
    isActive,
    onPress,
}: {
    tag: Tag;
    isActive: boolean;
    onPress: () => void;
}) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        backgroundColor: isActive ? '#e4e4e7' : 'rgba(0, 0, 0, 0.03)',
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.9, { damping: 15, stiffness: 300 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
    };

    return (
        <AnimatedPressable
            style={[styles.tagButton, animatedStyle]}
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="button"
            accessibilityLabel={`Filter by tag ${tag.name}`}
            accessibilityState={{ selected: isActive }}
        >
            <Ionicons
                name={isActive ? 'pricetag' : 'pricetag-outline'}
                size={16}
                color={isActive ? '#18181b' : '#9ca3af'}
            />
        </AnimatedPressable>
    );
}

export function DockBar({
    activeCategory,
    selectedTags,
    tags,
    onCategoryChange,
    onTagToggle,
    onAddTag,
}: DockBarProps) {
    const hasTags = tags.length > 0 || onAddTag;

    // Calculate indicator position based on active category index
    const activeIndex = useMemo(() => {
        return CATEGORIES.findIndex(cat => cat.id === activeCategory);
    }, [activeCategory]);

    const indicatorX = useSharedValue(activeIndex >= 0 ? activeIndex * (ICON_BUTTON_SIZE + ICON_BUTTON_GAP) : 0);

    useEffect(() => {
        if (activeIndex >= 0) {
            indicatorX.value = withSpring(activeIndex * (ICON_BUTTON_SIZE + ICON_BUTTON_GAP), {
                damping: 18,
                stiffness: 180,
            });
        }
    }, [activeIndex, indicatorX]);

    const indicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: indicatorX.value }],
    }));

    const handleCategoryPress = (categoryId: DockCategory) => {
        haptics.light();
        onCategoryChange(categoryId);
    };

    const handleTagPress = (tagId: string) => {
        haptics.light();
        onTagToggle(tagId);
    };

    const handleAddTagPress = () => {
        haptics.light();
        onAddTag?.();
    };

    return (
        <View style={styles.container}>
            <View style={styles.dockPill}>
                {/* Blur background for iOS */}
                {Platform.OS === 'ios' && (
                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                )}
                <View style={styles.backgroundOverlay} />

                <View style={styles.content}>
                    {/* Categories Section with animated indicator */}
                    <View style={styles.categoriesSection}>
                        {/* Animated selection indicator */}
                        <Animated.View style={[styles.selectionIndicator, indicatorStyle]} />

                        {CATEGORIES.map((category) => {
                            const isActive = activeCategory === category.id;
                            return (
                                <CategoryButton
                                    key={category.id}
                                    category={category}
                                    isActive={isActive}
                                    onPress={() => handleCategoryPress(category.id)}
                                />
                            );
                        })}
                    </View>

                    {/* Divider */}
                    {hasTags && <View style={styles.divider} />}

                    {/* Tags Section */}
                    {hasTags && (
                        <View style={styles.tagsViewport}>
                            <ScrollView
                                horizontal
                                bounces={false}
                                showsHorizontalScrollIndicator={false}
                                style={styles.tagsSection}
                                contentContainerStyle={styles.tagsContent}
                            >
                                {tags.map((tag) => {
                                    const isActive = selectedTags.includes(tag._id);
                                    return (
                                        <TagButton
                                            key={tag._id}
                                            tag={tag}
                                            isActive={isActive}
                                            onPress={() => handleTagPress(tag._id)}
                                        />
                                    );
                                })}

                                {onAddTag && (
                                    <AnimatedPressable
                                        style={styles.addTagButton}
                                        onPress={handleAddTagPress}
                                        accessibilityRole="button"
                                        accessibilityLabel="Add a new tag"
                                        accessibilityHint="Opens tag creation"
                                    >
                                        <Ionicons name="add" size={16} color="#d1d5db" />
                                    </AnimatedPressable>
                                )}
                            </ScrollView>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 34,
        left: 0,
        right: 0,
        alignItems: 'stretch',
        zIndex: 50,
        paddingHorizontal: 16,
    },
    dockPill: {
        width: '100%',
        borderRadius: 28,
        overflow: 'hidden',
    },
    backgroundOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: Platform.OS === 'ios'
            ? 'rgba(255, 255, 255, 0.75)'
            : 'rgba(255, 255, 255, 0.92)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.5)',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 6,
        paddingVertical: 6,
    },
    categoriesSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
        gap: ICON_BUTTON_GAP,
        position: 'relative',
    },
    selectionIndicator: {
        position: 'absolute',
        width: ICON_BUTTON_SIZE,
        height: ICON_BUTTON_SIZE,
        borderRadius: ICON_BUTTON_SIZE / 2,
        backgroundColor: '#18181b',
        zIndex: 0,
    },
    iconButton: {
        width: ICON_BUTTON_SIZE,
        height: ICON_BUTTON_SIZE,
        borderRadius: ICON_BUTTON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
    },
    divider: {
        width: 1,
        height: 28,
        backgroundColor: 'rgba(0, 0, 0, 0.08)',
        marginHorizontal: 8,
    },
    tagsViewport: {
        flex: 1,
        minWidth: 0,
    },
    tagsSection: {
        flex: 1,
    },
    tagsContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: 2,
        gap: 4,
    },
    tagButton: {
        width: ICON_BUTTON_SIZE,
        height: ICON_BUTTON_SIZE,
        borderRadius: ICON_BUTTON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addTagButton: {
        width: ICON_BUTTON_SIZE,
        height: ICON_BUTTON_SIZE,
        borderRadius: ICON_BUTTON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: '#d1d5db',
    },
});
