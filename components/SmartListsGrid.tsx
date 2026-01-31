import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SmartListCard, SmartListType } from './SmartListCard';

interface SmartListsGridProps {
    counts: {
        today: number;
        scheduled: number;
        recurring: number;
        flagged: number;
        all: number;
    };
    onSelectList: (type: SmartListType) => void;
}

export function SmartListsGrid({ counts, onSelectList }: SmartListsGridProps) {
    return (
        <View style={styles.container}>
            <View style={styles.row}>
                <SmartListCard
                    type="today"
                    count={counts.today}
                    onPress={() => onSelectList('today')}
                />
                <SmartListCard
                    type="scheduled"
                    count={counts.scheduled}
                    onPress={() => onSelectList('scheduled')}
                />
            </View>
            <View style={styles.row}>
                <SmartListCard
                    type="recurring"
                    count={counts.recurring}
                    onPress={() => onSelectList('recurring')}
                />
                <SmartListCard
                    type="flagged"
                    count={counts.flagged}
                    onPress={() => onSelectList('flagged')}
                />
            </View>
            <View style={styles.row}>
                <SmartListCard
                    type="all"
                    count={counts.all}
                    onPress={() => onSelectList('all')}
                />
                <View style={styles.placeholder} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        gap: 12,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    placeholder: {
        flex: 1,
        minWidth: '45%',
    },
});
