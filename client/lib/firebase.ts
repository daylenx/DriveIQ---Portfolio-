import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, Auth } from "firebase/auth";
// @ts-ignore: getReactNativePersistence exists in RN bundle but missing from TS definitions
import { getReactNativePersistence } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

console.log("[Firebase] Starting initialization...");

// Firebase config - HARDCODE all values to ensure they're bundled correctly
// Environment variables may not be available in static builds
const firebaseConfig: Record<string, string> = {
  apiKey: "AIzaSyCVCnbBQPGTfvj1lQNLpSGJB8V54SHW-aA",
  authDomain: "driveiq-3ade4.firebaseapp.com",
  projectId: "driveiq-3ade4",
  storageBucket: "driveiq-3ade4.firebasestorage.app",
  messagingSenderId: "932909380820",
  appId: "1:932909380820:web:e9853263f13be1af4ef741",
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
