import React, { useState } from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors, ListColorKey, ListColors } from '../constants/Colors';
import { haptics } from '../utils/haptics';
import { Button } from './ui/Button';

interface CreateListModalProps {
    visible: boolean;
    initialData?: {
        id: string;
        name: string;
        color: ListColorKey;
    };
    onSave: (name: string, color: ListColorKey, id?: string) => void;
    onDelete?: (id: string) => void;
    onClose: () => void;
}

export function CreateListModal({
    visible,
    initialData,
    onSave,
    onDelete,
    onClose,
}: CreateListModalProps) {
    const isEditing = !!initialData;

    const [name, setName] = useState(initialData?.name || '');
    const [selectedColor, setSelectedColor] = useState<ListColorKey>(
        initialData?.color || 'blue'
    );

    const handleSave = () => {
        if (!name.trim()) {
            return;
        }

        haptics.light();
        onSave(name.trim(), selectedColor, initialData?.id);
        setName('');
        setSelectedColor('blue');
        onClose();
    };

    const handleDelete = () => {
        if (initialData && onDelete) {
            haptics.medium();
            onDelete(initialData.id);
            onClose();
        }
    };

    const handleColorSelect = (color: ListColorKey) => {
        haptics.selection();
        setSelectedColor(color);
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
                        {isEditing ? 'Edit List' : 'New List'}
                    </Text>
                    <HapticTouchable onPress={handleSave} disabled={!name.trim()}>
                        <Text
                            style={[
                                styles.saveButton,
                                !name.trim() && styles.saveButtonDisabled,
                            ]}
                        >
                            Done
                        </Text>
                    </HapticTouchable>
                </View>

                <ScrollView style={styles.content}>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>List Name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter list name"
                            placeholderTextColor={Colors.light.textSecondary}
                            value={name}
                            onChangeText={setName}
                            autoFocus
                        />
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Color</Text>
                        <View style={styles.colorGrid}>
                            {(Object.keys(ListColors) as ListColorKey[]).map((colorKey) => (
                                <HapticTouchable
                                    key={colorKey}
                                    style={[
                                        styles.colorButton,
                                        {
                                            backgroundColor: ListColors[colorKey],
                                        },
                                        selectedColor === colorKey && styles.colorButtonSelected,
                                    ]}
                                    onPress={() => handleColorSelect(colorKey)}
                                    activeOpacity={0.7}
                                />
                            ))}
                        </View>
                    </View>

                    {isEditing && onDelete && (
                        <View style={styles.section}>
                            <Button
                                title="Delete List"
                                variant="destructive"
                                onPress={handleDelete}
                            />
                            <Text style={styles.deleteNote}>
                                Reminders will be moved to Inbox
                            </Text>
                        </View>
                    )}
                </ScrollView>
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
        paddingVertical: 16,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.light.textSecondary,
        marginBottom: 12,
        textTransform: 'uppercase',
    },
    input: {
        fontSize: 17,
        color: Colors.light.text,
        paddingVertical: 12,
        paddingHorizontal: 12,
        backgroundColor: Colors.light.background,
        borderRadius: 8,
    },
    colorGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    colorButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 3,
        borderColor: 'transparent',
    },
    colorButtonSelected: {
        borderColor: Colors.light.text,
        transform: [{ scale: 1.1 }],
    },
    deleteNote: {
        fontSize: 13,
        color: Colors.light.textSecondary,
        textAlign: 'center',
        marginTop: 8,
    },
});
