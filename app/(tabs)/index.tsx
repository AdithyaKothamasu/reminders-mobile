
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthActions } from '@convex-dev/auth/react';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CreateListModal } from '../../components/CreateListModal';
import { ListItem } from '../../components/ListItem';
import { Colors, ListColorKey, ListColors } from '../../constants/Colors';
import { useLists, useSmartListCounts } from '../../hooks/useLists';

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const { lists, createList } = useLists();
  const smartCounts = useSmartListCounts();
  const { signOut } = useAuthActions(); // Keep this from original, it was removed in the provided snippet but not explicitly asked to be removed.

  const [isCreatingList, setIsCreatingList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleCreateList = async (name: string, color: ListColorKey) => {
    await createList({ name, color });
    setIsCreatingList(false);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const SmartListItem = ({
    type,
    count,
    icon,
    color
  }: {
    type: string;
    count: number;
    icon: string;
    color: string;
  }) => (
    <TouchableOpacity
      style={[styles.smartItem, { backgroundColor: colors.cardBackground }]}
      activeOpacity={0.7}
      onPress={() => router.push({ pathname: '/list/[id]' as any, params: { id: 'smart', type } })}
    >
      <View style={styles.smartHeader}>
        <View style={[styles.iconCircle, { backgroundColor: color }]}>
          <Ionicons name={icon as any} size={20} color="#FFFFFF" />
        </View>
        <Text style={[styles.smartCount, { color: colors.text }]}>{count}</Text>
      </View>
      <Text style={[styles.smartLabel, { color: colors.textSecondary }]}>{type}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity style={[styles.searchBar, { backgroundColor: colors.cardBackground }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <Text style={[styles.searchText, { color: colors.textSecondary }]}>Search</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.smartGrid}>
          <SmartListItem
            type="Today"
            count={smartCounts.today}
            icon="calendar"
            color={colors.tint}
          />
          <SmartListItem
            type="Scheduled"
            count={smartCounts.scheduled}
            icon="time"
            color={ListColors.red}
          />
          <SmartListItem
            type="All"
            count={smartCounts.all}
            icon="layers"
            color={ListColors.gray}
          />
          <SmartListItem
            type="Flagged"
            count={smartCounts.flagged}
            icon="flag"
            color={ListColors.orange}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>My Lists</Text>

        <View style={[styles.listGroup, { backgroundColor: colors.cardBackground }]}>
          {lists?.map((list: any, index: number) => (
            <View key={list._id}>
              <ListItem
                name={list.name}
                color={ListColors[list.color as ListColorKey] || list.color}
                onPress={() => router.push({ pathname: '/list/[id]' as any, params: { id: list._id } })}
              />
              {index < lists.length - 1 && (
                <View style={[styles.separator, { backgroundColor: colors.separator }]} />
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: Platform.OS === 'ios' ? 'transparent' : colors.cardBackground }]}>
        <TouchableOpacity
          style={styles.addListButton}
          onPress={() => setIsCreatingList(true)}
        >
          <Text style={[styles.addListText, { color: colors.tint }]}>Add List</Text>
        </TouchableOpacity>
      </View>


      <CreateListModal
        visible={isCreatingList}
        onSave={handleCreateList}
        onClose={() => setIsCreatingList(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
  },
  searchText: {
    marginLeft: 8,
    fontSize: 17,
  },
  content: {
    paddingBottom: 100,
  },
  smartGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 16,
    marginBottom: 24,
  },
  smartItem: {
    width: '47%',
    borderRadius: 12,
    padding: 12,
  },
  smartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartCount: {
    fontSize: 20,
    fontWeight: '700',
  },
  smartLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 16,
    marginBottom: 12,
  },
  listGroup: {
    borderRadius: 12,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56, // Align with text start
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  addListButton: {
    padding: 8,
  },
  addListText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
