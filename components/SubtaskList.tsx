import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    NativeSyntheticEvent,
    Pressable,
    StyleSheet,
    TextInput,
    TextInputFocusEventData,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { generateLocalSubtaskId, LocalSubtask, Subtask, useSubtasks } from '../hooks/useSubtasks';
import { Id } from '../lib/api';
import { haptics } from '../utils/haptics';
import { SubtaskItem } from './SubtaskItem';

interface SubtaskListLocalProps {
    mode: 'local';
    subtasks: LocalSubtask[];
    onSubtasksChange: (subtasks: LocalSubtask[]) => void;
    onInputFocus?: (event: NativeSyntheticEvent<TextInputFocusEventData>) => void;
    reminderId?: never;
}

interface SubtaskListRemoteProps {
    mode: 'remote';
    reminderId: Id<'reminders'>;
    onInputFocus?: (event: NativeSyntheticEvent<TextInputFocusEventData>) => void;
    subtasks?: never;
    onSubtasksChange?: never;
}

type SubtaskListProps = SubtaskListLocalProps | SubtaskListRemoteProps;

export function SubtaskList(props: SubtaskListProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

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

    return (
        <View style={styles.container}>
            {/* Subtask items */}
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
                        onInputFocus={props.onInputFocus}
                        isEditable
                    />
                );
            })}

            {/* Add subtask row */}
            <Pressable style={styles.addRow}>
                <View style={styles.addIconOuter}>
                    <View style={[styles.addIcon, { borderColor: colors.textTertiary }]}>
                        <Ionicons name="add" size={14} color={colors.textTertiary} />
                    </View>
                </View>
                <TextInput
                    style={[styles.addInput, { color: colors.text }]}
                    placeholder="Add subtask"
                    placeholderTextColor={colors.textTertiary}
                    value={newSubtaskTitle}
                    onChangeText={setNewSubtaskTitle}
                    onFocus={props.onInputFocus}
                    onSubmitEditing={handleAddSubtask}
                    returnKeyType="done"
                    selectionColor={colors.success}
                />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        // Parent card provides padding
    },
    addRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    addIconOuter: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    addIcon: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
    },
    addInput: {
        flex: 1,
        fontSize: 16,
        padding: 0,
        fontWeight: '400',
    },
});
