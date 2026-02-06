---
name: Dock-Based Navigation Redesign
overview: Replace the current tab bar with a dock-style bottom navigation that has two sections (categories and tags) to filter reminders on a single main screen, matching the provided HTML design's visual style.
todos:
  - id: create-dock-bar
    content: Create `components/DockBar.tsx` -- the floating dock with two sections (categories left, tags right), divider, blur background, active/inactive states matching the HTML design
    status: pending
  - id: create-add-button
    content: Create `components/AddButton.tsx` -- red FAB button positioned above the dock
    status: pending
  - id: rewrite-index
    content: Rewrite `app/(tabs)/index.tsx` -- single screen with dynamic title, dock-driven filtering (category or tags), DockBar overlay, AddButton, bottom gradient, settings gear icon in header
    status: pending
  - id: simplify-layout
    content: Simplify `app/(tabs)/_layout.tsx` -- hide native tab bar, hide completed tab, connect AddReminderSheet to the new FAB, provide onAddPress to index screen
    status: pending
  - id: polish-and-test
    content: "Visual polish: ensure blur works on iOS/Android, verify dark mode support, check scroll padding for dock overlap, lint all modified files"
    status: pending
isProject: false
---

# Dock-Based Navigation Redesign

## Current State

The app currently uses a 3-tab layout (`index`, `completed`, `settings`) with a floating dark pill `CustomTabBar`. Reminders are filtered on separate screens (`SmartListsGrid` cards navigate to `smart-list/[type].tsx`). Tags are filtered via a horizontal scroll bar on the index screen.

## Target State

A single main screen with a dock overlay at the bottom. The dock has two sections:

- **Left (Categories)**: All, Today, Scheduled, Recurring, Completed -- single-select, switches the title and filters reminders
- **Right (Tags)**: User's tags -- multi-select, filters from ALL reminders and deselects the category

## Architecture

```mermaid
flowchart TD
    Layout["(tabs)/_layout.tsx"] --> IndexScreen["(tabs)/index.tsx"]
    Layout --> SettingsScreen["(tabs)/settings.tsx"]
    IndexScreen --> DockBar["DockBar.tsx"]
    IndexScreen --> ReminderList["FlatList + ReminderItem"]
    IndexScreen --> FAB["Add Button (FAB)"]
    DockBar -->|"onCategoryChange"| FilterState["useState: category + tags"]
    DockBar -->|"onTagToggle"| FilterState
    FilterState -->|"drives"| ReminderList
```

All filtering state lives in `index.tsx`. The DockBar is a controlled component that receives the current state and fires callbacks. No cross-component context is needed.

### Interaction Flow

- **Category tap**: Sets the active category, clears all selected tags, updates the title and filtered list
- **Tag tap**: Toggles the tag in the selected set, clears the active category (sets it to `"all" category`), filters from all active reminders by tags
- **Default**: Category = `"all"`, no tags selected

## Files to Create

### 1. `components/DockBar.tsx` (NEW)

The core new component. Matches the HTML design's floating pill dock:

- **Container**: Absolute-positioned at bottom, centered, `borderRadius: 24`, white/translucent bg with blur (`expo-blur`), shadow, `ring-1` border effect
- **Left section** (categories):
  - 5 buttons: All, Today, Scheduled, Recurring, Completed
  - Icons from Ionicons: `layers-outline` / `sunny-outline` / `calendar-outline` / `repeat-outline` / `checkmark-circle-outline`
  - Active state: dark bg (`#18181b`), white icon, subtle shadow (matching `.dock-item-active`)
  - Inactive state: gray icon (`#71717a`) (matching `.dock-item-inactive`)
  - Each button is 48x48, rounded-2xl (borderRadius 16)
- **Divider**: 1px vertical line, 32px tall, gray color
- **Right section** (tags):
  - Horizontally scrollable (max ~140px visible)
  - Each tag is 48x48, rounded-2xl, bordered
  - Active: dark border + small dot indicator (matching `.tag-active`)
  - Inactive: light border, gray icon (matching `.tag-inactive`)
  - Generic icon for all tags: `pricetag-outline` (Ionicons)
  - "+" button at the end with dashed border for adding new tags
- **Props**: `activeCategory`, `selectedTags`, `tags[]`, `onCategoryChange`, `onTagToggle`, `onAddTag`

### 2. `components/AddButton.tsx` (NEW)

The FAB button, extracted from the dock for positioning flexibility:

- Red circular button (`#B91C1C` / `bg-red-700`), 56x56, positioned above the dock
- White plus icon
- Shadow with red tint (matching `shadow-[0_8px_30px_rgb(185,28,28,0.3)]`)

## Files to Modify

### 3. `app/(tabs)/index.tsx` (MAJOR REWRITE)

