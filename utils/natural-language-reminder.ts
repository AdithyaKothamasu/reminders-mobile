import * as chrono from 'chrono-node';
import { Id } from '../lib/api';
import { RecurrenceConfig } from '../types/recurrence';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type ParseConfidence = 'low' | 'medium' | 'high';

export interface AvailableReminderTag {
    _id: Id<'tags'>;
    name: string;
}

export interface ParsedReminderSubtask {
    title: string;
    isCompleted: boolean;
}

export interface ParsedNaturalReminder {
    title?: string;
    notes?: string;
    dueAt?: number;
    hasExplicitTime: boolean;
    priority?: PriorityLevel;
    recurrence?: RecurrenceConfig;
    tagIds?: Id<'tags'>[];
    subtasks?: ParsedReminderSubtask[];
    confidence: ParseConfidence;
    warnings: string[];
}

interface ParseNaturalReminderOptions {
    now?: Date;
    tags?: AvailableReminderTag[];
}

const WEEKDAY_TO_INDEX: Record<string, number> = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
};

const MONTH_NAMES = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const WEEKDAY_NAMES = '(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
const DEFAULT_HOUR = 9;
const NOISE_WORDS = new Set(['also', 'and', 'to', 'with', 'the', 'a', 'an', 'please']);

function normalizeWhitespace(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
}

function splitPhrases(value: string): string[] {
    return value
        .split(/,|;|&|\band\b/i)
        .map((part) => normalizeWhitespace(part))
        .filter(Boolean);
}

function consumeListPhrase(
    source: string,
    pattern: RegExp
): { source: string; items: string[] } {
    const match = source.match(pattern);
    if (!match) {
        return { source, items: [] };
    }

    return {
        source: source.replace(match[0], ' '),
        items: splitPhrases(match[1] || ''),
    };
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildLooseFragmentRegex(fragment: string): RegExp | null {
    const trimmed = fragment.trim();
    if (!trimmed) {
        return null;
    }

    const tokens = trimmed.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
        return null;
    }

    const tokenPatterns = tokens.map((token) => {
        const ordinalMatch = token.match(/^(\d+)(st|nd|rd|th)$/i);
        if (ordinalMatch) {
            return `${escapeRegExp(ordinalMatch[1])}\\s*(?:st|nd|rd|th)`;
        }

        return escapeRegExp(token);
    });

    const firstToken = tokens[0].toLowerCase();
    const weekdayTokenPattern = new RegExp(`^${WEEKDAY_NAMES}$`, 'i');
    const weekdayPrefix = weekdayTokenPattern.test(firstToken)
        ? '(?:\\b(?:coming|this|next)\\s+)?'
        : '';

    const joined = tokenPatterns.join('\\s+');
    return new RegExp(`${weekdayPrefix}${joined}`, 'i');
}

function removeFragmentIgnoreCase(source: string, fragment: string): string {
    if (!fragment.trim()) {
        return source;
    }
    const looseRegex = buildLooseFragmentRegex(fragment);
    if (looseRegex && looseRegex.test(source)) {
        return source.replace(looseRegex, ' ');
    }

    const exactRegex = new RegExp(`\\b${escapeRegExp(fragment.trim())}\\b`, 'i');
    if (exactRegex.test(source)) {
        return source.replace(exactRegex, ' ');
    }

    return source;
}

function normalizeKeywordItem(value: string): string {
    const normalized = normalizeWhitespace(
        value
            .replace(/^the\s+/i, '')
            .replace(/\b(tag|tags|subtask|subtasks)\b/gi, '')
            .replace(/^[-:]/, '')
    );

    if (NOISE_WORDS.has(normalized.toLowerCase())) {
        return '';
    }

    return normalized;
}

