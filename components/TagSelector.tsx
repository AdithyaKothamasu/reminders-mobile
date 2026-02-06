import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';
import { Tag, useTags } from '../hooks/useTags';
import { Id } from '../lib/api';
import { haptics } from '../utils/haptics';
import { TAG_COLORS, TagChip } from './TagChip';
import { BottomSheet } from './ui/BottomSheet';

const DEFAULT_TAG_ICON = 'ion:pricetag-outline';

const TAG_ICON_OPTIONS: (keyof typeof Ionicons.glyphMap)[] = [
    'pricetag-outline',
    'bookmark-outline',
    'star-outline',
    'flag-outline',
    'flame-outline',
    'bulb-outline',
    'sparkles-outline',
    'color-palette-outline',
    'create-outline',
    'book-outline',
    'briefcase-outline',
    'home-outline',
    'school-outline',
    'wallet-outline',
    'musical-notes-outline',
    'game-controller-outline',
    'walk-outline',
    'cafe-outline',
    'airplane-outline',
    'rocket-outline',
    'desktop-outline',
    'phone-portrait-outline',
    'videocam-outline',
    'camera-outline',
    'mic-outline',
    'key-outline',
    'lock-closed-outline',
    'link-outline',
    'pin-outline',
    'megaphone-outline',
];

interface TagSelectorProps {
    selectedTagIds: Id<'tags'>[];
    onTagsChange: (tagIds: Id<'tags'>[]) => void;
}

/**
 * Tag selector component that shows selected tags and allows adding/removing
 */
export function TagSelector({ selectedTagIds, onTagsChange }: TagSelectorProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const { tags } = useTags();
    const [showSheet, setShowSheet] = useState(false);

    const selectedTags = tags.filter((tag: Tag) => selectedTagIds.includes(tag._id));

    const handleRemoveTag = (tagId: Id<'tags'>) => {
        onTagsChange(selectedTagIds.filter(id => id !== tagId));
    };

    const handleOpenSheet = () => {
        haptics.light();
        setShowSheet(true);
    };

    return (
        <>
            <View style={styles.container}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tagsContainer}
                >
                    {selectedTags.map((tag: Tag) => (
                        <TagChip
                            key={tag._id}
                            name={tag.name}
                            color={tag.color}
                            icon={tag.icon}
                            selected
                            showRemoveButton
                            onRemove={() => handleRemoveTag(tag._id)}
                        />
                    ))}

                    <HapticTouchable
                        style={[
                            styles.addButton,
                            { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' },
                        ]}
                        onPress={handleOpenSheet}
                        accessibilityRole="button"
                        accessibilityLabel="Select tags"
                    >
                        <Ionicons name="add" size={18} color={colors.tint} />
                        <Text style={[styles.addButtonText, { color: colors.tint }]}>
                            {selectedTags.length === 0 ? 'Add Tag' : 'Add'}
                        </Text>
                    </HapticTouchable>
                </ScrollView>
            </View>

            <TagSelectorSheet
                visible={showSheet}
                selectedTagIds={selectedTagIds}
                onTagsChange={onTagsChange}
                onClose={() => setShowSheet(false)}
            />
        </>
    );
}

interface TagSelectorSheetProps {
    visible: boolean;
    selectedTagIds: Id<'tags'>[];
    onTagsChange: (tagIds: Id<'tags'>[]) => void;
    onClose: () => void;
}

/**
 * Bottom sheet for selecting and creating tags
 */
