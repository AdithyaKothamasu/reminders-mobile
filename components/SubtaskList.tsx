import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { generateLocalSubtaskId, LocalSubtask, Subtask, useSubtasks } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { haptics } from '../utils/haptics';
import { SubtaskItem } from './SubtaskItem';
import { HapticTouchable } from './ui/HapticTouchable';

interface SubtaskListLocalProps {
    mode: 'local';
    subtasks: LocalSubtask[];
    onSubtasksChange: (subtasks: LocalSubtask[]) => void;
    reminderId?: never;
}

interface SubtaskListRemoteProps {
    mode: 'remote';
    reminderId: Id<'reminders'>;
    subtasks?: never;
    onSubtasksChange?: never;
}

type SubtaskListProps = SubtaskListLocalProps | SubtaskListRemoteProps;

export function SubtaskList(props: SubtaskListProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

    // Use the hook for remote mode
    const remoteSubtasks = useSubtasks(props.mode === 'remote' ? props.reminderId : undefined);

    const isLocal = props.mode === 'local';
    const subtasks = isLocal ? props.subtasks : remoteSubtasks.subtasks;

    const handleAddSubtask = async () => {
        const trimmedTitle = newSubtaskTitle.trim();
        if (!trimmedTitle) return;

        haptics.light();

        if (isLocal) {
            const newSubtask: LocalSubtask = {
                id: generateLocalSubtaskId(),
                title: trimmedTitle,
                isCompleted: false,
            };
            props.onSubtasksChange([...props.subtasks, newSubtask]);
        } else {
            await remoteSubtasks.create(trimmedTitle);
        }

        setNewSubtaskTitle('');
    };

    const handleToggle = async (id: string) => {
        if (isLocal) {
            const updated = props.subtasks.map((s) =>
                s.id === id ? { ...s, isCompleted: !s.isCompleted } : s
            );
            props.onSubtasksChange(updated);
        } else {
            await remoteSubtasks.toggleComplete(id as Id<'subtasks'>);
        }
    };

    const handleDelete = async (id: string) => {
        if (isLocal) {
            const updated = props.subtasks.filter((s) => s.id !== id);
            props.onSubtasksChange(updated);
        } else {
            await remoteSubtasks.delete(id as Id<'subtasks'>);
        }
    };

    const handleUpdate = async (id: string, title: string) => {
        if (isLocal) {
            const updated = props.subtasks.map((s) =>
                s.id === id ? { ...s, title } : s
            );
            props.onSubtasksChange(updated);
        } else {
            await remoteSubtasks.update(id as Id<'subtasks'>, title);
        }
    };

    const completedCount = subtasks.filter((s: LocalSubtask | Subtask) => s.isCompleted).length;
    const totalCount = subtasks.length;

    return (
        <View style={styles.container}>
            {/* Header with count */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <View style={[styles.iconContainer, { backgroundColor: '#5856D6' }]}>
                        <Ionicons name="list" size={18} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>Subtasks</Text>
                </View>
                {totalCount > 0 && (
                    <Text style={[styles.countBadge, { color: colors.textSecondary }]}>
                        {completedCount}/{totalCount}
                    </Text>
                )}
            </View>

            {/* Subtask items */}
            <View style={styles.listContainer}>
                {subtasks.map((subtask: LocalSubtask | Subtask) => {
                    const id = isLocal ? (subtask as LocalSubtask).id : (subtask as Subtask)._id;
                    return (
                        <SubtaskItem
                            key={id}
                            id={id}
                            title={subtask.title}
                            isCompleted={subtask.isCompleted}
                            onToggle={() => handleToggle(id)}
                            onDelete={() => handleDelete(id)}
                            onUpdate={(title) => handleUpdate(id, title)}
                            isEditable={true}
                        />
                    );
                })}

                {/* Add subtask input */}
                <View style={[styles.addContainer, { backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7' }]}>
                    <View style={[styles.addIcon, { borderColor: colors.textSecondary }]}>
                        <Ionicons name="add" size={14} color={colors.textSecondary} />
                    </View>
                    <TextInput
                        style={[styles.addInput, { color: colors.text }]}
                        placeholder="Add subtask..."
                        placeholderTextColor={colors.textSecondary}
                        value={newSubtaskTitle}
                        onChangeText={setNewSubtaskTitle}
                        onSubmitEditing={handleAddSubtask}
                        returnKeyType="done"
                    />
                    {newSubtaskTitle.trim() && (
                        <HapticTouchable
                            style={[styles.addButton, { backgroundColor: colors.tint }]}
                            onPress={handleAddSubtask}
                        >
                            <Text style={styles.addButtonText}>Add</Text>
                        </HapticTouchable>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 8,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconContainer: {
        width: 30,
        height: 30,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '500',
    },
    countBadge: {
        fontSize: 15,
        fontWeight: '500',
    },
    listContainer: {
        gap: 0,
    },
    addContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginTop: 4,
    },
    addIcon: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    addInput: {
        flex: 1,
        fontSize: 15,
        padding: 0,
    },
    addButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        marginLeft: 8,
    },
    addButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
});
