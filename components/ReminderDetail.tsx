import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors, Priority, PriorityColors } from '../constants/Colors';
import { formatDateShort, formatTime } from '../utils/date';
import { haptics } from '../utils/haptics';
import { Button } from './ui/Button';

export interface ReminderDetailData {
    _id?: string;
    title: string;
    notes?: string;
    dueAt?: number;
    priority?: number;
    listId?: string;
    listColor?: string;
}

interface ReminderDetailProps {
    visible: boolean;
    reminder?: ReminderDetailData;
    onSave: (data: ReminderDetailData) => void;
    onDelete?: () => void;
    onClose: () => void;
}

export function ReminderDetail({
    visible,
    reminder,
    onSave,
    onDelete,
    onClose,
}: ReminderDetailProps) {
    const isEditing = !!reminder?._id;

    const [title, setTitle] = useState(reminder?.title || '');
    const [notes, setNotes] = useState(reminder?.notes || '');
    const [dueAt, setDueAt] = useState<Date | undefined>(
        reminder?.dueAt ? new Date(reminder.dueAt) : undefined
    );
    const [priority, setPriority] = useState(reminder?.priority || Priority.none);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const handleSave = () => {
        if (!title.trim()) {
            return;
        }

        haptics.light();
        onSave({
            _id: reminder?._id,
            title: title.trim(),
            notes: notes.trim() || undefined,
            dueAt: dueAt?.getTime(),
            priority,
            listId: reminder?.listId,
            listColor: reminder?.listColor,
        });
        onClose();
    };

    const handleDelete = () => {
        if (onDelete) {
            haptics.medium();
            onDelete();
            onClose();
        }
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        setShowDatePicker(Platform.OS === 'ios');
        if (selectedDate) {
            const newDate = dueAt ? new Date(dueAt) : new Date();
            newDate.setFullYear(selectedDate.getFullYear());
            newDate.setMonth(selectedDate.getMonth());
            newDate.setDate(selectedDate.getDate());
            setDueAt(newDate);
            haptics.selection();
        }
    };

    const handleTimeChange = (event: any, selectedTime?: Date) => {
        setShowTimePicker(Platform.OS === 'ios');
        if (selectedTime) {
            const newDate = dueAt || new Date();
            newDate.setHours(selectedTime.getHours());
            newDate.setMinutes(selectedTime.getMinutes());
            setDueAt(newDate);
            haptics.selection();
        }
    };

    const handlePrioritySelect = (newPriority: number) => {
        haptics.selection();
        setPriority(newPriority);
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <View style={styles.header}>
                    <HapticTouchable onPress={onClose}>
                        <Text style={styles.cancelButton}>Cancel</Text>
                    </HapticTouchable>
                    <Text style={styles.headerTitle}>
                        {isEditing ? 'Edit Reminder' : 'New Reminder'}
                    </Text>
                    <HapticTouchable onPress={handleSave} disabled={!title.trim()}>
                        <Text
                            style={[
                                styles.saveButton,
                                !title.trim() && styles.saveButtonDisabled,
                            ]}
                        >
                            Done
                        </Text>
                    </HapticTouchable>
                </View>

                <ScrollView style={styles.content}>
                    <View style={styles.section}>
                        <TextInput
                            style={styles.titleInput}
                            placeholder="Title"
                            placeholderTextColor={Colors.light.textSecondary}
                            value={title}
                            onChangeText={setTitle}
                            autoFocus
                        />
                    </View>

                    <View style={styles.section}>
                        <TextInput
                            style={styles.notesInput}
                            placeholder="Notes"
                            placeholderTextColor={Colors.light.textSecondary}
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                            numberOfLines={4}
                        />
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Due Date</Text>
                        <HapticTouchable
                            style={styles.row}
                            onPress={() => {
                                if (!dueAt) {
                                    setDueAt(new Date());
                                }
                                setShowDatePicker(true);
                            }}
                        >
                            <Ionicons
                                name="calendar-outline"
                                size={24}
                                color={Colors.light.tint}
                            />
                            <Text style={styles.rowText}>
                                {dueAt ? formatDateShort(dueAt) : 'Add Date'}
                            </Text>
                        </HapticTouchable>

                        {dueAt && (
                            <HapticTouchable
                                style={styles.row}
                                onPress={() => setShowTimePicker(true)}
                            >
                                <Ionicons
                                    name="time-outline"
                                    size={24}
                                    color={Colors.light.tint}
                                />
                                <Text style={styles.rowText}>{formatTime(dueAt)}</Text>
                            </HapticTouchable>
                        )}

                        {dueAt && (
                            <HapticTouchable
                                style={styles.row}
                                onPress={() => {
                                    setDueAt(undefined);
                                    haptics.light();
                                }}
                            >
                                <Ionicons
                                    name="close-circle-outline"
                                    size={24}
                                    color={Colors.light.destructive}
                                />
                                <Text style={[styles.rowText, { color: Colors.light.destructive }]}>
                                    Remove Date
                                </Text>
                            </HapticTouchable>
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Priority</Text>
                        <View style={styles.priorityContainer}>
                            {[Priority.none, Priority.low, Priority.medium, Priority.high].map(
                                (p) => (
                                    <HapticTouchable
                                        key={p}
                                        style={[
                                            styles.priorityButton,
                                            priority === p && styles.priorityButtonActive,
                                        ]}
                                        onPress={() => handlePrioritySelect(p)}
                                    >
                                        {p > 0 && (
                                            <Ionicons
                                                name="flag"
                                                size={20}
                                                color={
                                                    priority === p
                                                        ? '#FFFFFF'
                                                        : PriorityColors[p as keyof typeof PriorityColors]
                                                }
                                            />
                                        )}
                                        <Text
                                            style={[
                                                styles.priorityButtonText,
                                                priority === p && styles.priorityButtonTextActive,
                                            ]}
                                        >
                                            {p === 0
                                                ? 'None'
                                                : p === 1
                                                    ? 'Low'
                                                    : p === 2
                                                        ? 'Medium'
                                                        : 'High'}
                                        </Text>
                                    </HapticTouchable>
                                )
                            )}
                        </View>
                    </View>

                    {isEditing && onDelete && (
                        <View style={styles.section}>
                            <Button
                                title="Delete Reminder"
                                variant="destructive"
                                onPress={handleDelete}
                            />
                        </View>
                    )}
                </ScrollView>

                {showDatePicker && (
                    <DateTimePicker
                        value={dueAt || new Date()}
                        mode="date"
                        display="spinner"
                        onChange={handleDateChange}
                    />
                )}

                {showTimePicker && (
                    <DateTimePicker
                        value={dueAt || new Date()}
                        mode="time"
                        display="spinner"
                        onChange={handleTimeChange}
                    />
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
        backgroundColor: Colors.light.cardBackground,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: Colors.light.text,
    },
    cancelButton: {
        fontSize: 17,
        color: Colors.light.tint,
    },
    saveButton: {
        fontSize: 17,
        fontWeight: '600',
        color: Colors.light.tint,
    },
    saveButtonDisabled: {
        opacity: 0.3,
    },
    content: {
        flex: 1,
    },
    section: {
        backgroundColor: Colors.light.cardBackground,
        marginTop: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.light.textSecondary,
        marginBottom: 12,
        textTransform: 'uppercase',
    },
    titleInput: {
        fontSize: 28,
        fontWeight: '600',
        color: Colors.light.text,
    },
    notesInput: {
        fontSize: 16,
        color: Colors.light.text,
        minHeight: 100,
        textAlignVertical: 'top',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: Colors.light.separator,
    },
    rowText: {
        fontSize: 16,
        color: Colors.light.text,
        marginLeft: 12,
    },
    priorityContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.light.border,
        gap: 4,
    },
    priorityButtonActive: {
        backgroundColor: Colors.light.tint,
        borderColor: Colors.light.tint,
    },
    priorityButtonText: {
        fontSize: 14,
        color: Colors.light.text,
    },
    priorityButtonTextActive: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
});
