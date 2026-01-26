import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
    Keyboard,
    LayoutAnimation,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    UIManager,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { haptics } from '../utils/haptics';
import { BottomSheet } from './ui/BottomSheet';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

interface AddReminderSheetProps {
    visible: boolean;
    onClose: () => void;
    onSave: (data: { title: string; notes?: string; dueAt?: number; priority?: PriorityLevel }) => void;
}

const priorityOptions: { value: PriorityLevel; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: '#8E8E93' },
    { value: 'medium', label: 'Medium', color: '#007AFF' },
    { value: 'high', label: 'High', color: '#FF9500' },
    { value: 'urgent', label: 'Urgent', color: '#FF3B30' },
];

export function AddReminderSheet({ visible, onClose, onSave }: AddReminderSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const isDark = colorScheme === 'dark';

    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [priority, setPriority] = useState<PriorityLevel>('low');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [dueTime, setDueTime] = useState<Date | null>(null);

    // Accordion state
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const toggleDatePicker = () => {
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowDatePicker(!showDatePicker);
        setShowTimePicker(false); // Close other picker
    };

    const toggleTimePicker = () => {
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowTimePicker(!showTimePicker);
        setShowDatePicker(false); // Close other picker
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueDate(selectedDate);
        }
    };

    const handleTimeChange = (event: any, selectedDate?: Date) => {
        if (selectedDate) {
            setDueTime(selectedDate);
        }
    };

    const handleSave = () => {
        if (!title.trim()) return;

        haptics.success();

        let combinedDueAt: number | undefined;
        if (dueDate) {
            const combined = new Date(dueDate);
            if (dueTime) {
                combined.setHours(dueTime.getHours(), dueTime.getMinutes(), 0, 0);
            } else {
                combined.setHours(9, 0, 0, 0);
            }
            combinedDueAt = combined.getTime();
        }

        onSave({
            title: title.trim(),
            notes: notes.trim() || undefined,
            dueAt: combinedDueAt,
            priority,
        });

        resetForm();
        onClose();
    };

    const resetForm = () => {
        setTitle('');
        setNotes('');
        setPriority('low');
        setDueDate(null);
        setDueTime(null);
        setShowDatePicker(false);
        setShowTimePicker(false);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const formatDate = (date: Date) => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow';
        }
        return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <BottomSheet visible={visible} onClose={handleClose}>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleClose}>
                    <Text style={[styles.cancelButton, { color: colors.tint }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>New Reminder</Text>
                <TouchableOpacity onPress={handleSave} disabled={!title.trim()}>
                    <Text style={[
                        styles.saveButton,
                        { color: title.trim() ? colors.tint : colors.textSecondary }
                    ]}>
                        Add
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
                <View style={[styles.inputGroup, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                    <TextInput
                        style={[styles.titleInput, { color: colors.text }]}
                        placeholder="Title"
                        placeholderTextColor={colors.textSecondary}
                        value={title}
                        onChangeText={setTitle}
                        autoFocus
                    />
                    <View style={[styles.separator, { backgroundColor: isDark ? '#38383A' : '#E5E5EA' }]} />
                    <TextInput
                        style={[styles.notesInput, { color: colors.text }]}
                        placeholder="Notes"
                        placeholderTextColor={colors.textSecondary}
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Priority</Text>
                    <View style={styles.priorityContainer}>
                        {priorityOptions.map((option) => (
                            <TouchableOpacity
                                key={option.value}
                                style={[
                                    styles.priorityButton,
                                    {
                                        backgroundColor: priority === option.value
                                            ? option.color
                                            : isDark ? '#1C1C1E' : '#FFFFFF',
                                        borderColor: priority === option.value ? option.color : 'transparent',
                                    }
                                ]}
                                onPress={() => {
                                    haptics.light();
                                    setPriority(option.value);
                                }}
                            >
                                <Text style={[
                                    styles.priorityButtonText,
                                    { color: priority === option.value ? '#FFFFFF' : colors.text }
                                ]}>
                                    {option.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Due Date & Time</Text>
                    <View style={styles.dateTimeColumn}>

                        {/* Date Accordion */}
                        <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                            <TouchableOpacity
                                style={styles.accordionHeader}
                                onPress={toggleDatePicker}
                                activeOpacity={0.7}
                            >
                                <View style={styles.accordionLabelRow}>
                                    <View style={[styles.iconContainer, { backgroundColor: colors.tint }]}>
                                        <Ionicons name="calendar" size={18} color="#FFFFFF" />
                                    </View>
                                    <Text style={[styles.accordionLabel, { color: colors.text }]}>Date</Text>
                                </View>
                                <View style={styles.accordionValueRow}>
                                    <Text style={[
                                        styles.accordionValue,
                                        { color: dueDate ? colors.tint : colors.textSecondary }
                                    ]}>
                                        {dueDate ? formatDate(dueDate) : 'None'}
                                    </Text>
                                    {dueDate && (
                                        <TouchableOpacity onPress={() => setDueDate(null)} style={styles.clearButton}>
                                            <Ionicons name="close-circle-sharp" size={18} color={colors.textSecondary} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </TouchableOpacity>

                            {showDatePicker && (
                                <View style={[styles.pickerContainer, { borderTopColor: isDark ? '#38383A' : '#E5E5EA' }]}>
                                    <DateTimePicker
                                        value={dueDate || new Date()}
                                        mode="date"
                                        display="spinner"
                                        onChange={handleDateChange}
                                        minimumDate={new Date()}
                                        textColor={colors.text}
                                        style={styles.picker}
                                    />
                                </View>
                            )}
                        </View>

                        {/* Time Accordion */}
                        <View style={[styles.accordionItem, { backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF' }]}>
                            <TouchableOpacity
                                style={styles.accordionHeader}
                                onPress={toggleTimePicker}
                                activeOpacity={0.7}
                            >
                                <View style={styles.accordionLabelRow}>
                                    <View style={[styles.iconContainer, { backgroundColor: '#007AFF' }]}>
                                        <Ionicons name="time" size={18} color="#FFFFFF" />
                                    </View>
                                    <Text style={[styles.accordionLabel, { color: colors.text }]}>Time</Text>
                                </View>
                                <View style={styles.accordionValueRow}>
                                    <Text style={[
                                        styles.accordionValue,
                                        { color: dueTime ? colors.tint : colors.textSecondary }
                                    ]}>
                                        {dueTime ? formatTime(dueTime) : 'None'}
                                    </Text>
                                    {dueTime && (
                                        <TouchableOpacity onPress={() => setDueTime(null)} style={styles.clearButton}>
                                            <Ionicons name="close-circle-sharp" size={18} color={colors.textSecondary} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </TouchableOpacity>

                            {showTimePicker && (
                                <View style={[styles.pickerContainer, { borderTopColor: isDark ? '#38383A' : '#E5E5EA' }]}>
                                    <DateTimePicker
                                        value={dueTime || new Date()}
                                        mode="time"
                                        display="spinner"
                                        onChange={handleTimeChange}
                                        textColor={colors.text}
                                        style={styles.picker}
                                    />
                                </View>
                            )}
                        </View>

                    </View>
                </View>
            </ScrollView>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    cancelButton: {
        fontSize: 17,
    },
    saveButton: {
        fontSize: 17,
        fontWeight: '600',
    },
    form: {
        flex: 1,
        padding: 16,
    },
    inputGroup: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 24,
    },
    titleInput: {
        fontSize: 17,
        padding: 16,
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 16,
    },
    notesInput: {
        fontSize: 17,
        padding: 16,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    section: {
        marginBottom: 24,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10,
        marginLeft: 4,
    },
    priorityContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    priorityButton: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
    },
    priorityButtonText: {
        fontSize: 14,
        fontWeight: '600',
    },
    dateTimeColumn: {
        gap: 12,
    },
    accordionItem: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        minHeight: 52,
    },
    accordionLabelRow: {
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
    accordionLabel: {
        fontSize: 17,
    },
    accordionValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    accordionValue: {
        fontSize: 17,
    },
    clearButton: {
        padding: 4,
    },
    pickerContainer: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    picker: {
        height: 200, // Adjust as needed for spinner
    },
});
