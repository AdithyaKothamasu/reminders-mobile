import { ConvexReactClient } from 'convex/react';
import Constants from 'expo-constants';

// Get the Convex URL from environment or app config
const CONVEX_URL = Constants.expoConfig?.extra?.convexUrl || process.env.EXPO_PUBLIC_CONVEX_URL;

if (!CONVEX_URL) {
    throw new Error(
        'Missing Convex URL. Please set EXPO_PUBLIC_CONVEX_URL in your .env file or app.json'
    );
}

export const convex = new ConvexReactClient(CONVEX_URL);
