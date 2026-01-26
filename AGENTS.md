# AGENTS.md

This repository is an Expo + React Native (TypeScript) app using Expo Router.
Use this document as the default operational guide for agentic changes.

## Quick start

- Install deps: `bun install`
- Run app (dev server): `bun run start` (alias for `expo start`)
- Run platform builds:
  - Android: `bun run android`
  - iOS: `bun run ios`
  - Web: `bun run web`
- Reset starter project (destructive): `bun run reset-project`

## Lint / test / build commands

### Lint

- Lint all: `bun run lint` (Expo ESLint config)

### Test

- No test runner is configured in `package.json`.
- If you add tests, also add scripts here and update this file.
- Suggested convention (not yet present):
  - `bun test` for all tests
  - `bun test -- <pattern>` for a single test file

### Build / bundle

- Local dev build uses `expo start` with a platform target.
- Production builds are typically done with EAS (`eas build`), but EAS is
  not configured in this repo.
- If you add EAS or native build scripts, document them here.

## Project structure

- `app/` uses Expo Router file-based routing.
- `components/` hosts UI primitives and shared UI.
- `constants/` for theme and configuration constants.
- `hooks/` for cross-cutting hooks like theme and color scheme.
- `assets/` contains image assets used by Expo.

## TypeScript & compiler settings

- `tsconfig.json` extends `expo/tsconfig.base`.
- `strict` is enabled; keep types explicit and accurate.
- Path alias: `@/*` maps to repo root (`@/hooks/...`).

## ESLint and formatting

- ESLint uses `eslint-config-expo` (flat config in `eslint.config.js`).
- No Prettier config is present.
- Prefer to follow existing formatting in nearby files.
- Keep line length reasonable; break long JSX props into multiple lines.

## Code style guidelines

### Imports

- Use ES module imports.
- Prefer absolute imports with `@/` for local modules.
- Group imports as:
  1. React / React Native / Expo
  2. Third-party libraries
  3. Local modules (`@/` paths)
- Keep import order stable and alphabetized within a group when feasible.

### Components

- Use function components; default export screens/layouts.
- Keep components focused and small; extract shared UI to `components/`.
- When prop types are complex, use explicit TypeScript types or interfaces.
- Prefer `StyleSheet.create` for reusable styles.

### Naming conventions

- Files: `kebab-case` in router paths, `camelCase` in hooks, and
  `kebab-case` or `camelCase` for component files (follow nearby patterns).
- Components: `PascalCase`.
- Hooks: `useSomething`.
- Constants: `UPPER_SNAKE_CASE` or `camelCase` depending on usage.
- Avoid abbreviations unless they are domain-standard.

### Types

- Use `type` for props and unions; use `interface` only when extension is
  required by React or tooling conventions.
- Prefer explicit return types for exported helpers where it improves clarity.
- Avoid `any`; use `unknown` and narrow when needed.

### Styling

- Use `StyleSheet.create` from React Native for static styles.
- Use theme-aware colors via existing hooks (e.g., `useThemeColor`).
- Keep light/dark variants in the theme utilities when possible.
- Avoid inline styles unless they are dynamic or very small.

### Routing

- Follow Expo Router conventions for file names and layout nesting.
- Keep tab triggers in `app/(tabs)/_layout.tsx` aligned with screen names.

### Error handling

- Prefer early returns and guard clauses.
- For async operations, use `try/catch` and surface errors to UI or logs.
- Avoid swallowing errors; use `console.warn` or `console.error` where
  appropriate in development.

### State and effects

- Keep state local where possible; lift only when necessary.
- Ensure `useEffect` dependencies are accurate and complete.
- Avoid derived state that can be computed inline.

### Accessibility

- Add accessibility labels on interactive elements when not obvious.
- Keep text sizes and hit areas reasonable for mobile.

## Platform notes

- React Native + Expo uses `expo-router` as entrypoint.
- The app enables `newArchEnabled` in `app.json`.
- Typed routes are enabled in `app.json` experiments.

## Files to check before changes

- `package.json` for scripts and dependencies.
- `tsconfig.json` for path aliases and strictness.
- `eslint.config.js` for lint rules and ignored paths.
- `app.json` for Expo settings and plugins.

## When adding new tooling

- Add a script to `package.json` and document it here.
- Keep lint/test/build commands documented with examples.
- If you add config files (Prettier, Jest, EAS), include key settings.

## Agent workflow expectations

- Prefer minimal, focused changes.
- Avoid refactors unless explicitly requested.
- Do not modify unrelated files.
- Keep new files ASCII unless non-ASCII is required.
- If you change build/test commands, update this file.

## Cursor / Copilot rules

- No `.cursor/rules/`, `.cursorrules`, or `.github/copilot-instructions.md`
  were found in this repository at time of writing.

## Single-test guidance (currently not configured)

- There is no test framework in this repo.
- If you add one, document:
  - How to run all tests.
  - How to run a single test file.
  - How to run a single test name.

## Glossary

- Expo Router: file-based routing under `app/`.
- Themed components: shared components in `components/` that pull colors
  from theme hooks.

## Appendix: common commands

- `bun run start` -> launch dev server
- `bun run android` -> Android simulator/device
- `bun run ios` -> iOS simulator/device
- `bun run web` -> Web dev server
- `bun run lint` -> ESLint
- `bun run reset-project` -> reset starter template
