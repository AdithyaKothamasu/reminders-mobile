# Guide: Ship This Expo App to TestFlight (External Testers)

This runbook is for this repo (`reminders-mobile`) and its current iOS bundle ID:

- `com.reminders.mobile` (from `app.json`)

## 1. Prerequisites

1. Apple Developer Program membership (paid, active).
2. App Store Connect access with permission to manage TestFlight.
3. Expo account access for the project.
4. Local tools installed:
   - Bun
   - Xcode (for local iOS tooling)
5. Project dependencies installed:

```bash
bun install
```

## 2. One-Time Expo/EAS Setup

1. Log in to Expo:

```bash
bunx eas login
bunx eas whoami
```

2. Configure EAS in this repo (creates `eas.json` if missing):

```bash
bunx eas build:configure
```

3. Confirm `app.json` has the correct bundle ID:

```json
"ios": {
  "bundleIdentifier": "com.reminders.mobile"
}
```

4. If you have never created this app in App Store Connect:
   - Create a new app record in App Store Connect using bundle ID `com.reminders.mobile`.
   - Set app name, SKU, and primary language.

## 3. Create an iOS Production Build

Run:

```bash
bunx eas build --platform ios --profile production
```

Notes:

- On first run, EAS will prompt to create/manage iOS certificates and provisioning profiles. Let EAS manage them unless you have a custom signing process.
- When the build finishes, keep the build URL/ID.

## 4. Submit the Build to App Store Connect

Submit latest iOS build:

```bash
bunx eas submit --platform ios --latest
```

Or submit a specific build ID:

```bash
bunx eas submit --platform ios --id <EAS_BUILD_ID>
```

After submission, wait for processing in App Store Connect (can take a few minutes to about an hour).

## 5. Enable External TestFlight Testing

In App Store Connect:

1. Open your app -> **TestFlight**.
2. Select the uploaded build.
3. Complete required build metadata (if prompted):
   - Export compliance
   - Beta app description
   - Feedback email
   - Contact info
4. Create an **External Testing** group (or open an existing one).
5. Add the build to that group.
6. Submit the build for **Beta App Review** (required for external testers).
7. After approval, add external testers by email or enable a public invite link.

## 6. Release Again (Next Build)

For each new beta:

1. Increment app version/build number.
2. Re-run build + submit:

```bash
bunx eas build --platform ios --profile production
bunx eas submit --platform ios --latest
```

3. Attach the new build to your external testing group in TestFlight.

## 7. Recommended `eas.json` Baseline

If `eas.json` is newly created, keep at least a production profile:

```json
{
  "build": {
    "production": {
      "ios": {
        "autoIncrement": true
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

Use it like this:

```bash
bunx eas build --platform ios --profile production
bunx eas submit --platform ios --profile production --latest
```

## 8. Quick Troubleshooting

- Build fails on credentials:
  - Run `bunx eas credentials` and repair/recreate iOS credentials.
- Build uploads but not visible in TestFlight:
  - Wait for Apple processing, then refresh TestFlight page.
- External testers cannot access:
  - Check Beta App Review status for that exact build.
  - Verify build is assigned to an External Testing group.
- Bundle ID mismatch:
  - Ensure App Store Connect app and `app.json` both use `com.reminders.mobile`.

