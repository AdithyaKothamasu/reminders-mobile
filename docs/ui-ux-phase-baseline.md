# UI/UX Phase Baseline

## Scope

- App shell and authentication:
  - `app/_layout.tsx`
  - `app/auth/signin.tsx`
- Primary list flows:
  - `app/(tabs)/index.tsx`
  - `app/(tabs)/completed.tsx`
  - `app/list/[id].tsx`
  - `app/smart-list/[type].tsx`
- Settings and monetization:
  - `app/(tabs)/settings.tsx`
  - `components/Paywall.tsx`
  - `components/CustomerCenter.tsx`
- Shared interaction components:
  - `components/ui/HapticTouchable.tsx`
  - `components/ui/BottomSheet.tsx`
  - `components/ui/SwipeableRow.tsx`
  - `components/ui/Checkbox.tsx`

## QA Matrix

| Area | iOS Light | iOS Dark | Android Light | Android Dark |
|---|---|---|---|---|
| Sign in / OTP | [ ] | [ ] | [ ] | [ ] |
| Main reminders list | [ ] | [ ] | [ ] | [ ] |
| Completed list | [ ] | [ ] | [ ] | [ ] |
| List detail | [ ] | [ ] | [ ] | [ ] |
| Smart list detail | [ ] | [ ] | [ ] | [ ] |
| Settings | [ ] | [ ] | [ ] | [ ] |
| Bottom sheets (add/edit/detail) | [ ] | [ ] | [ ] | [ ] |

## Accessibility Checklist

- [ ] All interactive controls have `accessibilityRole`.
- [ ] Icon-only controls have explicit `accessibilityLabel`.
- [ ] Toggle/checkbox controls expose `accessibilityState`.
- [ ] Touch targets are at least 44x44 or include equivalent `hitSlop`.
- [ ] Error feedback is visible and screen-reader discoverable.
- [ ] Reduced-motion behavior is respected for non-essential motion.

## Interaction Checklist

- [ ] No control appears tappable without behavior.
- [ ] Destructive actions require explicit user intent.
- [ ] Swipe gestures do not unexpectedly trigger destructive operations.
- [ ] Pull-to-refresh only appears where real refresh is supported.

## Visual Checklist

- [ ] Core surfaces and text use shared theme tokens.
- [ ] Secondary/support text has sufficient contrast.
- [ ] Icon set is consistent (no structural emoji icons).
- [ ] Light and dark screens stay visually coherent.

## Validation Commands

- Install dependencies: `bun install`
- Lint: `bun run lint`

