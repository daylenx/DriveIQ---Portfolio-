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

// DEBUG MODE: Set to true to test minimal app, false for full app
const DEBUG_MINIMAL_MODE = true;

// Lazy imports to prevent initialization issues
const LazyFullApp = React.lazy(() => import("./FullApp"));

function MinimalTestApp() {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.minimalContainer}>
      <Text style={styles.title}>DriveIQ</Text>
      <Text style={styles.subtitle}>App is running!</Text>
      <Text style={styles.counter}>Timer: {count}s</Text>
      <Text style={styles.hint}>If you see this, JS bundle loaded successfully</Text>
    </View>
  );
}

export default function App() {
  if (DEBUG_MINIMAL_MODE) {
    return <MinimalTestApp />;
  }
  
  return (
    <React.Suspense fallback={<MinimalTestApp />}>
      <LazyFullApp />
    </React.Suspense>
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
