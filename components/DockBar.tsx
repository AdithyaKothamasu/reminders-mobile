import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { Tag } from '../hooks/useTags';
import { HapticTouchable } from './ui/HapticTouchable';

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

interface DockBarProps {
    activeCategory: DockCategory | null;
    selectedTags: string[];
    tags: Tag[];
    onCategoryChange: (category: DockCategory) => void;
    onTagToggle: (tagId: string) => void;
    onAddTag?: () => void;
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

    return (
        <View style={styles.container}>
            <View style={styles.dockPill}>
                {/* Blur background for iOS */}
                {Platform.OS === 'ios' && (
                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                )}
                <View style={styles.backgroundOverlay} />

                <View style={styles.content}>
                    {/* Categories Section */}
                    <View style={styles.categoriesSection}>
                        {CATEGORIES.map((category) => {
                            const isActive = activeCategory === category.id;
                            return (
                                <HapticTouchable
                                    key={category.id}
                                    style={[
                                        styles.iconButton,
                                        isActive && styles.iconButtonActive,
                                    ]}
                                    onPress={() => onCategoryChange(category.id)}
                                    activeOpacity={0.7}
                                    accessibilityRole="tab"
                                    accessibilityLabel={`${category.label} reminders`}
                                    accessibilityState={{ selected: isActive }}
                                >
                                    <Ionicons
                                        name={isActive ? category.activeIcon : category.icon}
                                        size={20}
                                        color={isActive ? '#FFFFFF' : '#6b7280'}
                                    />
                                </HapticTouchable>
                            );
                        })}
                    </View>

                    {/* Divider */}
                    {hasTags && <View style={styles.divider} />}

                    {/* Tags Section */}
                    {hasTags && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.tagsSection}
                            contentContainerStyle={styles.tagsContent}
                        >
                            {tags.map((tag) => {
                                const isActive = selectedTags.includes(tag._id);
                                return (
                                    <HapticTouchable
                                        key={tag._id}
                                        style={[
                                            styles.tagButton,
                                            isActive && styles.tagButtonActive,
                                        ]}
                                        onPress={() => onTagToggle(tag._id)}
                                        activeOpacity={0.7}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Filter by tag ${tag.name}`}
                                        accessibilityState={{ selected: isActive }}
                                    >
                                        <Ionicons
                                            name={isActive ? 'pricetag' : 'pricetag-outline'}
                                            size={16}
                                            color={isActive ? '#18181b' : '#9ca3af'}
                                        />
                                    </HapticTouchable>
                                );
                            })}

                            {onAddTag && (
                                <HapticTouchable
                                    style={styles.addTagButton}
                                    onPress={onAddTag}
                                    activeOpacity={0.7}
                                    accessibilityRole="button"
                                    accessibilityLabel="Add a new tag"
                                    accessibilityHint="Opens tag creation"
                                >
                                    <Ionicons name="add" size={16} color="#d1d5db" />
                                </HapticTouchable>
                            )}
                        </ScrollView>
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
        alignItems: 'center',
        zIndex: 50,
        paddingHorizontal: 16,
    },
    dockPill: {
        borderRadius: 28,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.12,
                shadowRadius: 24,
            },
            android: {
                elevation: 12,
            },
        }),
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
        paddingHorizontal: 6,
        paddingVertical: 6,
    },
    categoriesSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconButtonActive: {
        backgroundColor: '#18181b',
        ...Platform.select({
            ios: {
                shadowColor: '#18181b',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
            },
            android: {
                elevation: 6,
            },
        }),
    },
    divider: {
        width: 1,
        height: 28,
        backgroundColor: 'rgba(0, 0, 0, 0.08)',
        marginHorizontal: 8,
    },
    tagsSection: {
        maxWidth: 176,
    },
    tagsContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    tagButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
    },
    tagButtonActive: {
        backgroundColor: '#e4e4e7',
    },
    addTagButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: '#d1d5db',
    },
});