export function TagSelectorSheet({
    visible,
    selectedTagIds,
    onTagsChange,
    onClose,
}: TagSelectorSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const { tags, createTag } = useTags();
    const [searchQuery, setSearchQuery] = useState('');
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newTagName, setNewTagName] = useState('');
    const [newTagColor, setNewTagColor] = useState(TAG_COLORS[5]); // Default blue
    const [newTagIcon, setNewTagIcon] = useState(DEFAULT_TAG_ICON);

    const filteredTags = tags.filter((tag: Tag) =>
        tag.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleToggleTag = (tagId: Id<'tags'>) => {
        haptics.light();
        if (selectedTagIds.includes(tagId)) {
            onTagsChange(selectedTagIds.filter(id => id !== tagId));
        } else {
            onTagsChange([...selectedTagIds, tagId]);
        }
    };

    const handleCreateTag = async () => {
        if (!newTagName.trim()) return;

        haptics.success();
        const tagId = await createTag({
            name: newTagName.trim(),
            color: newTagColor,
            icon: newTagIcon,
        });

        // Add newly created tag to selection
        if (tagId) {
            onTagsChange([...selectedTagIds, tagId]);
        }

        // Reset form
        setNewTagName('');
        setNewTagColor(TAG_COLORS[5]);
        setNewTagIcon(DEFAULT_TAG_ICON);
        setShowCreateForm(false);
    };

    const handleClose = () => {
        setSearchQuery('');
        setShowCreateForm(false);
        setNewTagName('');
        setNewTagIcon(DEFAULT_TAG_ICON);
        onClose();
    };

    return (
        <BottomSheet visible={visible} onClose={handleClose}>
            <View style={styles.sheetHeader}>
                <HapticTouchable onPress={handleClose}>
                    <Text style={[styles.cancelButton, { color: colors.tint }]}>Done</Text>
                </HapticTouchable>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>Tags</Text>
                <HapticTouchable onPress={() => setShowCreateForm(!showCreateForm)}>
                    <Ionicons
                        name={showCreateForm ? 'close' : 'add'}
                        size={24}
                        color={colors.tint}
                    />
                </HapticTouchable>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
                <Ionicons name="search" size={18} color={colors.textSecondary} />
                <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    placeholder="Search tags..."
                    placeholderTextColor={colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                    <HapticTouchable onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                    </HapticTouchable>
                )}
            </View>

            {/* Create New Tag Form */}
            {showCreateForm && (
                <View style={[styles.createForm, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                    <Text style={[styles.createFormTitle, { color: colors.textSecondary }]}>
                        CREATE NEW TAG
                    </Text>
                    <View style={styles.createFormInputRow}>
                        <TextInput
                            style={[
                                styles.createFormInput,
                                {
                                    color: colors.text,
                                    backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
                                },
                            ]}
                            placeholder="Tag name"
                            placeholderTextColor={colors.textSecondary}
                            value={newTagName}
                            onChangeText={setNewTagName}
                            autoFocus
                        />
                        <HapticTouchable
                            style={[
                                styles.createButton,
                                { backgroundColor: colors.tint },
                                !newTagName.trim() && { opacity: 0.5 },
                            ]}
                            onPress={handleCreateTag}
                            disabled={!newTagName.trim()}
                            accessibilityRole="button"
                            accessibilityLabel="Create tag"
                        >
                            <Text style={styles.createButtonText}>Create</Text>
                        </HapticTouchable>
                    </View>

                    {/* Icon Picker */}
                    <View style={styles.pickerSection}>
                        <Text style={[styles.pickerLabel, { color: colors.textSecondary }]}>
                            ICON
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.iconPicker}
                        >
                            {TAG_ICON_OPTIONS.map((iconName) => (
                                <HapticTouchable
                                    key={iconName}
                                    style={[
                                        styles.iconOption,
                                        {
                                            backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
                                            borderColor: newTagIcon === `ion:${iconName}` ? newTagColor : 'transparent',
                                        },
                                        newTagIcon === `ion:${iconName}` && styles.iconOptionSelected,
                                    ]}
                                    onPress={() => {
                                        haptics.light();
                                        setNewTagIcon(`ion:${iconName}`);
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Select icon ${iconName}`}
                                >
                                    <Ionicons
                                        name={iconName}
                                        size={22}
                                        color={newTagIcon === `ion:${iconName}` ? newTagColor : colors.textSecondary}
                                    />
                                </HapticTouchable>
                            ))}
                        </ScrollView>
                    </View>

                    {/* Color Picker */}
                    <View style={styles.pickerSection}>
                        <Text style={[styles.pickerLabel, { color: colors.textSecondary }]}>
                            COLOR
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.colorPicker}
                        >
                            {TAG_COLORS.map((color) => (
                                <HapticTouchable
                                    key={color}
                                    style={[
                                        styles.colorOption,
                                        { backgroundColor: color },
                                        newTagColor === color && styles.colorOptionSelected,
                                    ]}
                                    onPress={() => {
                                        haptics.light();
                                        setNewTagColor(color);
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Select tag color"
                                >
                                    {newTagColor === color && (
                                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                                    )}
                                </HapticTouchable>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            )}

            {/* Tags List */}
            <ScrollView style={styles.tagsList} keyboardShouldPersistTaps="handled">
                {filteredTags.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {searchQuery ? 'No tags found' : 'No tags yet'}
                        </Text>
                        {!showCreateForm && (
                            <HapticTouchable onPress={() => setShowCreateForm(true)}>
                                <Text style={[styles.emptyAction, { color: colors.tint }]}>
                                    Create your first tag
                                </Text>
                            </HapticTouchable>
                        )}
                    </View>
                ) : (
                    filteredTags.map((tag: Tag) => {
                        const isSelected = selectedTagIds.includes(tag._id);
                        return (
                            <HapticTouchable
                                key={tag._id}
                                style={[
                                    styles.tagRow,
                                    { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' },
                                ]}
                                onPress={() => handleToggleTag(tag._id)}
                                accessibilityRole="button"
                                accessibilityLabel={`Tag ${tag.name}`}
                                accessibilityState={{ selected: isSelected }}
                            >
                                <View style={styles.tagRowLeft}>
                                    <View
                                        style={[
                                            styles.tagIconContainer,
                                            { backgroundColor: tag.color || '#007AFF' },
                                        ]}
                                    >
                                        {tag.icon?.startsWith('ion:') ? (
                                            <Ionicons
                                                name={tag.icon.slice(4) as keyof typeof Ionicons.glyphMap}
                                                size={18}
                                                color="#FFFFFF"
                                            />
                                        ) : tag.icon ? (
                                            <Text style={styles.tagIconText}>{tag.icon}</Text>
                                        ) : (
                                            <Ionicons name="pricetag-outline" size={18} color="#FFFFFF" />
                                        )}
                                    </View>
                                    <Text style={[styles.tagName, { color: colors.text }]}>
                                        {tag.name}
                                    </Text>
                                </View>
                                {isSelected && (
                                    <Ionicons name="checkmark" size={22} color={colors.tint} />
                                )}
                            </HapticTouchable>
                        );
                    })
                )}
            </ScrollView>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tagsContainer: {
        flexDirection: 'row',
        gap: 8,
        paddingRight: 8,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 4,
    },
    addButtonText: {
        fontSize: 14,
        fontWeight: '500',
    },
    // Sheet styles
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    sheetTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    cancelButton: {
        fontSize: 17,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 16,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
    },
    createForm: {
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
    },
    createFormTitle: {
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 0.5,
        marginBottom: 12,
    },
    createFormInputRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    createFormInput: {
        flex: 1,
        fontSize: 16,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
    },
    createButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        justifyContent: 'center',
    },
    createButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
    pickerSection: {
        marginBottom: 16,
    },
    pickerLabel: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.5,
        marginBottom: 10,
    },
    iconPicker: {
        flexDirection: 'row',
        gap: 8,
        paddingBottom: 4,
    },
    iconOption: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
    },
    iconOptionSelected: {
        borderWidth: 2.5,
    },
    iconText: {
        fontSize: 24,
    },
    colorPicker: {
        flexDirection: 'row',
        gap: 10,
    },
    colorOption: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    colorOptionSelected: {
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    tagsList: {
        flex: 1,
        paddingHorizontal: 16,
    },
    tagRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14,
        marginBottom: 8,
        borderRadius: 10,
    },
    tagRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    tagIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tagIconText: {
        fontSize: 18,
    },
    tagName: {
        fontSize: 16,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 16,
        marginBottom: 8,
    },
    emptyAction: {
        fontSize: 16,
        fontWeight: '500',
    },
});
