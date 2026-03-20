import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddButton } from '../../components/AddButton';
import { AddDoLaterSheet } from '../../components/AddDoLaterSheet';
import { DoLaterItemCard } from '../../components/DoLaterItem';
import { HapticTouchable } from '../../components/ui/HapticTouchable';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { useDoLater } from '../../hooks/useDoLater';
import type { DoLaterItem } from '../../lib/do-later-storage';

type FilterMode = 'active' | 'completed';

export default function DoLaterScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const {
        activeItems,
        completedItems,
        isLoading,
        addItem,
        editItem,
        toggleItem,
        removeItem,
        reload,
    } = useDoLater();

    const [filterMode, setFilterMode] = useState<FilterMode>('active');
    const [isAddSheetVisible, setIsAddSheetVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<DoLaterItem | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    const displayedItems = useMemo(() => {
        return filterMode === 'active' ? activeItems : completedItems;
    }, [filterMode, activeItems, completedItems]);

    const handleAddPress = useCallback(() => {
        setEditingItem(null);
        setIsAddSheetVisible(true);
    }, []);

    const handleCloseSheet = useCallback(() => {
        setIsAddSheetVisible(false);
        setEditingItem(null);
    }, []);

    const handleSave = useCallback(async (data: { title: string; description?: string }) => {
        if (editingItem) {
            await editItem(editingItem.id, data);
        } else {
            await addItem(data.title, data.description);
        }
    }, [editingItem, editItem, addItem]);

    const handleToggleComplete = useCallback(async (id: string) => {
        await toggleItem(id);
    }, [toggleItem]);

    const handlePress = useCallback((item: DoLaterItem) => {
        setEditingItem(item);
        setIsAddSheetVisible(true);
    }, []);

    const handleDelete = useCallback(async (id: string) => {
        await removeItem(id);
    }, [removeItem]);

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        await reload();
        setRefreshing(false);
    }, [reload]);

    const handleSettingsPress = () => {
        router.push('/(tabs)/settings');
    };

    // Empty state
    const renderEmptyState = () => {
        const isActiveFilter = filterMode === 'active';
        return (
            <View style={styles.emptyState}>
                <View style={[styles.emptyIconContainer, {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                }]}>
                    <Ionicons
                        name={isActiveFilter ? 'bookmark-outline' : 'checkmark-done-circle-outline'}
                        size={48}
                        color={colors.textTertiary}
                    />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    {isActiveFilter ? 'Nothing saved yet' : 'Nothing completed yet'}
                </Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                    {isActiveFilter
                        ? 'Save articles, videos, or tasks to do later.\nYou\'ll get nudged when you open distracting apps.'
                        : 'Complete some items to see them here.'}
                </Text>
            </View>
        );
    };

    return (
        <SafeAreaView
            style={[styles.container, { backgroundColor: colors.background }]}
            edges={['top']}
        >
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <HapticTouchable
                        style={styles.backButton}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <Ionicons name="chevron-back" size={24} color={colors.text} />
                    </HapticTouchable>
                    <View style={{ flex: 1 }} />
                    <HapticTouchable
                        style={styles.settingsButton}
                        onPress={handleSettingsPress}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Open settings"
                    >
                        <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
                    </HapticTouchable>
                </View>

                <View style={styles.headerTitleRow}>
                    <Text
                        style={[styles.title, { color: colors.text }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                    >
                        Do Later
                    </Text>

                    {/* Active / Completed filter toggle */}
                    <View style={[styles.filterToggle, {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                    }]}>
                        <HapticTouchable
                            style={[
                                styles.filterOption,
                                filterMode === 'active' && [styles.filterOptionActive, {
                                    backgroundColor: isDark ? '#FFFFFF' : '#18181b',
                                }],
                            ]}
                            onPress={() => setFilterMode('active')}
                            activeOpacity={0.7}
                        >
                            <Text style={[
                                styles.filterOptionText,
                                {
                                    color: filterMode === 'active'
                                        ? (isDark ? '#18181b' : '#FFFFFF')
                                        : colors.textSecondary,
                                },
                            ]}>
                                Active{activeItems.length > 0 ? ` (${activeItems.length})` : ''}
                            </Text>
                        </HapticTouchable>

                        <HapticTouchable
                            style={[
                                styles.filterOption,
                                filterMode === 'completed' && [styles.filterOptionActive, {
                                    backgroundColor: isDark ? '#FFFFFF' : '#18181b',
                                }],
                            ]}
                            onPress={() => setFilterMode('completed')}
                            activeOpacity={0.7}
                        >
                            <Text style={[
                                styles.filterOptionText,
                                {
                                    color: filterMode === 'completed'
                                        ? (isDark ? '#18181b' : '#FFFFFF')
                                        : colors.textSecondary,
                                },
                            ]}>
                                Done{completedItems.length > 0 ? ` (${completedItems.length})` : ''}
                            </Text>
                        </HapticTouchable>
                    </View>
                </View>
            </View>

            {/* List */}
            {displayedItems.length === 0 ? (
                <View style={[styles.listContent, styles.emptyListContent]}>
                    {renderEmptyState()}
                </View>
            ) : (
                <FlatList
                    data={displayedItems}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item, index }) => (
                        <DoLaterItemCard
                            item={item}
                            onToggleComplete={handleToggleComplete}
                            onPress={handlePress}
                            onDelete={handleDelete}
                            index={index}
                        />
                    )}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            tintColor={colors.tint}
                            colors={[colors.tint]}
                        />
                    }
                />
            )}

            {/* Add Button (FAB) */}
            <AddButton onPress={handleAddPress} isActive={isAddSheetVisible} />

            {/* Add / Edit Sheet */}
            <AddDoLaterSheet
                visible={isAddSheetVisible}
                onClose={handleCloseSheet}
                onSave={handleSave}
                editItem={editingItem ? { title: editingItem.title, description: editingItem.description } : null}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 8,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    settingsButton: {
        padding: 8,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    title: {
        fontSize: 34,
        fontWeight: '800',
        letterSpacing: -0.5,
        flex: 1,
    },
    filterToggle: {
        flexDirection: 'row',
        borderRadius: 8,
        padding: 2,
    },
    filterOption: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 6,
    },
    filterOptionActive: {},
    filterOptionText: {
        fontSize: 12,
        fontWeight: '700',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 120,
    },
    emptyListContent: {
        flex: 1,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        width: 88,
        height: 88,
        borderRadius: 44,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        fontWeight: '400',
        textAlign: 'center',
        lineHeight: 20,
    },
});