function cleanTitleCandidate(value: string): string {
    const connectiveWords = new Set(['and', 'or', 'for', 'to', 'on', 'at', 'in', 'of']);
    const words = normalizeWhitespace(value.replace(/[.,;]+/g, ' '))
        .split(' ')
        .filter(Boolean);

    while (words.length > 0 && connectiveWords.has(words[0].toLowerCase())) {
        words.shift();
    }

    while (words.length > 0 && connectiveWords.has(words[words.length - 1].toLowerCase())) {
        words.pop();
    }

    return words.join(' ');
}

function normalizeDateInput(value: string): string {
    return value
        .replace(/(\d{1,2})\s+(st|nd|rd|th)\b/gi, '$1$2')
        .replace(/\s+/g, ' ')
        .trim();
}

function getNextWeekday(baseDate: Date, targetDay: number, includeToday: boolean): Date {
    const result = new Date(baseDate);
    result.setHours(0, 0, 0, 0);

    const currentDay = result.getDay();
    let offset = (targetDay - currentDay + 7) % 7;

    if (offset === 0 && !includeToday) {
        offset = 7;
    }

    result.setDate(result.getDate() + offset);
    return result;
}

function parseMonthDay(rawDate: string, now: Date): Date | null {
    const cleaned = rawDate
        .replace(/\b(on)\b/i, '')
        .replace(/(\d+)\s*(st|nd|rd|th)/gi, '$1')
        .trim();

    const withCurrentYear = /\d{4}/.test(cleaned) ? cleaned : `${cleaned} ${now.getFullYear()}`;
    const parsed = new Date(Date.parse(withCurrentYear));

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    parsed.setHours(0, 0, 0, 0);

    if (!/\d{4}/.test(cleaned) && parsed.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) {
        parsed.setFullYear(parsed.getFullYear() + 1);
    }

    return parsed;
}

function parseDayMonth(rawDate: string, now: Date): Date | null {
    const cleaned = rawDate
        .replace(/\b(on)\b/i, '')
        .replace(/\bof\b/i, ' ')
        .replace(/(\d+)\s*(st|nd|rd|th)/gi, '$1')
        .replace(/\s+/g, ' ')
        .trim();

    const parts = cleaned.split(' ');
    if (parts.length < 2) {
        return null;
    }

    const day = parseInt(parts[0], 10);
    if (!day || day < 1 || day > 31) {
        return null;
    }

    const monthName = parts[1];
    const maybeYear = parts[2];
    const fullMonthYear = maybeYear ? `${monthName} ${maybeYear}` : `${monthName} ${now.getFullYear()}`;
    const parsedMonth = new Date(Date.parse(fullMonthYear));

    if (Number.isNaN(parsedMonth.getTime())) {
        return null;
    }

    const parsed = new Date(parsedMonth.getFullYear(), parsedMonth.getMonth(), day);
    if (Number.isNaN(parsed.getTime()) || parsed.getDate() !== day) {
        return null;
    }

    parsed.setHours(0, 0, 0, 0);

    if (!maybeYear && parsed.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) {
        parsed.setFullYear(parsed.getFullYear() + 1);
    }

    return parsed;
}

function parseNumericDate(rawDate: string, now: Date): Date | null {
    const cleaned = rawDate.replace(/\bon\b/i, '').trim();
    const [monthPart, dayPart, yearPart] = cleaned.split('/').map((value) => parseInt(value, 10));

    if (!monthPart || !dayPart) {
        return null;
    }

    let year = yearPart;
    if (!year) {
        year = now.getFullYear();
    } else if (year < 100) {
        year = 2000 + year;
    }

    const parsed = new Date(year, monthPart - 1, dayPart);
    if (Number.isNaN(parsed.getTime()) || parsed.getMonth() !== monthPart - 1 || parsed.getDate() !== dayPart) {
        return null;
    }

    parsed.setHours(0, 0, 0, 0);

    if (!yearPart && parsed.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) {
        parsed.setFullYear(parsed.getFullYear() + 1);
    }

    return parsed;
}

