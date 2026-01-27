import React from "react";
import { StyleSheet, LogBox, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";

// Log immediately to see if JS is even executing
console.log("=== DRIVEIQ APP STARTING ===");

LogBox.ignoreLogs([
  "[RevenueCat]",
  "Error while tracking event sdk_initialized",
  "Cannot read property 'search' of undefined",
]);

// CRITICAL: Hide splash screen immediately - don't wait for anything
console.log("=== HIDING SPLASH SCREEN ===");
SplashScreen.hideAsync().catch((e) => {
  console.log("Splash hide error:", e);
});

import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";

import RootStackNavigator from "@/navigation/RootStackNavigator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { FamilyProvider } from "@/context/FamilyContext";
import { FleetProvider } from "@/context/FleetContext";
import { RevenueCatWrapper } from "@/components/RevenueCatWrapper";
import { StatusBarWrapper } from "@/components/StatusBarWrapper";
import { InvitePromptModal } from "@/components/InvitePromptModal";
import { FleetInvitePromptModal } from "@/components/FleetInvitePromptModal";

export default function App() {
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
});
