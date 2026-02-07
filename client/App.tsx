import React, { useState, useEffect } from "react";
import { StyleSheet, LogBox, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";

// Hide splash screen FIRST before anything else
SplashScreen.hideAsync().catch(() => {});

LogBox.ignoreLogs([
  "[RevenueCat]",
  "Error while tracking event sdk_initialized",
  "Cannot read property 'search' of undefined",
]);

// DEBUG TEST LEVEL:
// 0 = Full app (all providers)
// 1 = Just base providers (no Firebase/RevenueCat)
// 2 = Add ThemeProvider only
// 3 = Add AuthProvider (Firebase Auth)
// 4 = Add RevenueCat
// 5 = Full app
const DEBUG_TEST_LEVEL = 5;

import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import { FamilyProvider } from "@/context/FamilyContext";
import { FleetProvider } from "@/context/FleetContext";
import { RevenueCatWrapper } from "@/components/RevenueCatWrapper";
import { StatusBarWrapper } from "@/components/StatusBarWrapper";
import { InvitePromptModal } from "@/components/InvitePromptModal";
import { FleetInvitePromptModal } from "@/components/FleetInvitePromptModal";
import RootStackNavigator from "@/navigation/RootStackNavigator";

function StatusScreen({ level, message }: { level: number; message: string }) {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => setCount(c => c + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.minimalContainer}>
      <Text style={styles.title}>DriveIQ</Text>
      <Text style={styles.subtitle}>Test Level: {level}</Text>
      <Text style={styles.counter}>Timer: {count}s</Text>
      <Text style={styles.hint}>{message}</Text>
    </View>
  );
}

export default function App() {
  // Level 1: Just base providers
  if (DEBUG_TEST_LEVEL === 1) {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <GestureHandlerRootView style={styles.root}>
              <KeyboardProvider>
                <StatusScreen level={1} message="Base providers only - no Firebase/RevenueCat" />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

  // Level 2: Add ThemeProvider
  if (DEBUG_TEST_LEVEL === 2) {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <GestureHandlerRootView style={styles.root}>
              <KeyboardProvider>
                <ThemeProvider>
                  <StatusScreen level={2} message="ThemeProvider added" />
                  <StatusBarWrapper />
                </ThemeProvider>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

  // Level 3: Add AuthProvider (Firebase)
  if (DEBUG_TEST_LEVEL === 3) {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <GestureHandlerRootView style={styles.root}>
              <KeyboardProvider>
                <ThemeProvider>
                  <AuthProvider>
                    <StatusScreen level={3} message="AuthProvider (Firebase) added" />
                  </AuthProvider>
                  <StatusBarWrapper />
                </ThemeProvider>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

  // Level 4: Add RevenueCat
  if (DEBUG_TEST_LEVEL === 4) {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <GestureHandlerRootView style={styles.root}>
              <KeyboardProvider>
                <ThemeProvider>
                  <AuthProvider>
                    <RevenueCatWrapper>
                      <StatusScreen level={4} message="RevenueCat added" />
                    </RevenueCatWrapper>
                  </AuthProvider>
                  <StatusBarWrapper />
                </ThemeProvider>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

  // Level 5 or 0: Full app
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.root}>
            <KeyboardProvider>
              <ThemeProvider>
                <AuthProvider>
                  <RevenueCatWrapper>
                    <FamilyProvider>
                      <FleetProvider>
                        <DataProvider>
                          <NavigationContainer>
                            <RootStackNavigator />
                            <InvitePromptModal />
                            <FleetInvitePromptModal />
                          </NavigationContainer>
                        </DataProvider>
                      </FleetProvider>
                    </FamilyProvider>
                  </RevenueCatWrapper>
                </AuthProvider>
                <StatusBarWrapper />
              </ThemeProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  minimalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2563EB',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: 'white',
    marginBottom: 16,
  },
  counter: {
    fontSize: 24,
    color: 'white',
    marginBottom: 24,
  },
  hint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