function parseTime(rawText: string): {
    hour: number;
    minute: number;
    matchedFragment: string;
    explicit: boolean;
} | null {
    const ampmWithAt = rawText.match(/\bat\s+(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i);
    if (ampmWithAt) {
        const hour12 = parseInt(ampmWithAt[1], 10) % 12;
        const minute = parseInt(ampmWithAt[2] || '0', 10);
        const hour = ampmWithAt[3].toLowerCase() === 'pm' ? hour12 + 12 : hour12;
        return { hour, minute, matchedFragment: ampmWithAt[0], explicit: true };
    }

    const ampmWithoutAt = rawText.match(/\b(\d{1,2})(?::([0-5]\d))\s*(am|pm)\b/i);
    if (ampmWithoutAt) {
        const hour12 = parseInt(ampmWithoutAt[1], 10) % 12;
        const minute = parseInt(ampmWithoutAt[2] || '0', 10);
        const hour = ampmWithoutAt[3].toLowerCase() === 'pm' ? hour12 + 12 : hour12;
        return { hour, minute, matchedFragment: ampmWithoutAt[0], explicit: true };
    }

    const ampmHourOnly = rawText.match(/\b(?:at\s+)?(\d{1,2})\s*(am|pm)\b/i);
    if (ampmHourOnly) {
        const hour12 = parseInt(ampmHourOnly[1], 10) % 12;
        const hour = ampmHourOnly[2].toLowerCase() === 'pm' ? hour12 + 12 : hour12;
        return { hour, minute: 0, matchedFragment: ampmHourOnly[0], explicit: true };
    }

    const hhmm = rawText.match(/\bat\s+([01]?\d|2[0-3]):([0-5]\d)\b/i);
    if (hhmm) {
        return {
            hour: parseInt(hhmm[1], 10),
            minute: parseInt(hhmm[2], 10),
            matchedFragment: hhmm[0],
            explicit: true,
        };
    }

    const specialTime = rawText.match(/\b(noon|midnight|morning|afternoon|evening|tonight)\b/i);
    if (specialTime) {
        const keyword = specialTime[1].toLowerCase();
        if (keyword === 'noon') {
            return { hour: 12, minute: 0, matchedFragment: specialTime[0], explicit: true };
        }
        if (keyword === 'midnight') {
            return { hour: 0, minute: 0, matchedFragment: specialTime[0], explicit: true };
        }
        if (keyword === 'morning') {
            return { hour: 9, minute: 0, matchedFragment: specialTime[0], explicit: false };
        }
        if (keyword === 'afternoon') {
            return { hour: 15, minute: 0, matchedFragment: specialTime[0], explicit: false };
        }
        if (keyword === 'evening') {
            return { hour: 18, minute: 0, matchedFragment: specialTime[0], explicit: false };
        }
        if (keyword === 'tonight') {
            return { hour: 20, minute: 0, matchedFragment: specialTime[0], explicit: false };
        }
    }

    return null;
}

function parseDueAt(rawText: string, now: Date): {
    dueAt?: number;
    hasExplicitTime: boolean;
    consumedFragments: string[];
    warnings: string[];
} {
    const consumedFragments: string[] = [];
    const warnings: string[] = [];
    const normalizedText = normalizeDateInput(rawText);

    const dayAfterTomorrowMatch = normalizedText.match(/\bday after tomorrow\b/i);
    if (dayAfterTomorrowMatch) {
        const dueDate = new Date(now);
        dueDate.setHours(0, 0, 0, 0);
        dueDate.setDate(dueDate.getDate() + 2);

        const inferredTime = parseTime(normalizedText);
        if (inferredTime) {
            dueDate.setHours(inferredTime.hour, inferredTime.minute, 0, 0);
            consumedFragments.push(inferredTime.matchedFragment);
        } else {
            dueDate.setHours(DEFAULT_HOUR, 0, 0, 0);
        }

        consumedFragments.push(dayAfterTomorrowMatch[0]);
        return {
            dueAt: dueDate.getTime(),
            hasExplicitTime: !!inferredTime,
            consumedFragments,
            warnings,
        };
    }

    const chronoResult = chrono.parse(normalizedText, now, { forwardDate: true })[0];

    if (chronoResult) {
        const parsedDate = chronoResult.start.date();
        let hasExplicitTime = chronoResult.start.isCertain('hour');

        if (!hasExplicitTime) {
            const inferredTime = parseTime(normalizedText);
            if (inferredTime) {
                parsedDate.setHours(inferredTime.hour, inferredTime.minute, 0, 0);
                if (!new RegExp(escapeRegExp(inferredTime.matchedFragment), 'i').test(chronoResult.text)) {
                    consumedFragments.push(inferredTime.matchedFragment);
                }
                hasExplicitTime = true;
            } else {
                parsedDate.setHours(DEFAULT_HOUR, 0, 0, 0);
            }
        } else {
            const parsedMinutes = chronoResult.start.isCertain('minute')
                ? parsedDate.getMinutes()
                : 0;
            parsedDate.setMinutes(parsedMinutes, 0, 0);
        }

        if (parsedDate.getTime() <= now.getTime()) {
            warnings.push('Parsed date/time is in the past. Please confirm.');
        }

        consumedFragments.push(chronoResult.text);
        return {
            dueAt: parsedDate.getTime(),
            hasExplicitTime,
            consumedFragments,
            warnings,
        };
    }

    let dateCandidate: Date | null = null;

    const text = normalizedText.toLowerCase();

    const dayAfterTomorrow = text.match(/\bday after tomorrow\b/i);
    if (dayAfterTomorrow) {
        consumedFragments.push(dayAfterTomorrow[0]);
        dateCandidate = new Date(now);
        dateCandidate.setHours(0, 0, 0, 0);
        dateCandidate.setDate(dateCandidate.getDate() + 2);
    }

    if (!dateCandidate) {
        const tomorrow = text.match(/\btomorrow\b/i);
        if (tomorrow) {
            consumedFragments.push(tomorrow[0]);
            dateCandidate = new Date(now);
            dateCandidate.setHours(0, 0, 0, 0);
            dateCandidate.setDate(dateCandidate.getDate() + 1);
        }
    }

    if (!dateCandidate) {
        const today = text.match(/\btoday\b/i);
        if (today) {
            consumedFragments.push(today[0]);
            dateCandidate = new Date(now);
            dateCandidate.setHours(0, 0, 0, 0);
        }
    }

    if (!dateCandidate) {
        const inDays = text.match(/\bin\s+(\d{1,3})\s+days?\b/i);
        if (inDays) {
            consumedFragments.push(inDays[0]);
            const daysToAdd = parseInt(inDays[1], 10);
            dateCandidate = new Date(now);
            dateCandidate.setHours(0, 0, 0, 0);
            dateCandidate.setDate(dateCandidate.getDate() + daysToAdd);
        }
    }

    if (!dateCandidate) {
        const nextWeekday = text.match(new RegExp(`\\bnext\\s+(${WEEKDAY_NAMES})\\b`, 'i'));
        if (nextWeekday) {
            consumedFragments.push(nextWeekday[0]);
            dateCandidate = getNextWeekday(now, WEEKDAY_TO_INDEX[nextWeekday[1].toLowerCase()], false);
        }
    }

    if (!dateCandidate) {
        const weekday = text.match(new RegExp(`\\b(?:on\\s+)?(${WEEKDAY_NAMES})\\b`, 'i'));
        if (weekday) {
            consumedFragments.push(weekday[0]);
            dateCandidate = getNextWeekday(now, WEEKDAY_TO_INDEX[weekday[1].toLowerCase()], true);
        }
    }

    if (!dateCandidate) {
        const dayMonth = text.match(new RegExp(`\\b(?:(?:on|for|at)\\s+)?(\\d{1,2}\\s*(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_NAMES}(?:\\s+\\d{4})?)\\b`, 'i'));
        if (dayMonth) {
            consumedFragments.push(dayMonth[0]);
            dateCandidate = parseDayMonth(dayMonth[1], now);
        }
    }

    if (!dateCandidate) {
        const monthDay = text.match(new RegExp(`\\b(?:(?:on|for|at)\\s+)?(${MONTH_NAMES}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,\\s*\\d{4})?)\\b`, 'i'));
        if (monthDay) {
            consumedFragments.push(monthDay[0]);
            dateCandidate = parseMonthDay(monthDay[1], now);
        }
    }

    if (!dateCandidate) {
        const numericDate = text.match(/\b(?:(?:on|for|at)\s+)?(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/i);
        if (numericDate) {
            consumedFragments.push(numericDate[0]);
            dateCandidate = parseNumericDate(numericDate[1], now);
        }
    }

    const timeCandidate = parseTime(text);
    if (timeCandidate) {
        consumedFragments.push(timeCandidate.matchedFragment);
    }

    if (!dateCandidate && !timeCandidate) {
        return { hasExplicitTime: false, consumedFragments, warnings };
    }

    if (!dateCandidate) {
        dateCandidate = new Date(now);
        dateCandidate.setHours(0, 0, 0, 0);
    }

    const dueDate = new Date(dateCandidate);

    if (timeCandidate) {
        dueDate.setHours(timeCandidate.hour, timeCandidate.minute, 0, 0);

        if (!consumedFragments.some((fragment) => /today|tomorrow|next|in\s+\d+\s+days|\d{1,2}\/\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(fragment)) && dueDate.getTime() <= now.getTime()) {
            dueDate.setDate(dueDate.getDate() + 1);
        }

        if (dueDate.getTime() <= now.getTime()) {
            warnings.push('Parsed time is in the past. Please confirm the reminder time.');
        }

        return {
            dueAt: dueDate.getTime(),
            hasExplicitTime: timeCandidate.explicit,
            consumedFragments,
            warnings,
        };
    }

    dueDate.setHours(DEFAULT_HOUR, 0, 0, 0);

    if (dueDate.getTime() <= now.getTime()) {
        warnings.push('Parsed date is in the past. Please confirm the reminder date.');
    }

    return {
        dueAt: dueDate.getTime(),
        hasExplicitTime: false,
        consumedFragments,
        warnings,
    };
}

function parseRecurrence(rawText: string, dueAt?: number): {
    recurrence?: RecurrenceConfig;
    consumedFragments: string[];
} {
    const text = rawText.toLowerCase();
    const consumedFragments: string[] = [];

    const repeatAlias = text.match(/\b(?:add\s+)?(?:repeat|repeats?|recurs?|recurring)\s*(?:for|as|to)?\s*(daily|weekdays|weekly|biweekly|monthly|yearly|annually|every\s+2\s+weeks|every\s+other\s+week)\b/i);
    if (repeatAlias) {
        const value = repeatAlias[1].toLowerCase();
        consumedFragments.push(repeatAlias[0]);

        if (value === 'daily') {
            return { recurrence: { pattern: 'daily', endType: 'never' }, consumedFragments };
        }
        if (value === 'weekdays') {
            return {
                recurrence: { pattern: 'weekdays', daysOfWeek: [1, 2, 3, 4, 5], endType: 'never' },
                consumedFragments,
            };
        }
        if (value === 'weekly') {
            return {
                recurrence: {
                    pattern: 'weekly',
                    daysOfWeek: [dueAt ? new Date(dueAt).getDay() : new Date().getDay()],
                    endType: 'never',
                },
                consumedFragments,
            };
        }
        if (value === 'biweekly' || value === 'every 2 weeks' || value === 'every other week') {
            return {
                recurrence: {
                    pattern: 'biweekly',
                    daysOfWeek: [dueAt ? new Date(dueAt).getDay() : new Date().getDay()],
                    endType: 'never',
                },
                consumedFragments,
            };
        }
        if (value === 'monthly') {
            return {
                recurrence: {
                    pattern: 'monthly',
                    dayOfMonth: dueAt ? new Date(dueAt).getDate() : new Date().getDate(),
                    endType: 'never',
                },
                consumedFragments,
            };
        }
        if (value === 'yearly' || value === 'annually') {
            return { recurrence: { pattern: 'yearly', endType: 'never' }, consumedFragments };
        }
    }

    const everyWeekday = text.match(/\b(?:every|each)\s+weekdays?\b/i);
    if (everyWeekday) {
        consumedFragments.push(everyWeekday[0]);
        return {
            recurrence: { pattern: 'weekdays', daysOfWeek: [1, 2, 3, 4, 5], endType: 'never' },
            consumedFragments,
        };
    }

    const daily = text.match(/\b(?:every|each)\s+day\b|\bdaily\b/i);
    if (daily) {
        consumedFragments.push(daily[0]);
        return { recurrence: { pattern: 'daily', endType: 'never' }, consumedFragments };
    }

    const everySpecificDay = text.match(new RegExp(`\\b(?:every|each)\\s+(${WEEKDAY_NAMES})\\b`, 'i'));
    if (everySpecificDay) {
        consumedFragments.push(everySpecificDay[0]);
        return {
            recurrence: {
                pattern: 'weekly',
                daysOfWeek: [WEEKDAY_TO_INDEX[everySpecificDay[1].toLowerCase()]],
                endType: 'never',
            },
            consumedFragments,
        };
    }

    const biweekly = text.match(/\b(?:every\s+2\s+weeks|every\s+other\s+week|biweekly|fortnightly)\b/i);
    if (biweekly) {
        consumedFragments.push(biweekly[0]);
        return {
            recurrence: {
                pattern: 'biweekly',
                daysOfWeek: [dueAt ? new Date(dueAt).getDay() : new Date().getDay()],
                endType: 'never',
            },
            consumedFragments,
        };
    }

    const weekly = text.match(/\b(?:every|each)\s+week\b|\bweekly\b/i);
    if (weekly) {
        consumedFragments.push(weekly[0]);
        return {
            recurrence: {
                pattern: 'weekly',
                daysOfWeek: [dueAt ? new Date(dueAt).getDay() : new Date().getDay()],
                endType: 'never',
            },
            consumedFragments,
        };
    }

    const monthly = text.match(/\b(?:every|each)\s+month\b|\bmonthly\b/i);
    if (monthly) {
        consumedFragments.push(monthly[0]);
        return {
            recurrence: {
                pattern: 'monthly',
                dayOfMonth: dueAt ? new Date(dueAt).getDate() : new Date().getDate(),
                endType: 'never',
            },
            consumedFragments,
        };
    }

    const yearly = text.match(/\b(?:every|each)\s+year\b|\byearly\b|\bannually\b/i);
    if (yearly) {
        consumedFragments.push(yearly[0]);
        return { recurrence: { pattern: 'yearly', endType: 'never' }, consumedFragments };
    }

    return { consumedFragments };
}

function parsePriority(rawText: string): {
    priority?: PriorityLevel;
    consumedFragments: string[];
} {
    const consumedFragments: string[] = [];

    const urgent = rawText.match(/\b(?:(?:set|mark|make|keep)\s+(?:the\s+)?priority\s*(?:to|as)?\s*|priority\s*(?:to|as)?\s*)?(highest(?:\s+priority)?|urgent|asap|critical|immediately|right away|top priority|max(?:imum)? priority)\b/i);
    if (urgent) {
        consumedFragments.push(urgent[0]);
        return { priority: 'urgent', consumedFragments };
    }

    const high = rawText.match(/\b(?:(?:set|mark|make|keep)\s+(?:the\s+)?priority\s*(?:to|as)?\s*|priority\s*(?:to|as)?\s*)?(high(?:\s+priority)?|important)\b/i);
    if (high) {
        consumedFragments.push(high[0]);
        return { priority: 'high', consumedFragments };
    }

    const medium = rawText.match(/\b(?:(?:set|mark|make|keep)\s+(?:the\s+)?priority\s*(?:to|as)?\s*|priority\s*(?:to|as)?\s*)?(medium(?:\s+priority)?)\b/i);
    if (medium) {
        consumedFragments.push(medium[0]);
        return { priority: 'medium', consumedFragments };
    }

    const low = rawText.match(/\b(?:(?:set|mark|make|keep)\s+(?:the\s+)?priority\s*(?:to|as)?\s*|priority\s*(?:to|as)?\s*)?(low(?:\s+priority)?)\b/i);
    if (low) {
        consumedFragments.push(low[0]);
        return { priority: 'low', consumedFragments };
    }

    return { consumedFragments };
}

function scoreConfidence(parsed: Omit<ParsedNaturalReminder, 'confidence'>): ParseConfidence {
    let score = 0;

    if (parsed.title && parsed.title.length > 2) {
        score += 0.45;
    }

    if (parsed.dueAt) {
        score += 0.2;
    }

    if (parsed.priority) {
        score += 0.1;
    }

    if (parsed.recurrence) {
        score += 0.1;
    }

    if (parsed.tagIds && parsed.tagIds.length > 0) {
        score += 0.05;
    }

    if (parsed.subtasks && parsed.subtasks.length > 0) {
        score += 0.05;
    }

    if (parsed.notes) {
        score += 0.05;
    }

    if (score >= 0.75) {
        return 'high';
    }

    if (score >= 0.45) {
        return 'medium';
    }

    return 'low';
}

export function parseNaturalLanguageReminder(
    input: string,
    options: ParseNaturalReminderOptions = {}
): ParsedNaturalReminder {
    const now = options.now ?? new Date();
    const availableTags = options.tags ?? [];

    const originalInput = normalizeWhitespace(input);
    if (!originalInput) {
        return {
            hasExplicitTime: false,
            confidence: 'low',
            warnings: [],
        };
    }

    let mutable = ` ${originalInput} `;
    const warnings: string[] = [];

    const noteMatch = mutable.match(/\bnotes?\s*[:\-]\s*(.+)$/i);
    const notes = noteMatch ? normalizeWhitespace(noteMatch[1]) : undefined;
    if (noteMatch) {
        mutable = mutable.replace(noteMatch[0], ' ');
    }

    let subtasks: ParsedReminderSubtask[] | undefined;
    const subtaskEntries: string[] = [];
    const subtaskPatterns: RegExp[] = [
        /\bsubtasks?\s*[:\-]\s*([^.;\n]+)/i,
        /\bwith\s+subtasks?\s+([^.;\n]+)/i,
        /\b(?:add|set)\s+subtasks?\s+(?:to\s+)?([^.;\n]+)/i,
        /\bsubtasks?\s+([^.;\n]+)/i,
    ];

    subtaskPatterns.forEach((pattern) => {
        const consumed = consumeListPhrase(mutable, pattern);
        mutable = consumed.source;
        if (consumed.items.length > 0) {
            subtaskEntries.push(...consumed.items);
        }
    });

    if (subtaskEntries.length > 0) {
        subtasks = subtaskEntries
            .map(normalizeKeywordItem)
            .filter(Boolean)
            .map((title) => ({ title, isCompleted: false }));
    }

    const hashtagMatches = Array.from(mutable.matchAll(/#([a-zA-Z0-9_-]+)/g));
    const hashtagNames = hashtagMatches.map((match) => match[1].toLowerCase());
    if (hashtagMatches.length > 0) {
        mutable = mutable.replace(/#([a-zA-Z0-9_-]+)/g, ' ');
    }

    const tagPhraseNames: string[] = [];
    const tagPatterns: RegExp[] = [
        /\btags?\s*[:\-]\s*([^.;\n]+)/i,
        /\b(?:add|set|with)\s+(?:a|an|the)?\s*tags?\s+(?:to\s+)?([^.;\n]+)/i,
        /\btags?\s+([^.;\n]+)/i,
    ];
    tagPatterns.forEach((pattern) => {
        const consumed = consumeListPhrase(mutable, pattern);
        mutable = consumed.source;
        if (consumed.items.length > 0) {
            tagPhraseNames.push(...consumed.items.map((item) => item.toLowerCase()));
        }
    });

    const singleTagMatches = Array.from(mutable.matchAll(/\b(?:add|set|with)\s+(?:a|an|the)?\s*tag\s+([a-zA-Z0-9_-]+)\b|\btag\s+([a-zA-Z0-9_-]+)\b/gi));
    if (singleTagMatches.length > 0) {
        singleTagMatches.forEach((match) => {
            const tagName = match[1] || match[2];
            if (tagName) {
                tagPhraseNames.push(tagName.toLowerCase());
            }
        });
        mutable = mutable.replace(/\b(?:add|set|with)\s+(?:a|an|the)?\s*tag\s+[a-zA-Z0-9_-]+\b|\btag\s+[a-zA-Z0-9_-]+\b/gi, ' ');
    }

    const allTagNames = [...hashtagNames, ...tagPhraseNames];
    const tagIds: Id<'tags'>[] = [];
    const unmatchedTags: string[] = [];

    allTagNames.forEach((rawTagName) => {
        const normalizedTagName = normalizeKeywordItem(rawTagName).toLowerCase();
        if (!normalizedTagName) {
            return;
        }

        const matchedTag = availableTags.find((tag) => tag.name.trim().toLowerCase() === normalizedTagName);

        if (matchedTag && !tagIds.includes(matchedTag._id)) {
            tagIds.push(matchedTag._id);
        } else if (!matchedTag) {
            unmatchedTags.push(normalizedTagName);
        }
    });

    if (unmatchedTags.length > 0) {
        warnings.push(`No existing tag matched: ${unmatchedTags.join(', ')}.`);
    }

    const { priority, consumedFragments: priorityFragments } = parsePriority(mutable);
    priorityFragments.forEach((fragment) => {
        mutable = removeFragmentIgnoreCase(mutable, fragment);
    });

    const dueAtResult = parseDueAt(mutable, now);
    dueAtResult.consumedFragments.forEach((fragment) => {
        mutable = removeFragmentIgnoreCase(mutable, fragment);
    });
    warnings.push(...dueAtResult.warnings);

    const { recurrence, consumedFragments: recurrenceFragments } = parseRecurrence(mutable, dueAtResult.dueAt);
    recurrenceFragments.forEach((fragment) => {
        mutable = removeFragmentIgnoreCase(mutable, fragment);
    });

    let title = cleanTitleCandidate(mutable);

    if (!title && notes) {
        title = cleanTitleCandidate(originalInput.replace(/\bnotes?\s*[:\-]\s*(.+)$/i, ' '));
    }

    if (!title) {
        warnings.push('Could not confidently extract a title. Please edit the title before saving.');
    }

    const payloadWithoutConfidence: Omit<ParsedNaturalReminder, 'confidence'> = {
        title: title || undefined,
        notes,
        dueAt: dueAtResult.dueAt,
        hasExplicitTime: dueAtResult.hasExplicitTime,
        priority,
        recurrence,
        tagIds: tagIds.length > 0 ? tagIds : undefined,
        subtasks: subtasks && subtasks.length > 0 ? subtasks : undefined,
        warnings,
    };

    const confidence = scoreConfidence(payloadWithoutConfidence);

    return {
        ...payloadWithoutConfidence,
        confidence,
    };
}
