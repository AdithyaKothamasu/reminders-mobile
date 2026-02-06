import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { Tag } from '../hooks/useTags';

// Category types for the dock (left side - single select)
export type DockCategory = 'all' | 'today' | 'scheduled' | 'recurring' | 'completed';

// Category configuration matching HTML design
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
    return (
        <View style={styles.container}>
            {/* Blur background for iOS */}
            {Platform.OS === 'ios' ? (
                <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
            ) : null}

            {/* Background overlay matching HTML: bg-white/80 */}
            <View style={styles.backgroundOverlay} />

            <View style={styles.content}>
                {/* Left Section - Categories (clickable, single select) */}
                <View style={styles.categoriesSection}>
                    {CATEGORIES.map((category) => {
                        const isActive = activeCategory === category.id;
                        return (
                            <TouchableOpacity
                                key={category.id}
                                style={[
                                    styles.dockItem,
                                    isActive && styles.dockItemActive,
                                ]}
                                onPress={() => onCategoryChange(category.id)}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name={isActive ? category.activeIcon : category.icon}
                                    size={20}
                                    color={isActive ? '#FFFFFF' : '#71717a'}
                                />
                                {/* Active indicator dot */}
                                {isActive && <View style={styles.activeIndicatorDot} />}
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Divider - matching HTML: w-[1px] h-8 bg-gray-200 mx-2 */}
                <View style={styles.divider} />

                {/* Right Section - Tags (selectable, multi-select) */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.tagsSection}
                    contentContainerStyle={styles.tagsScrollContent}
                >
                    {tags.map((tag) => {
                        const isActive = selectedTags.includes(tag._id);
                        return (
                            <TouchableOpacity
                                key={tag._id}
                                style={[
                                    styles.tagItem,
                                    isActive ? styles.tagItemActive : styles.tagItemInactive,
                                ]}
                                onPress={() => onTagToggle(tag._id)}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="pricetag-outline"
                                    size={20}
                                    color={isActive ? '#18181b' : '#a1a1aa'}
                                />
                                {/* Active indicator dot for tags */}
                                {isActive && <View style={styles.tagActiveDot} />}
                            </TouchableOpacity>
                        );
                    })}

                    {/* Add Tag Button - matching HTML: border-dashed */}
                    {onAddTag && (
                        <TouchableOpacity
                            style={styles.addTagButton}
                            onPress={onAddTag}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="add" size={20} color="#d1d5db" />
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 24,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 50,
    },
    backgroundOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        // Matching HTML: bg-white/80 backdrop-blur-xl border border-white/40 shadow rounded-3xl ring-1 ring-black/5
        backgroundColor: Platform.OS === 'ios'
            ? 'rgba(255, 255, 255, 0.8)'
            : 'rgba(255, 255, 255, 0.95)',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        // Shadow matching HTML: shadow-[0_20px_40px_-12px_rgba(0,0,0,0.1)]
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 20 },
                shadowOpacity: 0.1,
                shadowRadius: 40,
            },
            android: {
                elevation: 16,
            },
        }),
    },
    content: {
        height: 72, // Matching HTML: h-[72px]
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8, // Matching HTML: p-2
        gap: 6, // Matching HTML: gap-1.5
    },
    categoriesSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6, // Matching HTML: gap-1.5
    },
    dockItem: {
        width: 48, // Matching HTML: w-12 h-12
        height: 48,
        borderRadius: 16, // Matching HTML: rounded-2xl
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    dockItemActive: {
        // Matching HTML: .dock-item-active
        backgroundColor: '#18181b',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 6,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    activeIndicatorDot: {
        position: 'absolute',
        bottom: -1,
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
    },
    divider: {
        // Matching HTML: w-[1px] h-8 bg-gray-200 mx-2
        width: 1,
        height: 32,
        backgroundColor: '#e5e7eb',
        marginHorizontal: 8,
    },
    tagsSection: {
        maxWidth: 180,
    },
    tagsScrollContent: {
        alignItems: 'center',
        gap: 6, // Matching HTML: gap-1.5
        paddingRight: 8,
    },
    tagItem: {
        // Matching HTML: w-12 h-12 rounded-2xl border-2
        width: 48,
        height: 48,
        borderRadius: 16,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    tagItemActive: {
        // Matching HTML: .tag-active
        borderColor: '#18181b',
        backgroundColor: '#e4e4e7',
    },
    tagItemInactive: {
        // Matching HTML: .tag-inactive
        borderColor: '#e4e4e7',
        backgroundColor: 'transparent',
    },
    tagActiveDot: {
        // Matching HTML: absolute right-2.5 top-2.5 w-1.5 h-1.5 rounded-full bg-gray-900
        position: 'absolute',
        right: 10,
        top: 10,
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#18181b',
    },
    addTagButton: {
        // Matching HTML: border-2 border-dashed border-gray-300
        width: 48,
        height: 48,
        borderRadius: 16,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: '#d1d5db',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
