Reminders App - Backend Context & API Guide (Frontend Handover)
This document provides all the necessary context for building the frontend of the Reminders App.

🚀 Tech Stack Versions
Backend/DB: Convex 1.31.5
Auth: @convex-dev/auth (Convex Auth) with @auth/core@0.37.0
Frontend Recommendation: Bun, React Native (Expo) for Mobile, Electron + Vite for Desktop.
🔐 Authentication (Magic Link)
The backend is configured for Resend Magic Links.

Usage
React Setup: Wrap your app in ConvexAuthProvider from @convex-dev/auth/react.
Sign In:
import { useAuthActions } from "@convex-dev/auth/react";
const { signIn } = useAuthActions();
// To trigger Magic Link
await signIn("resend", { email: "user@example.com" });
Check Auth: Use useConvexAuth() hook.
🔄 Offline-First Sync Strategy
The backend is built to support Last-Write-Wins (LWW) and Idempotent Creates.

Required Fields for Mutations
When creating or updating a reminder, the frontend MUST provide:

clientId: A unique UUID generated on the client (prevents duplicates if sync retries).
updatedAt: A Unix timestamp (milliseconds). The backend ignores updates where updatedAt <= existingValue.
timezone: The user's IANA timezone (e.g., Asia/Kolkata).
Deletion
We use Soft Deletes. Never use a hard delete if you want synchronization across devices.

Use reminders.deleteReminder which sets isDeleted: true.
🛠️ API Reference (api.reminders)
Mutations
create: { title, notes?, listId?, dueAt?, priority, clientId, updatedAt, ... }
update
: { id, ...updates } (includes LWW check)
deleteReminder: { id } (soft delete)
Queries
getByUser: Returns all active (non-deleted) reminders for the user.
getByList: Returns reminders filtered by listId.
getById: Returns a single reminder.
📂 Lists & Categories (api.lists)
create: { name, color, isDefault }
update
: { id, name, color, updatedAt }
deleteList: Soft deletes the list and moves all its reminders to the "Inbox" (sets listId to undefined).
🔔 Notifications
Trigger: Notifications are automatically scheduled by the backend when a reminder has a dueAt in the future.
Snooze Support: Frontend should update dueAt and updatedAt to reschedule.
Backend Job: A cron job runs every minute to process due reminders.
Customization: Update 
convex/notifications.ts
 to integrate with Expo Push Tokens or FCM.
📂 Project Structure
convex/schema.ts
: Database definitions & indices.
convex/reminders.ts
: Central logic for sync and CRUD.
convex/auth.ts
: Auth provider configuration.
convex/crons.ts
: Periodic notification checks.