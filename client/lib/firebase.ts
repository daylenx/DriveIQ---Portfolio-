import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, Auth } from "firebase/auth";
// @ts-ignore: getReactNativePersistence exists in RN bundle but missing from TS definitions
import { getReactNativePersistence } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

console.log("[Firebase] Starting initialization...");

// Firebase config - non-secret values hardcoded as fallback
// The API key comes from EXPO_PUBLIC_FIREBASE_API_KEY secret
const firebaseConfig: Record<string, string> = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "driveiq-3ade4.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "driveiq-3ade4",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "driveiq-3ade4.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "932909380820",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:932909380820:web:e9853263f13be1af4ef741",
};

console.log("[Firebase] Config ready, apiKey present:", !!firebaseConfig.apiKey, "projectId:", firebaseConfig.projectId);

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  if (Platform.OS === "web") {
    auth = getAuth(app);
  } else {
    try {
      auth = getAuth(app);
    } catch {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    }
  }

  db = getFirestore(app);
  console.log("[Firebase] All services initialized successfully");
} catch (error) {
  console.error("[Firebase] Initialization error:", error);
  // Initialize with empty config as fallback to prevent app crash
  app = getApps().length ? getApp() : initializeApp({ apiKey: "invalid", authDomain: "", projectId: "", storageBucket: "", messagingSenderId: "", appId: "" }, "fallback");
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
