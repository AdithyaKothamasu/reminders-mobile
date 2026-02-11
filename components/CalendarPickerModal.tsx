import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useState } from 'react';
import {
    LayoutAnimation,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    UIManager,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/use-color-scheme';
import { haptics } from '../utils/haptics';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type ViewMode = 'day' | 'month' | 'year';

interface CalendarPickerModalProps {
    visible: boolean;
    selectedDate: string | null;
    onSelect: (date: string) => void;
    onClose: () => void;
    minDate?: string;
}

// --- Helpers ---
function getDaysInMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
    return new Date(year, month, 1).getDay();
}

function toDateString(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDate(dateStr: string): { year: number; month: number; day: number } {
    const [y, m, d] = dateStr.split('-').map(Number);
    return { year: y, month: m - 1, day: d };
}

// --- Component ---
export function CalendarPickerModal({
    visible,
    selectedDate,
    onSelect,
    onClose,
    minDate,
}: CalendarPickerModalProps) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    const today = useMemo(() => new Date(), []);
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDay = today.getDate();

    const initial = selectedDate ? parseDate(selectedDate) : { year: todayYear, month: todayMonth, day: todayDay };

    const [viewMode, setViewMode] = useState<ViewMode>('day');
    const [viewYear, setViewYear] = useState(initial.year);
    const [viewMonth, setViewMonth] = useState(initial.month);

    const minParsed = useMemo(() => (minDate ? parseDate(minDate) : null), [minDate]);

    // Reset state when modal opens
    const handleClose = useCallback(() => {
        setViewMode('day');
        onClose();
    }, [onClose]);

    const animateTransition = () => {
        LayoutAnimation.configureNext({
            duration: 250,
            update: { type: 'easeInEaseOut', property: 'opacity' },
            create: { type: 'easeInEaseOut', property: 'opacity' },
            delete: { type: 'easeInEaseOut', property: 'opacity' },
        });
    };

    // --- Navigation ---
    const goToPrevMonth = () => {
        haptics.selection();
        animateTransition();
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const goToNextMonth = () => {
        haptics.selection();
        animateTransition();
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const goToPrevYear = () => {
        haptics.selection();
        animateTransition();
        setViewYear((y) => y - 1);
    };

    const goToNextYear = () => {
        haptics.selection();
        animateTransition();
        setViewYear((y) => y + 1);
    };

    const goToPrevYearPage = () => {
        haptics.selection();
        animateTransition();
        setViewYear((y) => y - 12);
    };

    const goToNextYearPage = () => {
        haptics.selection();
        animateTransition();
        setViewYear((y) => y + 12);
    };

    const openMonthView = () => {
        haptics.light();
        animateTransition();
        setViewMode('month');
    };

    const openYearView = () => {
        haptics.light();
        animateTransition();
        setViewMode('year');
    };

    const selectMonth = (month: number) => {
        haptics.light();
        animateTransition();
        setViewMonth(month);
        setViewMode('day');
    };

    const selectYear = (year: number) => {
        haptics.light();
        animateTransition();
        setViewYear(year);
        setViewMode('month');
    };

    const selectDay = (day: number) => {
        haptics.light();
        const dateStr = toDateString(viewYear, viewMonth, day);
        onSelect(dateStr);
    };

    // --- Disabled checks ---
    const isMonthDisabled = (year: number, month: number): boolean => {
        if (!minParsed) return false;
        if (year < minParsed.year) return true;
        if (year === minParsed.year && month < minParsed.month) return true;
        return false;
    };

    const isYearDisabled = (year: number): boolean => {
        if (!minParsed) return false;
        return year < minParsed.year;
    };

    const isDayDisabled = (year: number, month: number, day: number): boolean => {
        if (!minParsed) return false;
        const dateVal = new Date(year, month, day).getTime();
        const minVal = new Date(minParsed.year, minParsed.month, minParsed.day).getTime();
        return dateVal < minVal;
    };

    // --- Render: Day View ---
    const renderDayView = () => {
        const daysInMonth = getDaysInMonth(viewYear, viewMonth);
        const firstDay = getFirstDayOfWeek(viewYear, viewMonth);

        const selectedParsed = selectedDate ? parseDate(selectedDate) : null;

        // Build grid cells
        const cells: { day: number; inMonth: boolean; disabled: boolean }[] = [];

        // Previous month trailing days
        const prevMonthDays = getDaysInMonth(
            viewMonth === 0 ? viewYear - 1 : viewYear,
            viewMonth === 0 ? 11 : viewMonth - 1
        );
        for (let i = firstDay - 1; i >= 0; i--) {
            cells.push({ day: prevMonthDays - i, inMonth: false, disabled: true });
        }

        // Current month days
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({
                day: d,
                inMonth: true,
                disabled: isDayDisabled(viewYear, viewMonth, d),
            });
        }

        // Next month leading days (fill to complete rows)
        const totalRows = Math.ceil(cells.length / 7);
        const totalCells = totalRows * 7;
        for (let d = 1; cells.length < totalCells; d++) {
            cells.push({ day: d, inMonth: false, disabled: true });
        }

        return (
            <View>
                {/* Header */}
                <View style={styles.navRow}>
                    <Pressable onPress={goToPrevMonth} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={openMonthView} style={styles.navTitleButton} hitSlop={4}>
                        <Text style={[styles.navTitle, { color: colors.text }]}>
                            {MONTH_FULL[viewMonth]} {viewYear}
                        </Text>
                        <Ionicons name="chevron-down" size={14} color={colors.textSecondary} style={{ marginLeft: 4 }} />
                    </Pressable>
                    <Pressable onPress={goToNextMonth} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </Pressable>
                </View>

                {/* Day-of-week headers */}
                <View style={styles.dayHeaderRow}>
                    {DAY_HEADERS.map((d, i) => (
                        <View key={i} style={styles.dayHeaderCell}>
                            <Text style={[styles.dayHeaderText, { color: colors.textSecondary }]}>{d}</Text>
                        </View>
                    ))}
                </View>

                {/* Day grid */}
                <View style={styles.dayGrid}>
                    {Array.from({ length: totalRows }).map((_, rowIdx) => (
                        <View key={rowIdx} style={styles.dayRow}>
                            {cells.slice(rowIdx * 7, rowIdx * 7 + 7).map((cell, colIdx) => {
                                const isToday =
                                    cell.inMonth &&
                                    viewYear === todayYear &&
                                    viewMonth === todayMonth &&
                                    cell.day === todayDay;
                                const isSelected =
                                    cell.inMonth &&
                                    selectedParsed !== null &&
                                    viewYear === selectedParsed.year &&
                                    viewMonth === selectedParsed.month &&
                                    cell.day === selectedParsed.day;

                                return (
                                    <Pressable
                                        key={colIdx}
                                        style={styles.dayCell}
                                        onPress={
                                            cell.inMonth && !cell.disabled
                                                ? () => selectDay(cell.day)
                                                : undefined
                                        }
                                        disabled={!cell.inMonth || cell.disabled}
                                    >
                                        <View
                                            style={[
                                                styles.dayCellInner,
                                                isSelected && { backgroundColor: colors.tint },
                                                isToday && !isSelected && { borderWidth: 1.5, borderColor: colors.tint },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.dayText,
                                                    { color: colors.text },
                                                    !cell.inMonth && { color: colors.surfaceTertiary },
                                                    cell.disabled && cell.inMonth && { color: colors.surfaceTertiary },
                                                    isToday && !isSelected && { color: colors.tint, fontWeight: '700' },
                                                    isSelected && { color: '#FFFFFF', fontWeight: '700' },
                                                ]}
                                            >
                                                {cell.day}
                                            </Text>
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    // --- Render: Month View ---
    const renderMonthView = () => {
        const selectedParsed = selectedDate ? parseDate(selectedDate) : null;

        return (
            <View>
                {/* Header */}
                <View style={styles.navRow}>
                    <Pressable onPress={goToPrevYear} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable onPress={openYearView} style={styles.navTitleButton} hitSlop={4}>
                        <Text style={[styles.navTitle, { color: colors.text }]}>{viewYear}</Text>
                        <Ionicons name="chevron-down" size={14} color={colors.textSecondary} style={{ marginLeft: 4 }} />
                    </Pressable>
                    <Pressable onPress={goToNextYear} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </Pressable>
                </View>

                {/* Month grid: 4 rows x 3 columns */}
                <View style={styles.monthGrid}>
                    {Array.from({ length: 4 }).map((_, rowIdx) => (
                        <View key={rowIdx} style={styles.monthRow}>
                            {MONTH_SHORT.slice(rowIdx * 3, rowIdx * 3 + 3).map((name, colIdx) => {
                                const monthIdx = rowIdx * 3 + colIdx;
                                const disabled = isMonthDisabled(viewYear, monthIdx);
                                const isCurrent =
                                    viewYear === todayYear && monthIdx === todayMonth;
                                const isSelected =
                                    selectedParsed !== null &&
                                    viewYear === selectedParsed.year &&
                                    monthIdx === selectedParsed.month;

                                return (
                                    <Pressable
                                        key={colIdx}
                                        style={[
                                            styles.monthCell,
                                            { backgroundColor: colors.surfaceSecondary, borderColor: 'transparent' },
                                            isSelected && { backgroundColor: colors.tint, borderColor: colors.tint },
                                            isCurrent && !isSelected && { borderColor: colors.tint },
                                        ]}
                                        onPress={disabled ? undefined : () => selectMonth(monthIdx)}
                                        disabled={disabled}
                                    >
                                        <Text
                                            style={[
                                                styles.monthText,
                                                { color: colors.text },
                                                disabled && { color: colors.surfaceTertiary },
                                                isCurrent && !isSelected && { color: colors.tint },
                                                isSelected && { color: '#FFFFFF', fontWeight: '700' },
                                            ]}
                                        >
                                            {name}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    // --- Render: Year View ---
    const renderYearView = () => {
        const startYear = Math.floor(viewYear / 12) * 12;
        const years = Array.from({ length: 12 }, (_, i) => startYear + i);
        const selectedParsed = selectedDate ? parseDate(selectedDate) : null;

        return (
            <View>
                {/* Header */}
                <View style={styles.navRow}>
                    <Pressable onPress={goToPrevYearPage} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
                    </Pressable>
                    <View style={styles.navTitleButton}>
                        <Text style={[styles.navTitle, { color: colors.text }]}>
                            {startYear} – {startYear + 11}
                        </Text>
                    </View>
                    <Pressable onPress={goToNextYearPage} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </Pressable>
                </View>

                {/* Year grid: 4 rows x 3 columns */}
                <View style={styles.monthGrid}>
                    {Array.from({ length: 4 }).map((_, rowIdx) => (
                        <View key={rowIdx} style={styles.monthRow}>
                            {years.slice(rowIdx * 3, rowIdx * 3 + 3).map((year, colIdx) => {
                                const disabled = isYearDisabled(year);
                                const isCurrent = year === todayYear;
                                const isSelected =
                                    selectedParsed !== null && year === selectedParsed.year;

                                return (
                                    <Pressable
                                        key={colIdx}
                                        style={[
                                            styles.monthCell,
                                            { backgroundColor: colors.surfaceSecondary, borderColor: 'transparent' },
                                            isSelected && { backgroundColor: colors.tint, borderColor: colors.tint },
                                            isCurrent && !isSelected && { borderColor: colors.tint },
                                        ]}
                                        onPress={disabled ? undefined : () => selectYear(year)}
                                        disabled={disabled}
                                    >
                                        <Text
                                            style={[
                                                styles.monthText,
                                                { color: colors.text },
                                                disabled && { color: colors.surfaceTertiary },
                                                isCurrent && !isSelected && { color: colors.tint },
                                                isSelected && { color: '#FFFFFF', fontWeight: '700' },
                                            ]}
                                        >
                                            {year}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    // --- Breadcrumb bar ---
    const renderBreadcrumb = () => {
        if (viewMode === 'day') return null;

        return (
            <View style={styles.breadcrumbRow}>
                {viewMode === 'month' ? (
                    <Pressable
                        onPress={() => {
                            haptics.light();
                            animateTransition();
                            setViewMode('day');
                        }}
                        style={styles.breadcrumbButton}
                    >
                        <Ionicons name="chevron-back" size={16} color={colors.tint} />
                        <Text style={[styles.breadcrumbText, { color: colors.tint }]}>
                            {MONTH_FULL[viewMonth]}
                        </Text>
                    </Pressable>
                ) : (
                    <Pressable
                        onPress={() => {
                            haptics.light();
                            animateTransition();
                            setViewMode('month');
                        }}
                        style={styles.breadcrumbButton}
                    >
                        <Ionicons name="chevron-back" size={16} color={colors.tint} />
                        <Text style={[styles.breadcrumbText, { color: colors.tint }]}>
                            {MONTH_SHORT[viewMonth]} {viewYear}
                        </Text>
                    </Pressable>
                )}
            </View>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
            statusBarTranslucent
        >
            <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={handleClose}>
                <Pressable
                    style={[styles.container, { backgroundColor: colors.cardBackground }]}
                    onPress={(e) => e.stopPropagation()}
                >
                    {/* Top bar */}
                    <View style={styles.topBar}>
                        {renderBreadcrumb()}
                        <Pressable
                            onPress={handleClose}
                            style={[styles.closeButton, { backgroundColor: colors.surfaceSecondary }]}
                            hitSlop={8}
                        >
                            <Ionicons name="close" size={18} color={colors.textSecondary} />
                        </Pressable>
                    </View>

                    {/* Body */}
                    <View style={styles.body}>
                        {viewMode === 'day' && renderDayView()}
                        {viewMode === 'month' && renderMonthView()}
                        {viewMode === 'year' && renderYearView()}
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

// --- Styles ---
const CELL_SIZE = 42;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: '88%',
        borderRadius: 16,
        overflow: 'hidden',
        borderCurve: 'continuous',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 4,
        minHeight: 44,
    },
    closeButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 'auto',
    },
    breadcrumbRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    breadcrumbButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    breadcrumbText: {
        fontSize: 15,
        fontWeight: '600',
    },
    body: {
        paddingHorizontal: 12,
        paddingBottom: 16,
    },

    // --- Navigation row ---
    navRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 4,
    },
    navArrow: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 18,
    },
    navTitleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 8,
    },
    navTitle: {
        fontSize: 17,
        fontWeight: '700',
    },

    // --- Day view ---
    dayHeaderRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    dayHeaderCell: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 6,
    },
    dayHeaderText: {
        fontSize: 13,
        fontWeight: '600',
    },
    dayGrid: {
        gap: 2,
    },
    dayRow: {
        flexDirection: 'row',
    },
    dayCell: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: CELL_SIZE,
    },
    dayCellInner: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayText: {
        fontSize: 16,
        fontWeight: '500',
    },

    // --- Month / Year grid (shared) ---
    monthGrid: {
        gap: 8,
        paddingVertical: 12,
    },
    monthRow: {
        flexDirection: 'row',
        gap: 8,
    },
    monthCell: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        borderCurve: 'continuous',
        borderWidth: 1.5,
    },
    monthText: {
        fontSize: 15,
        fontWeight: '600',
    },
});
