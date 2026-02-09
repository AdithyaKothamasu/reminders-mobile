# Convex Setup: Apple Review Static OTP Login

This document describes what to add on the Convex backend to support Apple review login with:

- static review identifier (email)
- static review OTP

The app-side UI already calls a dedicated provider:

- `signIn("apple-review", { identifier, otp })`

## 1. Add provider in `convex/auth.ts`

Add `ConvexCredentials` and register an `apple-review` provider alongside your existing providers:

```ts
import { convexAuth } from "@convex-dev/auth/server";
import ConvexCredentials from "@convex-dev/auth/providers/ConvexCredentials";

export const { auth, signIn, signOut, store } = convexAuth({
  providers: [
    // Keep your existing providers here, for example resend-otp.

    ConvexCredentials({
      id: "apple-review",
      authorize: async (params) => {
        const enabled = process.env.APPLE_REVIEW_ENABLED === "true";
        if (!enabled) return null;

        const identifier = String(params.identifier ?? "").trim().toLowerCase();
        const otp = String(params.otp ?? "").trim();

        const expectedIdentifier = String(
          process.env.APPLE_REVIEW_IDENTIFIER ?? "",
        )
          .trim()
          .toLowerCase();
        const expectedOtp = String(process.env.APPLE_REVIEW_OTP ?? "").trim();
        const reviewUserId = process.env.APPLE_REVIEW_USER_ID;

        if (!expectedIdentifier || !expectedOtp || !reviewUserId) return null;
        if (identifier !== expectedIdentifier) return null;
        if (otp !== expectedOtp) return null;

        return { userId: reviewUserId as any };
      },
    }),
  ],
});
```

## 2. Add Convex environment variables

Set these in your Convex deployment environment:

- `APPLE_REVIEW_ENABLED=true`
- `APPLE_REVIEW_IDENTIFIER=apple-review@yourdomain.com`
- `APPLE_REVIEW_OTP=123456`
- `APPLE_REVIEW_USER_ID=<users document id for dedicated review account>`

Important:

- Keep `APPLE_REVIEW_OTP` only in backend env, never in `EXPO_PUBLIC_*`.
- Use a dedicated review account with no sensitive user data.

## 3. What is `APPLE_REVIEW_USER_ID`?

It is your app's internal Convex `users` table document ID (`Id<"users">`) for a dedicated Apple-review user.

It is not Apple's user ID and not the email address.

## 4. How to get `APPLE_REVIEW_USER_ID`

Recommended flow:

1. Create a dedicated review email (example: `apple-review@yourdomain.com`).
2. Sign in once with your normal OTP flow using that email.
3. In Convex dashboard, open the `users` table and copy that user's `_id`.
4. Set that value as `APPLE_REVIEW_USER_ID`.

## 5. App-side public env flags (this repo)

In app env (`.env.local` for local dev, EAS env for builds), set:

- `EXPO_PUBLIC_APPLE_REVIEW_LOGIN_ENABLED=true`
- `EXPO_PUBLIC_APPLE_REVIEW_EMAIL=apple-review@yourdomain.com`

These only control whether the app uses `apple-review` provider for that email.
They are not secrets.

## 6. After Apple approval

Disable or rotate immediately:

- Set `APPLE_REVIEW_ENABLED=false`, or
- rotate `APPLE_REVIEW_OTP`, or both.

