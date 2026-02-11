import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Dimensions,
    LayoutAnimation,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    UIManager,
    View,
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
// Content padding: 16 each side = 32. Gap between 3 columns = 8 * 2 = 16.
const MONTH_ITEM_WIDTH = (SCREEN_WIDTH - 32 - 16) / 3;
// Day grid: 7 columns with gap 6, padding 32 => (SCREEN_WIDTH - 32 - 36) / 7
const DAY_GRID_ITEM_SIZE = Math.floor((SCREEN_WIDTH - 32 - 36) / 7);
import { HapticTouchable } from './ui/HapticTouchable';
import { Colors } from '../constants/Colors';
import { IntervalUnit, RecurrenceConfig } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import { DAY_LETTERS, DAY_NAMES } from '../utils/recurrence-utils';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Frequency options for the custom page
type CustomFrequency = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';

const FREQUENCY_OPTIONS: { label: string; value: CustomFrequency; unit: IntervalUnit }[] = [
    { label: 'Hourly', value: 'hourly', unit: 'hour' },
    { label: 'Daily', value: 'daily', unit: 'day' },
    { label: 'Weekly', value: 'weekly', unit: 'week' },
    { label: 'Monthly', value: 'monthly', unit: 'month' },
    { label: 'Yearly', value: 'yearly', unit: 'year' },
];

// Unit labels for interval display
const UNIT_LABELS: Record<IntervalUnit, { singular: string; plural: string }> = {
    hour: { singular: 'hour', plural: 'hours' },
    day: { singular: 'day', plural: 'days' },
    week: { singular: 'week', plural: 'weeks' },
    month: { singular: 'month', plural: 'months' },
    year: { singular: 'year', plural: 'years' },
};

// Ordinal options for monthly "On the..." mode
const ORDINAL_OPTIONS = [
    { label: 'First', value: 1 },
    { label: 'Second', value: 2 },
    { label: 'Third', value: 3 },
    { label: 'Fourth', value: 4 },
    { label: 'Last', value: -1 },
];

// Day options for monthly ordinal mode (includes special options)
const ORDINAL_DAY_OPTIONS = [
    { label: 'Sunday', value: 0 },
    { label: 'Monday', value: 1 },
    { label: 'Tuesday', value: 2 },
    { label: 'Wednesday', value: 3 },
    { label: 'Thursday', value: 4 },
    { label: 'Friday', value: 5 },
    { label: 'Saturday', value: 6 },
];

const MONTH_LABELS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

type MonthlyMode = 'each' | 'onThe';

interface CustomRecurrencePageProps {
    initialConfig: RecurrenceConfig | null;
    onBack: () => void;
    onDone: (config: RecurrenceConfig) => void;
}

