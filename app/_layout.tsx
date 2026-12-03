import { ConvexAuthProvider } from '@convex-dev/auth/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { ConvexReactClient, useConvexAuth } from 'convex/react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { SubscriptionProvider } from '../components/SubscriptionProvider';
import { LoadingDots } from '../components/ui/LoadingDots';
import { DockSettingsProvider } from '../hooks/useDockSettings';
import { useNotificationActions } from '../hooks/useNotificationActions';
import { ThemeSettingsProvider, useThemeSettings } from '../hooks/useThemeSettings';
import { ToastProvider } from '../hooks/useToast';
import { setupDoLaterNotificationCategory, setupDeviceActivityListener, startAppMonitoring } from '../lib/do-later-monitor';
import { isDoLaterMonitoringEnabled, getFamilyActivitySelection } from '../lib/do-later-settings';
import { requestNotificationPermissions } from '../lib/notifications';

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, {
  unsavedChangesWarning: false,
});

// AsyncStorage adapter for ConvexAuthProvider
const asyncStorageAdapter = {
  getItem: AsyncStorage.getItem,
  setItem: AsyncStorage.setItem,
  removeItem: AsyncStorage.removeItem,
};

function useProtectedRoute(isAuthenticated: boolean, isLoading: boolean) {
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';

    // console.log('🔐 Route Check:', { isAuthenticated, inAuthGroup, segments });

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to sign-in if not authenticated and not already on auth screen
      router.replace('/auth/welcome');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to home if authenticated but on auth screen
      router.replace('/');
    }
  }, [isAuthenticated, isLoading, segments, router]);
}

function InitialLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const notificationsInitialized = useRef(false);

  // Handle notification action responses (Complete, Snooze)
  useNotificationActions();

  // Debug logging
  // console.log('🔐 Auth State:', { isLoading, isAuthenticated });

  // Initialize notifications once authenticated
  useEffect(() => {
    if (!isAuthenticated || notificationsInitialized.current) return;

    async function initNotifications() {
      const granted = await requestNotificationPermissions();
      console.log('🔔 Notification permissions:', granted ? 'granted' : 'denied');

      // Set up Do Later notification category
      await setupDoLaterNotificationCategory();

      // If Do Later monitoring is enabled, start it
      const doLaterEnabled = await isDoLaterMonitoringEnabled();
      if (doLaterEnabled) {
        const selection = await getFamilyActivitySelection();
        if (selection) {
          await startAppMonitoring(selection);
        }
      }

      notificationsInitialized.current = true;
    }

    initNotifications();

    // Set up DeviceActivity event listener for Do Later nudges
    const cleanupListener = setupDeviceActivityListener();
    return () => {
      cleanupListener?.();
    };
  }, [isAuthenticated]);

  // Handle protected routes
  useProtectedRoute(isAuthenticated, isLoading);

  // Show loading spinner while auth state is being determined
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <LoadingDots color="#6b7280" size={10} dotSpacing={10} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'ios' ? 'fade_from_bottom' : 'fade',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="auth/welcome" options={{ headerShown: false }} />
      <Stack.Screen name="auth/signin" options={{ headerShown: false }} />
      <Stack.Screen
        name="list/[id]"
        options={{
          headerShown: true,
          animation: Platform.OS === 'ios' ? 'slide_from_right' : 'fade_from_bottom',
        }}
      />
    </Stack>
  );
}

function ThemedApp() {
  const { resolvedColorScheme } = useThemeSettings();
  const { isAuthenticated } = useConvexAuth();
  
  // Get user ID from Convex - using isAuthenticated as a proxy for now
  // You can enhance this to get actual user ID from Convex if available
  const userId = isAuthenticated ? 'user' : undefined;

  return (
    <ThemeProvider value={resolvedColorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SubscriptionProvider userId={userId}>
        <DockSettingsProvider>
          <ToastProvider>
            <InitialLayout />
            <StatusBar style={resolvedColorScheme === 'dark' ? 'light' : 'dark'} />
          </ToastProvider>
        </DockSettingsProvider>
      </SubscriptionProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexAuthProvider client={convex} storage={asyncStorageAdapter}>
        <ThemeSettingsProvider>
          <ThemedApp />
        </ThemeSettingsProvider>
      </ConvexAuthProvider>
    </GestureHandlerRootView>
  );
}
