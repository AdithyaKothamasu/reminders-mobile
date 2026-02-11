import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { Tag } from '../hooks/useTags';
import { haptics } from '../utils/haptics';

/** Position rect returned by ref.measure() or onLayout */
export type AnchorPosition = {
    x: number;
    y: number;
    width: number;
    height: number;
};

type CategoryItem = {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
};

type FilterDropdownProps = {
    visible: boolean;
    onClose: () => void;
    anchorPosition: AnchorPosition;
} & (
    | {
          mode: 'category';
          categories: CategoryItem[];
          activeCategory: string | null;
          onCategorySelect: (id: string) => void;
          tags?: never;
          selectedTagIds?: never;
          onTagToggle?: never;
          onClearTags?: never;
      }
    | {
          mode: 'tag';
          tags: Tag[];
          selectedTagIds: string[];
          onTagToggle: (tagId: string) => void;
          onClearTags: () => void;
          categories?: never;
          activeCategory?: never;
          onCategorySelect?: never;
      }
);

/**
 * Resolve a tag icon name for display in the dropdown.
 * Strips the "ion:" prefix if present.
 */
function resolveTagIcon(tag: Tag): keyof typeof Ionicons.glyphMap {
    if (!tag.icon) return 'pricetag-outline';
    const raw = tag.icon.startsWith('ion:') ? tag.icon.slice(4) : tag.icon;
    return raw as keyof typeof Ionicons.glyphMap;
}

