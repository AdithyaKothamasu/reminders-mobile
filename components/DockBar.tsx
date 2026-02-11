import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useCallback, useEffect, useRef } from 'react';
import {
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { Tag } from '../hooks/useTags';
import { haptics } from '../utils/haptics';

// Category types for the dock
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

const BUTTON_SIZE = 50;

interface DockBarProps {
    activeCategory: DockCategory | null;
    selectedTags: string[];
    tags: Tag[];
    onCategoryChange: (category: DockCategory) => void;
    onTagToggle: (tagId: string) => void;
    onAddTag?: () => void;
    /** When false, the tag section (divider, tag buttons, add-tag) is hidden. Defaults to true. */
    showTags?: boolean;
}

/**
 * Resolve a tag's icon name for Ionicons.
 * Tags store icons with an "ion:" prefix (e.g. "ion:bookmark-outline").
 * Strips the prefix, then returns the filled variant when active
 * and the outline variant when inactive.
 */
function getTagIconName(tag: Tag, isActive: boolean): keyof typeof Ionicons.glyphMap {
    if (!tag.icon) {
        return isActive ? 'pricetag' : 'pricetag-outline';
    }

    // Strip 'ion:' prefix if present
    const rawIcon = tag.icon.startsWith('ion:') ? tag.icon.slice(4) : tag.icon;

    if (isActive) {
        // Use filled variant: remove '-outline' suffix if present
        const filled = rawIcon.endsWith('-outline')
            ? rawIcon.replace(/-outline$/, '')
            : rawIcon;
        return filled as keyof typeof Ionicons.glyphMap;
    }

    // Use outline variant: add '-outline' if not already there
    const outline = rawIcon.endsWith('-outline')
        ? rawIcon
        : `${rawIcon}-outline`;
    return outline as keyof typeof Ionicons.glyphMap;
}

export function DockBar({
    activeCategory,
    selectedTags,
    tags,
    onCategoryChange,
    onTagToggle,
    onAddTag,
    showTags = true,
}: DockBarProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const scrollRef = useRef<ScrollView>(null);
    const scrollOffsetRef = useRef(0);
    const scrollWidthRef = useRef(0);
    const hasTags = showTags && (tags.length > 0 || !!onAddTag);

    // Track scroll position via ref (no re-renders)
    const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollOffsetRef.current = e.nativeEvent.contentOffset.x;
    }, []);

    const handleScrollViewLayout = useCallback((e: { nativeEvent: { layout: { width: number } } }) => {
        scrollWidthRef.current = e.nativeEvent.layout.width;
    }, []);

    // Compute the x offset of an item in the flat list
    // Categories are indices 0..4, tags start at index 5
    const ITEM_STEP = BUTTON_SIZE + 2; // button + gap
    const DIVIDER_SPACE = 6 + 1 + 6 + 2; // marginLeft + width + marginRight + gap

    const getItemX = useCallback((flatIndex: number): number => {
        const catCount = CATEGORIES.length;
        if (flatIndex < catCount) {
            return 6 + flatIndex * ITEM_STEP; // padding + index * step
        }
        const tagIdx = flatIndex - catCount;
        return 6 + catCount * ITEM_STEP + DIVIDER_SPACE + tagIdx * ITEM_STEP;
    }, [ITEM_STEP, DIVIDER_SPACE]);

    // Scroll to bring a partially-hidden item fully into view
    const scrollItemIntoView = useCallback((flatIndex: number) => {
        if (!hasTags) return; // no scrolling when dock fills evenly

        const itemX = getItemX(flatIndex);
        const itemEnd = itemX + BUTTON_SIZE;
        const scrollX = scrollOffsetRef.current;
        const visibleEnd = scrollX + scrollWidthRef.current;
        const edge = 8; // small padding so the item isn't flush against the edge

        if (itemX < scrollX + edge) {
            // Item is clipped on the left — scroll left to reveal it
            scrollRef.current?.scrollTo({ x: Math.max(0, itemX - edge), animated: true });
        } else if (itemEnd > visibleEnd - edge) {
            // Item is clipped on the right — scroll right to reveal it
            scrollRef.current?.scrollTo({
                x: itemEnd - scrollWidthRef.current + edge,
                animated: true,
            });
        }
    }, [hasTags, getItemX]);

    // Flash scroll indicators when tags become available to hint at scrollability
    useEffect(() => {
        if (hasTags) {
            const timer = setTimeout(() => {
                scrollRef.current?.flashScrollIndicators();
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [hasTags]);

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

    // Simple highlight background for active items
    const activeBg = isDark ? Colors.light.background : Colors.dark.background;

    return (
        <View style={styles.container}>
            <View style={styles.dockPill}>
                {/* Blur background for iOS */}
                {Platform.OS === 'ios' ? (
                    <BlurView
                        intensity={60}
                        tint={isDark ? 'dark' : 'light'}
                        style={StyleSheet.absoluteFill}
                    />
                ) : null}
                <View style={[styles.backgroundOverlay, {
                    backgroundColor: isDark
                        ? (Platform.OS === 'ios' ? 'rgba(28,28,30,0.75)' : 'rgba(28,28,30,0.92)')
                        : (Platform.OS === 'ios' ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.92)'),
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.5)',
                }]} />

                {/* Single horizontal ScrollView for everything */}
                <ScrollView
                    ref={scrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    bounces={hasTags}
                    scrollEnabled={hasTags}
                    onScroll={handleScroll}
                    onLayout={handleScrollViewLayout}
                    scrollEventThrottle={16}
                    contentContainerStyle={[
                        styles.scrollContent,
                        !hasTags && styles.scrollContentFill,
                    ]}
                >
                    {/* Category buttons */}
                    {CATEGORIES.map((category, catIndex) => {
                        const isActive = activeCategory === category.id;
                        return (
                            <Pressable
                                key={category.id}
                                style={({ pressed }) => [
                                    styles.dockButton,
                                    isActive ? { backgroundColor: activeBg } : undefined,
                                    pressed ? { opacity: 0.5 } : undefined,
                                ]}
                                onPress={() => {
                                    scrollItemIntoView(catIndex);
                                    handleCategoryPress(category.id);
                                }}
                                accessibilityRole="tab"
                                accessibilityLabel={`${category.label} reminders`}
                                accessibilityState={{ selected: isActive }}
                            >
                                <Ionicons
                                    name={isActive ? category.activeIcon : category.icon}
                                    size={24}
                                    color={isActive ? colors.textInverse : colors.textSecondary}
                                />
                            </Pressable>
                        );
                    })}

                    {/* Divider between categories and tags */}
                    {showTags && hasTags ? (
                        <View style={[styles.divider, {
                            backgroundColor: isDark
                                ? 'rgba(255,255,255,0.1)'
                                : 'rgba(0,0,0,0.08)',
                        }]} />
                    ) : null}

                    {/* Tag buttons with their own icons */}
                    {showTags && tags.map((tag, tagIndex) => {
                        const isActive = selectedTags.includes(tag._id);
                        const iconName = getTagIconName(tag, isActive);
                        return (
                            <Pressable
                                key={tag._id}
                                style={({ pressed }) => [
                                    styles.dockButton,
                                    {
                                        borderWidth: 1,
                                        borderColor: isActive ? colors.text : colors.textTertiary,
                                        backgroundColor: isActive
                                            ? (isDark ? 'rgba(18, 20, 21, 0.12)' : 'rgba(18, 18, 19, 0.08)')
                                            : 'transparent',
                                    },
                                    pressed ? { opacity: 0.5 } : undefined,
                                ]}
                                onPress={() => {
                                    scrollItemIntoView(CATEGORIES.length + tagIndex);
                                    handleTagPress(tag._id);
                                }}
                                accessibilityRole="checkbox"
                                accessibilityLabel={`Select tag ${tag.name}`}
                                accessibilityState={{ checked: isActive }}
                            >
                                <Ionicons
                                    name={iconName}
                                    size={20}
                                    color={isActive ? colors.text : colors.textTertiary}
                                />
                            </Pressable>
                        )
                    })}

                    {/* Add tag button */}
                    {showTags && onAddTag ? (
                        <Pressable
                            style={({ pressed }) => [
                                styles.addTagButton,
                                { borderColor: colors.textTertiary },
                                pressed ? { opacity: 0.5 } : undefined,
                            ]}
                            onPress={() => {
                                scrollItemIntoView(CATEGORIES.length + tags.length);
                                handleAddTagPress();
                            }}
                            accessibilityRole="button"
                            accessibilityLabel="Add a new tag"
                        >
                            <Ionicons name="add" size={16} color={colors.textTertiary} />
                        </Pressable>
                    ) : null}
                </ScrollView>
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
        borderCurve: 'continuous',
        overflow: 'hidden',
    },
    backgroundOverlay: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 1,
        borderRadius: 28,
        borderCurve: 'continuous',
    },
    scrollContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
        paddingVertical: 6,
        gap: 2,
    },
    scrollContentFill: {
        flexGrow: 1,
        justifyContent: 'space-evenly',
        gap: 0,
    },
    dockButton: {
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: BUTTON_SIZE / 2,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        width: 1,
        height: 28,
        marginHorizontal: 6,
        flexShrink: 0,
    },
    addTagButton: {
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: BUTTON_SIZE / 2,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: 'dashed',
    },
});
