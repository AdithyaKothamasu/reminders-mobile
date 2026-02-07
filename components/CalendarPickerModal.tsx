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
import { haptics } from '../utils/haptics';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COLORS = {
    bg: '#1C1C1E',
    card: '#2C2C2E',
    elevated: '#3A3A3C',
    text: '#F5F0E8',
    textSecondary: '#8E8E93',
    textDisabled: '#3A3A3C',
    accent: '#4A90D9',
    overlay: 'rgba(0, 0, 0, 0.6)',
};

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
        const cells: Array<{ day: number; inMonth: boolean; disabled: boolean }> = [];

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
                        <Ionicons name="chevron-back" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                    <Pressable onPress={openMonthView} style={styles.navTitleButton} hitSlop={4}>
                        <Text style={styles.navTitle}>
                            {MONTH_FULL[viewMonth]} {viewYear}
                        </Text>
                        <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} style={{ marginLeft: 4 }} />
                    </Pressable>
                    <Pressable onPress={goToNextMonth} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                </View>

                {/* Day-of-week headers */}
                <View style={styles.dayHeaderRow}>
                    {DAY_HEADERS.map((d, i) => (
                        <View key={i} style={styles.dayHeaderCell}>
                            <Text style={styles.dayHeaderText}>{d}</Text>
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
                                                isSelected && styles.dayCellSelected,
                                                isToday && !isSelected && styles.dayCellToday,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.dayText,
                                                    !cell.inMonth && styles.dayTextOutside,
                                                    cell.disabled && cell.inMonth && styles.dayTextDisabled,
                                                    isToday && !isSelected && styles.dayTextTodayHighlight,
                                                    isSelected && styles.dayTextSelected,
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
                        <Ionicons name="chevron-back" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                    <Pressable onPress={openYearView} style={styles.navTitleButton} hitSlop={4}>
                        <Text style={styles.navTitle}>{viewYear}</Text>
                        <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} style={{ marginLeft: 4 }} />
                    </Pressable>
                    <Pressable onPress={goToNextYear} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                </View>

                {/* Month grid: 4 rows × 3 columns */}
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
                                            isSelected && styles.monthCellSelected,
                                            isCurrent && !isSelected && styles.monthCellCurrent,
                                        ]}
                                        onPress={disabled ? undefined : () => selectMonth(monthIdx)}
                                        disabled={disabled}
                                    >
                                        <Text
                                            style={[
                                                styles.monthText,
                                                disabled && styles.monthTextDisabled,
                                                isCurrent && !isSelected && styles.monthTextCurrent,
                                                isSelected && styles.monthTextSelected,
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
                        <Ionicons name="chevron-back" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                    <View style={styles.navTitleButton}>
                        <Text style={styles.navTitle}>
                            {startYear} – {startYear + 11}
                        </Text>
                    </View>
                    <Pressable onPress={goToNextYearPage} style={styles.navArrow} hitSlop={12}>
                        <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                    </Pressable>
                </View>

                {/* Year grid: 4 rows × 3 columns */}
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
                                            isSelected && styles.monthCellSelected,
                                            isCurrent && !isSelected && styles.monthCellCurrent,
                                        ]}
                                        onPress={disabled ? undefined : () => selectYear(year)}
                                        disabled={disabled}
                                    >
                                        <Text
                                            style={[
                                                styles.monthText,
                                                disabled && styles.monthTextDisabled,
                                                isCurrent && !isSelected && styles.monthTextCurrent,
                                                isSelected && styles.monthTextSelected,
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
                        <Ionicons name="chevron-back" size={16} color={COLORS.accent} />
                        <Text style={styles.breadcrumbText}>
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
                        <Ionicons name="chevron-back" size={16} color={COLORS.accent} />
                        <Text style={styles.breadcrumbText}>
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
            <Pressable style={styles.overlay} onPress={handleClose}>
                <Pressable
                    style={styles.container}
                    onPress={(e) => e.stopPropagation()}
                >
                    {/* Top bar */}
                    <View style={styles.topBar}>
                        {renderBreadcrumb()}
                        <Pressable
                            onPress={handleClose}
                            style={styles.closeButton}
                            hitSlop={8}
                        >
                            <Ionicons name="close" size={18} color={COLORS.textSecondary} />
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
        backgroundColor: COLORS.overlay,
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: '88%',
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: COLORS.bg,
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
        backgroundColor: COLORS.card,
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
        color: COLORS.accent,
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
        color: COLORS.text,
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
        color: COLORS.textSecondary,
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
    dayCellSelected: {
        backgroundColor: COLORS.accent,
    },
    dayCellToday: {
        borderWidth: 1.5,
        borderColor: COLORS.accent,
    },
    dayText: {
        fontSize: 16,
        fontWeight: '500',
        color: COLORS.text,
    },
    dayTextOutside: {
        color: COLORS.textDisabled,
    },
    dayTextDisabled: {
        color: COLORS.textDisabled,
    },
    dayTextTodayHighlight: {
        color: COLORS.accent,
        fontWeight: '700',
    },
    dayTextSelected: {
        color: '#FFFFFF',
        fontWeight: '700',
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
        backgroundColor: COLORS.card,
        borderCurve: 'continuous',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    monthCellSelected: {
        backgroundColor: COLORS.accent,
        borderColor: COLORS.accent,
    },
    monthCellCurrent: {
        borderColor: COLORS.accent,
    },
    monthText: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.text,
    },
    monthTextDisabled: {
        color: COLORS.textDisabled,
    },
    monthTextCurrent: {
        color: COLORS.accent,
    },
    monthTextSelected: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
});
