import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, Auth } from "firebase/auth";
// @ts-ignore: getReactNativePersistence exists in RN bundle but missing from TS definitions
import { getReactNativePersistence } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

console.log("[Firebase] Starting initialization...");

// Firebase config uses EXPO_PUBLIC_ env vars which are embedded at build time
const firebaseConfig: Record<string, string | undefined> = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "driveiq-3ade4.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "driveiq-3ade4",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "driveiq-3ade4.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "932909380820",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:932909380820:web:e9853263f13be1af4ef741",
};

console.log("[Firebase] Config ready, projectId:", firebaseConfig.projectId);

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  console.log("[Firebase] Initializing app...");
  // Initialize Firebase app
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  console.log("[Firebase] App initialized");

  // Initialize Auth with platform-specific persistence
  console.log("[Firebase] Initializing auth for platform:", Platform.OS);
  if (Platform.OS === "web") {
    auth = getAuth(app);
  } else {
    // Check if auth is already initialized to prevent duplicate initialization error
    try {
      auth = getAuth(app);
    } catch {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    }
  }
  console.log("[Firebase] Auth initialized");

  // Initialize Firestore
  console.log("[Firebase] Initializing Firestore...");
  db = getFirestore(app);
  console.log("[Firebase] Firestore initialized");
} catch (error) {
  console.error("[Firebase] Initialization error:", error);
  throw error;
}

console.log("[Firebase] All services ready");

export { app, auth, db };