export function FilterDropdown(props: FilterDropdownProps) {
    const { visible, onClose, anchorPosition, mode } = props;
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    if (!visible) return null;

    // Position the dropdown just below the anchor, right-aligned to it
    const dropdownTop = anchorPosition.y + anchorPosition.height + 6;
    const dropdownRight = anchorPosition.x + anchorPosition.width;

    const cardBg = isDark
        ? Platform.OS === 'ios'
            ? 'rgba(44,44,46,0.92)'
            : '#2C2C2E'
        : Platform.OS === 'ios'
          ? 'rgba(255,255,255,0.95)'
          : '#FFFFFF';

    const cardBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
            {/* Backdrop */}
            <Pressable style={styles.backdrop} onPress={onClose} />

            {/* Dropdown card — right edge aligns with anchor's right edge */}
            <View
                style={[
                    styles.card,
                    {
                        top: dropdownTop,
                        right: undefined,
                        left: dropdownRight - 200, // card width = 200
                    },
                ]}
            >
                {Platform.OS === 'ios' && (
                    <BlurView
                        intensity={80}
                        tint={isDark ? 'dark' : 'light'}
                        style={StyleSheet.absoluteFill}
                    />
                )}
                <View
                    style={[
                        styles.cardInner,
                        {
                            backgroundColor: cardBg,
                            borderColor: cardBorder,
                        },
                    ]}
                >
                    <ScrollView
                        bounces={false}
                        showsVerticalScrollIndicator={false}
                        style={styles.scrollArea}
                    >
                        {mode === 'category' && props.categories.map((cat, index) => {
                            const isActive = props.activeCategory === cat.id;
                            return (
                                <Pressable
                                    key={cat.id}
                                    style={({ pressed }) => [
                                        styles.row,
                                        index < props.categories.length - 1 && [
                                            styles.rowBorder,
                                            { borderBottomColor: cardBorder },
                                        ],
                                        pressed && { opacity: 0.6 },
                                    ]}
                                    onPress={() => {
                                        haptics.light();
                                        props.onCategorySelect(cat.id);
                                        onClose();
                                    }}
                                    accessibilityRole="menuitem"
                                    accessibilityLabel={cat.label}
                                    accessibilityState={{ selected: isActive }}
                                >
                                    <Ionicons
                                        name={cat.icon}
                                        size={18}
                                        color={isActive ? colors.tint : colors.textSecondary}
                                        style={styles.rowIcon}
                                    />
                                    <Text
                                        style={[
                                            styles.rowLabel,
                                            { color: isActive ? colors.tint : colors.text },
                                            isActive && styles.rowLabelActive,
                                        ]}
                                    >
                                        {cat.label}
                                    </Text>
                                    {isActive && (
                                        <Ionicons name="checkmark" size={18} color={colors.tint} />
                                    )}
                                </Pressable>
                            );
                        })}

                        {mode === 'tag' && (
                            <>
                                {props.tags.length === 0 ? (
                                    <View style={styles.emptyRow}>
                                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                            No tags yet
                                        </Text>
                                    </View>
                                ) : (
                                    props.tags.map((tag, index) => {
                                        const isSelected = props.selectedTagIds.includes(tag._id);
                                        const iconName = resolveTagIcon(tag);
                                        return (
                                            <Pressable
                                                key={tag._id}
                                                style={({ pressed }) => [
                                                    styles.row,
                                                    index < props.tags.length - 1 && [
                                                        styles.rowBorder,
                                                        { borderBottomColor: cardBorder },
                                                    ],
                                                    pressed && { opacity: 0.6 },
                                                ]}
                                                onPress={() => {
                                                    haptics.light();
                                                    props.onTagToggle(tag._id);
                                                }}
                                                accessibilityRole="checkbox"
                                                accessibilityLabel={tag.name}
                                                accessibilityState={{ checked: isSelected }}
                                            >
                                                <View
                                                    style={[
                                                        styles.tagDot,
                                                        { backgroundColor: tag.color || colors.tint },
                                                    ]}
                                                >
                                                    <Ionicons name={iconName} size={12} color="#FFFFFF" />
                                                </View>
                                                <Text
                                                    style={[
                                                        styles.rowLabel,
                                                        { color: isSelected ? colors.tint : colors.text },
                                                        isSelected && styles.rowLabelActive,
                                                    ]}
                                                    numberOfLines={1}
                                                >
                                                    {tag.name}
                                                </Text>
                                                {isSelected && (
                                                    <Ionicons name="checkmark" size={18} color={colors.tint} />
                                                )}
                                            </Pressable>
                                        );
                                    })
                                )}

                                {/* Clear All */}
                                {props.selectedTagIds.length > 0 && (
                                    <Pressable
                                        style={({ pressed }) => [
                                            styles.row,
                                            styles.clearRow,
                                            { borderTopColor: cardBorder },
                                            pressed && { opacity: 0.6 },
                                        ]}
                                        onPress={() => {
                                            haptics.light();
                                            props.onClearTags();
                                        }}
                                        accessibilityRole="button"
                                        accessibilityLabel="Clear all tag filters"
                                    >
                                        <Ionicons
                                            name="close-circle-outline"
                                            size={18}
                                            color={colors.destructive}
                                            style={styles.rowIcon}
                                        />
                                        <Text style={[styles.rowLabel, { color: colors.destructive }]}>
                                            Clear All
                                        </Text>
                                    </Pressable>
                                )}
                            </>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const CARD_WIDTH = 200;
const MAX_HEIGHT = 320;

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
    card: {
        position: 'absolute',
        width: CARD_WIDTH,
        maxHeight: MAX_HEIGHT,
        borderRadius: 14,
        borderCurve: 'continuous',
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.15,
                shadowRadius: 20,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    cardInner: {
        borderRadius: 14,
        borderCurve: 'continuous',
        borderWidth: 1,
        overflow: 'hidden',
    },
    scrollArea: {
        maxHeight: MAX_HEIGHT,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 11,
        paddingHorizontal: 14,
    },
    rowBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    rowIcon: {
        marginRight: 10,
    },
    rowLabel: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
    },
    rowLabelActive: {
        fontWeight: '600',
    },
    tagDot: {
        width: 24,
        height: 24,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    clearRow: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    emptyRow: {
        paddingVertical: 20,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
    },
});