export function CustomRecurrencePage({
    initialConfig,
    onBack,
    onDone,
}: CustomRecurrencePageProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    // Derive initial frequency from config
    const getInitialFrequency = (): CustomFrequency => {
        if (!initialConfig || initialConfig.pattern !== 'custom') return 'daily';
        switch (initialConfig.intervalUnit) {
            case 'hour': return 'hourly';
            case 'day': return 'daily';
            case 'week': return 'weekly';
            case 'month': return 'monthly';
            case 'year': return 'yearly';
            default: return 'daily';
        }
    };

    const [frequency, setFrequency] = useState<CustomFrequency>(getInitialFrequency());
    const [interval, setInterval] = useState<number>(initialConfig?.interval || 1);
    const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
        initialConfig?.daysOfWeek || [new Date().getDay()]
    );
    const [daysOfMonth, setDaysOfMonth] = useState<number[]>(
        initialConfig?.daysOfMonth || [new Date().getDate()]
    );
    const [monthlyMode, setMonthlyMode] = useState<MonthlyMode>(
        initialConfig?.weekOfMonth ? 'onThe' : 'each'
    );
    const [ordinalWeek, setOrdinalWeek] = useState<number>(initialConfig?.weekOfMonth || 1);
    const [ordinalDay, setOrdinalDay] = useState<number>(initialConfig?.dayOfMonth || new Date().getDay());
    const [monthsOfYear, setMonthsOfYear] = useState<number[]>(
        initialConfig?.monthsOfYear || [new Date().getMonth() + 1]
    );

    const currentUnit = FREQUENCY_OPTIONS.find(f => f.value === frequency)?.unit || 'day';
    const unitLabel = interval > 1
        ? UNIT_LABELS[currentUnit].plural
        : UNIT_LABELS[currentUnit].singular;

    const handleFrequencyChange = (newFreq: CustomFrequency) => {
        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setFrequency(newFreq);
        setInterval(1);
    };

    const incrementInterval = () => {
        haptics.light();
        setInterval(prev => Math.min(prev + 1, 999));
    };

    const decrementInterval = () => {
        haptics.light();
        setInterval(prev => Math.max(prev - 1, 1));
    };

    const toggleDayOfWeek = (day: number) => {
        haptics.light();
        setDaysOfWeek(prev => {
            if (prev.includes(day)) {
                if (prev.length > 1) return prev.filter(d => d !== day);
                return prev; // Don't allow empty
            }
            return [...prev, day].sort();
        });
    };

    const toggleDayOfMonth = (day: number) => {
        haptics.light();
        setDaysOfMonth(prev => {
            if (prev.includes(day)) {
                if (prev.length > 1) return prev.filter(d => d !== day);
                return prev; // Don't allow empty
            }
            return [...prev, day].sort((a, b) => a - b);
        });
    };

    const toggleMonthOfYear = (month: number) => {
        haptics.light();
        setMonthsOfYear(prev => {
            if (prev.includes(month)) {
                if (prev.length > 1) return prev.filter(m => m !== month);
                return prev;
            }
            return [...prev, month].sort((a, b) => a - b);
        });
    };

    const handleDone = () => {
        haptics.success();
        const config: RecurrenceConfig = {
            pattern: 'custom',
            interval,
            intervalUnit: currentUnit,
            endType: initialConfig?.endType || 'never',
            endDate: initialConfig?.endDate,
            endCount: initialConfig?.endCount,
        };

        if (frequency === 'weekly') {
            config.daysOfWeek = daysOfWeek;
        }

        if (frequency === 'monthly') {
            if (monthlyMode === 'each') {
                config.daysOfMonth = daysOfMonth;
            } else {
                config.weekOfMonth = ordinalWeek;
                config.dayOfMonth = ordinalDay;
            }
        }

        if (frequency === 'yearly') {
            config.monthsOfYear = monthsOfYear;
        }

        onDone(config);
    };

    // Build summary text
    const getSummary = (): string => {
        const parts: string[] = [];
        if (interval === 1) {
            parts.push(frequency === 'hourly' ? 'Every hour' : `Every ${unitLabel}`);
        } else {
            parts.push(`Every ${interval} ${unitLabel}`);
        }

        if (frequency === 'weekly' && daysOfWeek.length > 0) {
            const dayNames = daysOfWeek.map(d => DAY_NAMES[d]).join(', ');
            parts.push(`on ${dayNames}`);
        }

        if (frequency === 'monthly') {
            if (monthlyMode === 'each' && daysOfMonth.length > 0) {
                const dayStrs = daysOfMonth.map(d => getOrdinalSuffix(d)).join(', ');
                parts.push(`on the ${dayStrs}`);
            } else if (monthlyMode === 'onThe') {
                const ordLabel = ORDINAL_OPTIONS.find(o => o.value === ordinalWeek)?.label || '';
                const dayLabel = ORDINAL_DAY_OPTIONS.find(d => d.value === ordinalDay)?.label || '';
                parts.push(`on the ${ordLabel.toLowerCase()} ${dayLabel}`);
            }
        }

        if (frequency === 'yearly' && monthsOfYear.length > 0) {
            const monthNames = monthsOfYear.map(m => MONTH_LABELS[m - 1]).join(', ');
            parts.push(`in ${monthNames}`);
        }

        return parts.join(' ');
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { borderBottomColor: colors.separator }]}>
                <HapticTouchable onPress={onBack} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={22} color={colors.tint} />
                    <Text style={[styles.backText, { color: colors.tint }]}>Back</Text>
                </HapticTouchable>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Custom</Text>
                <HapticTouchable onPress={handleDone}>
                    <Text style={[styles.doneButton, { color: colors.tint }]}>Done</Text>
                </HapticTouchable>
            </View>

            <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* Frequency Chips */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                        Frequency
                    </Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.frequencyRow}
                    >
                        {FREQUENCY_OPTIONS.map((option) => {
                            const isActive = frequency === option.value;
                            return (
                                <HapticTouchable
                                    key={option.value}
                                    style={[
                                        styles.frequencyChip,
                                        {
                                            backgroundColor: isActive
                                                ? colors.tint
                                                : colors.cardBackground,
                                            borderColor: isActive
                                                ? colors.tint
                                                : colors.separator,
                                        },
                                    ]}
                                    onPress={() => handleFrequencyChange(option.value)}
                                >
                                    <Text
                                        style={[
                                            styles.frequencyChipText,
                                            { color: isActive ? '#FFFFFF' : colors.text },
                                        ]}
                                    >
                                        {option.label}
                                    </Text>
                                </HapticTouchable>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* Interval Stepper */}
                <View style={styles.section}>
                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                        Repeat Every
                    </Text>
                    <View style={[styles.stepperCard, { backgroundColor: colors.cardBackground }]}>
                        <HapticTouchable
                            style={[
                                styles.stepperButton,
                                {
                                    backgroundColor: interval <= 1
                                        ? colors.surfaceTertiary
                                        : colors.tint,
                                },
                            ]}
                            onPress={decrementInterval}
                            disabled={interval <= 1}
                        >
                            <Ionicons
                                name="remove"
                                size={22}
                                color={interval <= 1 ? colors.textTertiary : '#FFFFFF'}
                            />
                        </HapticTouchable>
                        <View style={styles.stepperValueContainer}>
                            <Text style={[styles.stepperValue, { color: colors.text }]}>
                                {interval}
                            </Text>
                            <Text style={[styles.stepperUnit, { color: colors.textSecondary }]}>
                                {unitLabel}
                            </Text>
                        </View>
                        <HapticTouchable
                            style={[styles.stepperButton, { backgroundColor: colors.tint }]}
                            onPress={incrementInterval}
                        >
                            <Ionicons name="add" size={22} color="#FFFFFF" />
                        </HapticTouchable>
                    </View>
                </View>

                {/* Contextual Options */}
                {frequency === 'weekly' && (
                    <View style={styles.section}>
                        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                            On These Days
                        </Text>
                        <View style={styles.daysRow}>
                            {DAY_LETTERS.map((letter, index) => {
                                const isActive = daysOfWeek.includes(index);
                                return (
                                    <HapticTouchable
                                        key={index}
                                        onPress={() => toggleDayOfWeek(index)}
                                        style={[
                                            styles.dayCircle,
                                            {
                                                backgroundColor: isActive
                                                    ? colors.tint
                                                    : colors.cardBackground,
                                                borderColor: isActive
                                                    ? colors.tint
                                                    : colors.separator,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.dayCircleText,
                                                { color: isActive ? '#FFFFFF' : colors.text },
                                            ]}
                                        >
                                            {letter}
                                        </Text>
                                    </HapticTouchable>
                                );
                            })}
                        </View>
                    </View>
                )}

                {frequency === 'monthly' && (
                    <View style={styles.section}>
                        {/* Monthly mode toggle */}
                        <View style={[styles.modeToggleContainer, { backgroundColor: colors.surfaceTertiary }]}>
                            <HapticTouchable
                                style={[
                                    styles.modeToggle,
                                    monthlyMode === 'each' && [styles.modeToggleActive, { backgroundColor: colors.cardBackground }],
                                ]}
                                onPress={() => {
                                    haptics.selection();
                                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                    setMonthlyMode('each');
                                }}
                            >
                                <Text style={[
                                    styles.modeToggleText,
                                    { color: monthlyMode === 'each' ? colors.text : colors.textSecondary },
                                ]}>
                                    Each
                                </Text>
                            </HapticTouchable>
                            <HapticTouchable
                                style={[
                                    styles.modeToggle,
                                    monthlyMode === 'onThe' && [styles.modeToggleActive, { backgroundColor: colors.cardBackground }],
                                ]}
                                onPress={() => {
                                    haptics.selection();
                                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                    setMonthlyMode('onThe');
                                }}
                            >
                                <Text style={[
                                    styles.modeToggleText,
                                    { color: monthlyMode === 'onThe' ? colors.text : colors.textSecondary },
                                ]}>
                                    On the...
                                </Text>
                            </HapticTouchable>
                        </View>

                        {monthlyMode === 'each' ? (
                            <View style={styles.monthlyDaysSection}>
                                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                                    Days of Month
                                </Text>
                                <View style={styles.dayGrid}>
                                    {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                                        const isActive = daysOfMonth.includes(day);
                                        return (
                                            <HapticTouchable
                                                key={day}
                                                onPress={() => toggleDayOfMonth(day)}
                                                style={[
                                                    styles.dayGridItem,
                                                    {
                                                        backgroundColor: isActive
                                                            ? colors.tint
                                                            : colors.cardBackground,
                                                        borderColor: isActive
                                                            ? colors.tint
                                                            : colors.separator,
                                                    },
                                                ]}
                                            >
                                                <Text style={[
                                                    styles.dayGridText,
                                                    { color: isActive ? '#FFFFFF' : colors.text },
                                                ]}>
                                                    {day}
                                                </Text>
                                            </HapticTouchable>
                                        );
                                    })}
                                </View>
                            </View>
                        ) : (
                            <View style={styles.ordinalSection}>
                                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                                    Week
                                </Text>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.ordinalRow}
                                >
                                    {ORDINAL_OPTIONS.map((option) => {
                                        const isActive = ordinalWeek === option.value;
                                        return (
                                            <HapticTouchable
                                                key={option.value}
                                                onPress={() => {
                                                    haptics.light();
                                                    setOrdinalWeek(option.value);
                                                }}
                                                style={[
                                                    styles.ordinalChip,
                                                    {
                                                        backgroundColor: isActive
                                                            ? colors.tint
                                                            : colors.cardBackground,
                                                        borderColor: isActive
                                                            ? colors.tint
                                                            : colors.separator,
                                                    },
                                                ]}
                                            >
                                                <Text style={[
                                                    styles.ordinalChipText,
                                                    { color: isActive ? '#FFFFFF' : colors.text },
                                                ]}>
                                                    {option.label}
                                                </Text>
                                            </HapticTouchable>
                                        );
                                    })}
                                </ScrollView>

                                <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 16 }]}>
                                    Day
                                </Text>
                                <View style={styles.ordinalDayGrid}>
                                    {ORDINAL_DAY_OPTIONS.map((option) => {
                                        const isActive = ordinalDay === option.value;
                                        return (
                                            <HapticTouchable
                                                key={option.value}
                                                onPress={() => {
                                                    haptics.light();
                                                    setOrdinalDay(option.value);
                                                }}
                                                style={[
                                                    styles.ordinalDayChip,
                                                    {
                                                        backgroundColor: isActive
                                                            ? colors.tint
                                                            : colors.cardBackground,
                                                        borderColor: isActive
                                                            ? colors.tint
                                                            : colors.separator,
                                                    },
                                                ]}
                                            >
                                                <Text style={[
                                                    styles.ordinalDayChipText,
                                                    { color: isActive ? '#FFFFFF' : colors.text },
                                                ]}>
                                                    {option.label.slice(0, 3)}
                                                </Text>
                                            </HapticTouchable>
                                        );
                                    })}
                                </View>
                            </View>
                        )}
                    </View>
                )}

                {frequency === 'yearly' && (
                    <View style={styles.section}>
                        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                            In These Months
                        </Text>
                        <View style={styles.monthGrid}>
                            {MONTH_LABELS.map((label, index) => {
                                const monthNum = index + 1;
                                const isActive = monthsOfYear.includes(monthNum);
                                return (
                                    <HapticTouchable
                                        key={monthNum}
                                        onPress={() => toggleMonthOfYear(monthNum)}
                                        style={[
                                            styles.monthGridItem,
                                            {
                                                backgroundColor: isActive
                                                    ? colors.tint
                                                    : colors.cardBackground,
                                                borderColor: isActive
                                                    ? colors.tint
                                                    : colors.separator,
                                            },
                                        ]}
                                    >
                                        <Text style={[
                                            styles.monthGridText,
                                            { color: isActive ? '#FFFFFF' : colors.text },
                                        ]}>
                                            {label}
                                        </Text>
                                    </HapticTouchable>
                                );
                            })}
                        </View>
                    </View>
                )}

                {/* Summary Card */}
                <View style={[styles.summaryCard, {
                    backgroundColor: colors.cardBackground,
                    borderColor: colors.separator,
                }]}>
                    <Ionicons name="repeat" size={16} color={colors.tint} />
                    <Text style={[styles.summaryText, { color: colors.text }]}>
                        {getSummary()}
                    </Text>
                </View>

                {/* Bottom padding */}
                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