Transform from a multi-section screen (SmartListsGrid + tag bar + list) to a single filtered list:

- **Remove**: `SmartListsGrid`, horizontal tag filter `ScrollView`, section headers
- **Add state**: `activeCategory: DockCategory | null` (default `'all'`), `selectedTagIds: string[]` (default `[]`)
- **Dynamic title**: Map category to title string (All -> "All Reminders", Today -> "Today's Plan", Scheduled -> "Scheduled", Recurring -> "Recurring", Completed -> "Completed")
- **Filtering logic**:
  - If `activeCategory` is set: use existing `useSmartList`-style filtering inline (today/scheduled/recurring/flagged/completed/all)
  - If `selectedTagIds.length > 0`: filter from all active reminders where `reminder.tags` overlaps with selected tags
  - Category `"completed"` shows `isCompleted === true`, all others show `isCompleted === false`
- **Header**: Settings gear icon (top-right) that navigates to settings screen, matching the HTML design's `settings-2` icon
- **Render DockBar** as absolute overlay at bottom
- **Render AddButton** (FAB) above the dock
- **Bottom gradient fade**: Matching the HTML's `bg-gradient-to-t from-[#f2f2f2]`
- **Reuse**: `ReminderItem`, `ReminderDetailSheet`, `EditReminderSheet` -- all stay the same

Key callback logic:

```typescript
const handleCategoryChange = (category: DockCategory) => {
  setActiveCategory(category);
  setSelectedTagIds([]); // clear tags
};

const handleTagToggle = (tagId: string) => {
  setActiveCategory(null); // clear category
  setSelectedTagIds((prev) =>
    prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
  );
};
```

### 4. `app/(tabs)/_layout.tsx` (SIMPLIFY)

- Remove `CustomTabBar` usage; set `tabBarStyle: { display: 'none' }` to hide the native tab bar entirely
- Keep `AddReminderSheet` and its handler, but trigger it from the new FAB in `index.tsx` instead
- Move the `onAddPress` / `isAddingReminder` state to a context or keep it here and pass via screen options
- Hide `completed` tab (`href: null`) since it's now a dock category
- Keep `settings` tab but hide from tab bar (`href: null`) -- accessed via header icon

### 5. `app/(tabs)/completed.tsx` (HIDE)

- Keep the file for potential deep-link access but hide it from the tab bar by setting `href: null` in layout options
- No code changes needed

## Visual Design Tokens (from HTML)

| Element | Value |

| ----------------- | ----------------------------------------- |

| Background | `#f2f2f2` (light) |

| Dock bg | `white/80` with `backdrop-blur-xl` |

| Dock border | `white/40` border + `ring-1 ring-black/5` |

| Dock shadow | `0 20px 40px -12px rgba(0,0,0,0.1)` |

| Dock height | 72px, borderRadius 24 |

| Button size | 48x48, borderRadius 16 |

| Active category | bg `#18181b`, color white |

| Inactive category | color `#71717a` |

| Active tag | border `#18181b`, bg `#e4e4e7` |

| Inactive tag | border `#e4e4e7`, color `#a1a1aa` |

| FAB | bg `#B91C1C`, size 56, shadow red-tinted |

| Title | 34px, font-weight 800 (extrabold) |

| Gradient | 128px gradient from bg to transparent |

## Existing Components Reused

- **`ReminderItem`** ([components/ReminderItem.tsx](components/ReminderItem.tsx)): Render each reminder in the list, unchanged
- **`ReminderDetailSheet`** ([components/ReminderDetailSheet.tsx](components/ReminderDetailSheet.tsx)): View details, unchanged
- **`EditReminderSheet`** ([components/EditReminderSheet.tsx](components/EditReminderSheet.tsx)): Edit reminder, unchanged
- **`AddReminderSheet`** ([components/AddReminderSheet.tsx](components/AddReminderSheet.tsx)): Add new reminder, unchanged
- **`useReminders`** ([hooks/useReminders.ts](hooks/useReminders.ts)): Fetches all reminders + CRUD
- **`useTags`** ([hooks/useTags.ts](hooks/useTags.ts)): Fetches tags for the dock's right section
- **`useSmartListCounts`**: Can be used for badge counts on dock categories (optional enhancement)

## Routing After Redesign

- `/` (index) -- Main screen with dock, shows all reminders filtered by dock state
- `/settings` -- Accessed via gear icon in header
- `/smart-list/[type]` -- Still works for deep links
- `/list/[id]` -- Still works for list detail

## Key Constraints

- No new dependencies needed (uses existing `expo-blur`, `@expo/vector-icons`, `react-native-safe-area-context`)
- Keep dark/light theme support using existing `Colors` constants and `useColorScheme`
- The dock design primarily targets light mode (matching the HTML reference) but should degrade gracefully in dark mode
