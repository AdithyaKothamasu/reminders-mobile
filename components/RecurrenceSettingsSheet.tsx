import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    Keyboard,
    LayoutAnimation,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    UIManager,
    View,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { HapticTouchable } from './ui/HapticTouchable';
import { CustomRecurrencePage } from './CustomRecurrencePage';
import { Colors } from '../constants/Colors';
import { EndType, IntervalUnit, RecurrenceConfig, RecurrencePattern } from '../types/recurrence';
import { haptics } from '../utils/haptics';
import {
    DAY_LETTERS,
    END_TYPE_OPTIONS,
    PATTERN_OPTIONS,
    getDefaultRecurrence,
    getRecurrenceLabel,
    isPremiumPattern,
} from '../utils/recurrence-utils';
import { BottomSheet } from './ui/BottomSheet';

const SCREEN_WIDTH = Dimensions.get('window').width;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface RecurrenceSettingsSheetProps {
    visible: boolean;
    value: RecurrenceConfig | null;
    onClose: () => void;
    onSave: (recurrence: RecurrenceConfig) => void;
    isPremium?: boolean;
    onUpgrade?: () => void;
}

export function RecurrenceSettingsSheet({
    visible,
    value,
    onClose,
    onSave,
    isPremium = false,
    onUpgrade,
}: RecurrenceSettingsSheetProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    // Local state for editing
    const [pattern, setPattern] = useState<RecurrencePattern>('daily');
    const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
    const [endType, setEndType] = useState<EndType>('never');
    const [endDate, setEndDate] = useState<Date>(new Date());
    const [endCount, setEndCount] = useState<number>(10);
    const [interval, setInterval] = useState<number>(1);
    const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>('day');
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);

    // Custom page navigation
    const [showCustomPage, setShowCustomPage] = useState(false);
    const [customConfig, setCustomConfig] = useState<RecurrenceConfig | null>(null);
    const slideX = useSharedValue(0);

    const animateToCustom = useCallback(() => {
        setShowCustomPage(true);
        slideX.value = withTiming(-SCREEN_WIDTH, {
            duration: 300,
            easing: Easing.out(Easing.cubic),
        });
    }, [slideX]);

    const animateFromCustom = useCallback(() => {
        slideX.value = withTiming(0, {
            duration: 300,
            easing: Easing.out(Easing.cubic),
        });
        // Delay hiding custom page until animation finishes
        setTimeout(() => setShowCustomPage(false), 320);
    }, [slideX]);

    const slideStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: slideX.value }],
    }));

    // Initialize from value when sheet opens
    useEffect(() => {
        if (visible) {
            if (value) {
                setPattern(value.pattern);
                setDaysOfWeek(value.daysOfWeek || []);
                setEndType(value.endType);
                setEndDate(value.endDate ? new Date(value.endDate) : new Date());
                setEndCount(value.endCount || 10);
                setInterval(value.interval || 1);
                setIntervalUnit(value.intervalUnit || 'day');
                // Preserve custom config for the custom page
                if (value.pattern === 'custom') {
                    setCustomConfig(value);
                }
            } else {
                // Default to daily
                const defaultConfig = getDefaultRecurrence('daily');
                setPattern(defaultConfig.pattern);
                setDaysOfWeek(defaultConfig.daysOfWeek || []);
                setEndType(defaultConfig.endType);
                setEndDate(new Date());
                setEndCount(10);
                setInterval(1);
                setIntervalUnit('day');
                setCustomConfig(null);
            }
            setShowEndDatePicker(false);
            setShowCustomPage(false);
            slideX.value = 0;
        }
    }, [visible, value, slideX]);

    const showUpgradeAlert = (feature: string) => {
        haptics.warning();
        Alert.alert(
            'Premium Feature',
            `${feature} is available with Premium. Upgrade to unlock all advanced recurring options.`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Upgrade', onPress: onUpgrade },
            ]
        );
    };

    const handlePatternSelect = (newPattern: RecurrencePattern) => {
        // Check if pattern requires premium
        if (!isPremium && isPremiumPattern(newPattern)) {
            showUpgradeAlert(PATTERN_OPTIONS.find(p => p.value === newPattern)?.label || 'This option');
            return;
        }

        haptics.selection();

        // Navigate to custom page instead of selecting inline
        if (newPattern === 'custom') {
            animateToCustom();
            return;
        }

        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setPattern(newPattern);

        // Set default days for weekly patterns
        if (newPattern === 'weekly' || newPattern === 'biweekly') {
            const today = new Date().getDay();
            setDaysOfWeek([today]);
        } else if (newPattern === 'weekdays') {
            setDaysOfWeek([1, 2, 3, 4, 5]);
        } else {
            setDaysOfWeek([]);
        }
    };

    const handleCustomBack = useCallback(() => {
        animateFromCustom();
    }, [animateFromCustom]);

    const handleCustomDone = useCallback((config: RecurrenceConfig) => {
        // Store the full custom config
        setCustomConfig(config);
        setPattern('custom');
        setInterval(config.interval || 1);
        setIntervalUnit(config.intervalUnit || 'day');
        // Preserve end type from custom page if set, otherwise keep current
        if (config.endType) {
            setEndType(config.endType);
            if (config.endDate) setEndDate(new Date(config.endDate));
            if (config.endCount) setEndCount(config.endCount);
        }
        animateFromCustom();
    }, [animateFromCustom]);

    const toggleDay = (dayIndex: number) => {
        haptics.light();
        if (daysOfWeek.includes(dayIndex)) {
            // Don't allow removing all days
            if (daysOfWeek.length > 1) {
                setDaysOfWeek(daysOfWeek.filter(d => d !== dayIndex));
            }
        } else {
            // For free users with weekly pattern, only allow single day selection
            if (!isPremium && pattern === 'weekly' && daysOfWeek.length >= 1) {
                showUpgradeAlert('Selecting multiple days');
                return;
            }
            setDaysOfWeek([...daysOfWeek, dayIndex].sort());
        }
    };

    const handleEndTypeChange = (newEndType: EndType) => {
        // End date and count are premium features
        if (!isPremium && newEndType !== 'never') {
            showUpgradeAlert(newEndType === 'date' ? 'End on date' : 'End after count');
            return;
        }

        haptics.selection();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setEndType(newEndType);
        if (newEndType === 'date') {
            setShowEndDatePicker(true);
        } else {
            setShowEndDatePicker(false);
        }
    };

    const handleSave = () => {
        haptics.success();

        const config: RecurrenceConfig = {
            pattern,
            endType,
        };

        // Add pattern-specific fields
        if (pattern === 'weekly' || pattern === 'biweekly' || pattern === 'weekdays') {
            config.daysOfWeek = daysOfWeek;
        }

        if (pattern === 'monthly') {
            config.dayOfMonth = new Date().getDate();
        }

        if (pattern === 'custom' && customConfig) {
            // Use the full custom config from the custom page
            config.interval = customConfig.interval;
            config.intervalUnit = customConfig.intervalUnit;
            config.daysOfWeek = customConfig.daysOfWeek;
            config.daysOfMonth = customConfig.daysOfMonth;
            config.dayOfMonth = customConfig.dayOfMonth;
            config.weekOfMonth = customConfig.weekOfMonth;
            config.monthsOfYear = customConfig.monthsOfYear;
        } else if (pattern === 'custom') {
            // Fallback if no custom config yet
            config.interval = interval;
            config.intervalUnit = intervalUnit;
        }

        // Add end condition fields
        if (endType === 'date') {
            config.endDate = endDate.getTime();
        } else if (endType === 'count') {
            config.endCount = endCount;
        }

        onSave(config);
    };

    const toggleEndDatePicker = () => {
        haptics.selection();
        Keyboard.dismiss();
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setShowEndDatePicker(!showEndDatePicker);
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const showDayPicker = pattern === 'weekly' || pattern === 'biweekly';

    return (
        <BottomSheet visible={visible} onClose={onClose} height={750}>
            <View style={styles.pagesContainer}>
                <Animated.View style={[styles.pagesRow, slideStyle]}>
                    {/* Page 1: Main frequency list */}
                    <View style={styles.page}>
                        <View style={[styles.header, { borderBottomColor: colors.separator }]}>
                            <HapticTouchable onPress={onClose}>
                                <Text style={[styles.cancelButton, { color: colors.tint }]}>Cancel</Text>
                            </HapticTouchable>
                            <Text style={[styles.headerTitle, { color: colors.text }]}>Repeat</Text>
                            <HapticTouchable onPress={handleSave}>
                                <Text style={[styles.saveButton, { color: colors.tint }]}>Done</Text>
                            </HapticTouchable>
                        </View>

                        <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
                            {/* Pattern Selection */}
                            <View style={styles.section}>
                                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                                    Frequency
                                </Text>
                                <View style={[styles.patternList, { backgroundColor: colors.cardBackground }]}>
                                    {PATTERN_OPTIONS.map((option, index) => (
                                        <React.Fragment key={option.value}>
                                            <HapticTouchable
                                                style={styles.patternItem}
                                                onPress={() => handlePatternSelect(option.value)}
                                            >
                                                <View style={styles.patternItemLeft}>
                                                    <View style={[styles.patternIcon, { backgroundColor: colors.tint }]}>
                                                        <Ionicons
                                                            name={option.icon as any}
                                                            size={16}
                                                            color="#FFFFFF"
                                                        />
                                                    </View>
                                                    <Text style={[styles.patternLabel, { color: colors.text }]}>
                                                        {option.label}
                                                    </Text>
                                                    {option.isPremium && !isPremium && (
                                                        <View style={styles.premiumBadge}>
                                                            <Ionicons name="lock-closed" size={12} color="#FFD700" />
                                                        </View>
                                                    )}
                                                </View>
                                                {option.value === 'custom' ? (
                                                    <Ionicons
                                                        name="chevron-forward"
                                                        size={18}
                                                        color={pattern === 'custom' ? colors.tint : colors.textSecondary}
                                                    />
                                                ) : pattern === option.value ? (
                                                    <Ionicons name="checkmark" size={22} color={colors.tint} />
                                                ) : option.isPremium && !isPremium ? (
                                                    <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                                                ) : null}
                                            </HapticTouchable>
                                            {/* Show custom period description below the row */}
                                            {option.value === 'custom' && pattern === 'custom' && customConfig && (
                                                <HapticTouchable
                                                    style={[styles.customDescriptionRow, { borderTopColor: colors.separator }]}
                                                    onPress={() => handlePatternSelect('custom')}
                                                >
                                                    <Ionicons name="repeat" size={14} color={colors.tint} style={{ marginLeft: 56 }} />
                                                    <Text style={[styles.customDescriptionText, { color: colors.tint }]} numberOfLines={2}>
                                                        {getRecurrenceLabel(customConfig)}
                                                    </Text>
                                                </HapticTouchable>
                                            )}
                                            {index < PATTERN_OPTIONS.length - 1 && (
                                                <View
                                                    style={[
                                                        styles.separator,
                                                        { backgroundColor: colors.separator },
                                                    ]}
                                                />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </View>
                            </View>

                            {/* Day of Week Picker */}
                            {showDayPicker && (
                                <View style={styles.section}>
                                    <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                                        On these days
                                    </Text>
                                    <View style={styles.daysContainer}>
                                        {DAY_LETTERS.map((letter, index) => (
                                            <HapticTouchable
                                                key={index}
                                                onPress={() => toggleDay(index)}
                                                style={[
                                                    styles.dayButton,
                                                    {
                                                        backgroundColor: daysOfWeek.includes(index)
                                                            ? colors.tint
                                                            : colors.cardBackground,
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.dayButtonText,
                                                        {
                                                            color: daysOfWeek.includes(index)
                                                                ? '#FFFFFF'
                                                                : colors.text,
                                                        },
                                                    ]}
                                                >
                                                    {letter}
                                                </Text>
                                            </HapticTouchable>
                                        ))}
                                    </View>
                                    {!isPremium && pattern === 'weekly' && (
                                        <Text style={[styles.premiumHint, { color: colors.textSecondary }]}>
                                            <Ionicons name="lock-closed" size={11} color="#FFD700" /> Premium unlocks multiple days
                                        </Text>
                                    )}
                                </View>
                            )}

                            {/* End Condition */}
                            <View style={styles.section}>
                                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                                    End Repeat
                                </Text>
                                <View style={[styles.endTypeList, { backgroundColor: colors.cardBackground }]}>
                                    {END_TYPE_OPTIONS.map((option, index) => (
                                        <React.Fragment key={option.value}>
                                            <HapticTouchable
                                                style={styles.endTypeItem}
                                                onPress={() => handleEndTypeChange(option.value)}
                                            >
                                                <View style={styles.endTypeLabelContainer}>
                                                    <Text style={[styles.endTypeLabel, { color: colors.text }]}>
                                                        {option.label}
                                                    </Text>
                                                    {option.value !== 'never' && !isPremium && (
                                                        <View style={styles.premiumBadge}>
                                                            <Ionicons name="lock-closed" size={12} color="#FFD700" />
                                                        </View>
                                                    )}
                                                </View>
                                                <View style={styles.endTypeRight}>
                                                    {option.value === 'date' && endType === 'date' && (
                                                        <HapticTouchable onPress={toggleEndDatePicker}>
                                                            <Text style={[styles.endDateValue, { color: colors.tint }]}>
                                                                {formatDate(endDate)}
                                                            </Text>
                                                        </HapticTouchable>
                                                    )}
                                                    {option.value === 'count' && endType === 'count' && (
                                                        <View style={styles.countInputContainer}>
                                                            <TextInput
                                                                style={[styles.countInput, { color: colors.text, borderColor: colors.separator }]}
                                                                value={String(endCount)}
                                                                onChangeText={(text) => setEndCount(parseInt(text) || 1)}
                                                                keyboardType="number-pad"
                                                                selectTextOnFocus
                                                            />
                                                            <Text style={[styles.countLabel, { color: colors.textSecondary }]}>
                                                                times
                                                            </Text>
                                                        </View>
                                                    )}
                                                    {endType === option.value ? (
                                                        <Ionicons name="checkmark" size={22} color={colors.tint} />
                                                    ) : option.value !== 'never' && !isPremium ? (
                                                        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                                                    ) : null}
                                                </View>
                                            </HapticTouchable>
                                            {index < END_TYPE_OPTIONS.length - 1 && (
                                                <View
                                                    style={[
                                                        styles.separator,
                                                        { backgroundColor: colors.separator },
                                                    ]}
                                                />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </View>

                                {/* End Date Picker */}
                                {endType === 'date' && showEndDatePicker && (
                                    <View style={[styles.datePickerContainer, { backgroundColor: colors.cardBackground }]}>
                                        <DateTimePicker
                                            value={endDate}
                                            mode="date"
                                            display="spinner"
                                            onChange={(event, date) => date && setEndDate(date)}
                                            minimumDate={new Date()}
                                            textColor={colors.text}
                                            style={styles.datePicker}
                                        />
                                    </View>
                                )}
                            </View>

                            {/* Preview */}
                            <View style={styles.previewSection}>
                                <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
                                    Summary
                                </Text>
                                <Text style={[styles.previewText, { color: colors.text }]}>
                                    {getRecurrenceLabel(
                                        pattern === 'custom' && customConfig
                                            ? { ...customConfig, endType, endDate: endDate.getTime(), endCount }
                                            : { pattern, daysOfWeek, endType, endDate: endDate.getTime(), endCount, interval, intervalUnit }
                                    )}
                                    {endType === 'date' ? ` until ${formatDate(endDate)}` : null}
                                    {endType === 'count' ? ` for ${endCount} times` : null}
                                </Text>
                            </View>
                        </ScrollView>
                    </View>

                    {/* Page 2: Custom configuration */}
                    <View style={styles.page}>
                        {showCustomPage ? (
                            <CustomRecurrencePage
                                initialConfig={customConfig}
                                onBack={handleCustomBack}
                                onDone={handleCustomDone}
                            />
                        ) : null}
                    </View>
                </Animated.View>
            </View>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    pagesContainer: {
        flex: 1,
        overflow: 'hidden',
    },
    pagesRow: {
        flexDirection: 'row',
        flex: 1,
        width: SCREEN_WIDTH * 2,
    },
    page: {
        width: SCREEN_WIDTH,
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
    patternList: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    patternItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    patternItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    patternIcon: {
        width: 28,
        height: 28,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    patternLabel: {
        fontSize: 17,
    },
    premiumBadge: {
        marginLeft: 6,
        backgroundColor: 'rgba(255, 215, 0, 0.15)',
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    customDescriptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 8,
        paddingRight: 16,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    customDescriptionText: {
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
        lineHeight: 20,
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 56,
    },
    daysContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    premiumHint: {
        fontSize: 12,
        marginTop: 8,
        textAlign: 'center',
    },
    dayButton: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayButtonText: {
        fontSize: 15,
        fontWeight: '600',
    },
    endTypeList: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    endTypeItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        minHeight: 48,
    },
    endTypeLabelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    endTypeLabel: {
        fontSize: 17,
    },
    endTypeRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    endDateValue: {
        fontSize: 15,
    },
    countInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    countInput: {
        fontSize: 17,
        fontWeight: '600',
        textAlign: 'center',
        width: 50,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderRadius: 8,
    },
    countLabel: {
        fontSize: 15,
    },
    datePickerContainer: {
        borderRadius: 12,
        marginTop: 12,
        overflow: 'hidden',
    },
    datePicker: {
        height: 200,
    },
    previewSection: {
        paddingTop: 16,
        paddingBottom: 40,
    },
    previewLabel: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        marginLeft: 4,
    },
    previewText: {
        fontSize: 15,
        lineHeight: 22,
        marginLeft: 4,
    },
});