function getOrdinalSuffix(n: number): string {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    backText: {
        fontSize: 17,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
    },
    doneButton: {
        fontSize: 17,
        fontWeight: '600',
    },
    content: {
        flex: 1,
        padding: 16,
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
    // Frequency chips
    frequencyRow: {
        flexDirection: 'row',
        gap: 8,
    },
    frequencyChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderCurve: 'continuous',
    },
    frequencyChipText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // Interval stepper
    stepperCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        borderCurve: 'continuous',
        padding: 16,
        gap: 16,
    },
    stepperButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepperValueContainer: {
        flex: 1,
        alignItems: 'center',
    },
    stepperValue: {
        fontSize: 36,
        fontWeight: '700',
        lineHeight: 42,
    },
    stepperUnit: {
        fontSize: 14,
        fontWeight: '500',
        marginTop: 2,
    },
    // Day of week circles
    daysRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 6,
    },
    dayCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: 1,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayCircleText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // Monthly mode toggle
    modeToggleContainer: {
        flexDirection: 'row',
        borderRadius: 10,
        borderCurve: 'continuous',
        padding: 3,
        marginBottom: 16,
    },
    modeToggle: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 8,
        borderCurve: 'continuous',
        alignItems: 'center',
    },
    modeToggleActive: {
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 2,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    modeToggleText: {
        fontSize: 14,
        fontWeight: '600',
    },
    // Monthly days grid
    monthlyDaysSection: {
        marginTop: 0,
    },
    dayGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    dayGridItem: {
        width: DAY_GRID_ITEM_SIZE,
        height: DAY_GRID_ITEM_SIZE,
        borderRadius: 10,
        borderWidth: 1,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayGridText: {
        fontSize: 14,
        fontWeight: '600',
    },
    // Ordinal section
    ordinalSection: {
        marginTop: 0,
    },
    ordinalRow: {
        flexDirection: 'row',
        gap: 8,
    },
    ordinalChip: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderCurve: 'continuous',
    },
    ordinalChipText: {
        fontSize: 14,
        fontWeight: '600',
    },
    ordinalDayGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    ordinalDayChip: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderCurve: 'continuous',
    },
    ordinalDayChipText: {
        fontSize: 14,
        fontWeight: '600',
    },
    // Month grid (4x3)
    monthGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    monthGridItem: {
        width: MONTH_ITEM_WIDTH,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderCurve: 'continuous',
        alignItems: 'center',
    },
    monthGridText: {
        fontSize: 15,
        fontWeight: '600',
    },
    // Summary card
    summaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 16,
        borderRadius: 14,
        borderCurve: 'continuous',
        borderWidth: 1,
    },
    summaryText: {
        fontSize: 15,
        fontWeight: '500',
        flex: 1,
        lineHeight: 22,
    },
});
