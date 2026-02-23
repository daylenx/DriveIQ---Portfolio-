/**
 * AuthContext.tsx - Firebase Authentication Layer
 * 
 * This context manages user authentication state using Firebase Auth.
 * It provides sign-in, sign-up, sign-out, and account deletion functionality.
 * 
 * User profile data is stored in Firestore 'users' collection,
 * separate from Firebase Auth's internal user record.
 * 
 * FIRESTORE COLLECTION: users
 * - Document ID: Firebase Auth UID
 * - Contains: displayName, email, preferences (showTips, themeMode)
 * 
 * Supports Apple Sign-In, email verification, and password reset.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  deleteUser as firebaseDeleteUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  OAuthProvider,
  GoogleAuthProvider,
  signInWithCredential,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  reload,
} from 'firebase/auth';
import { doc, setDoc, getDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { User, PlanId, AccountType } from '@/types';
import { PLANS, isFleetPlan, needsDowngradeCleanup } from '@/constants/plans';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  needsOnboarding: boolean;
  emailVerified: boolean;
  pendingVerification: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInWithGoogle: (idToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  checkEmailVerified: () => Promise<boolean>;
  updateUserSettings: (settings: Partial<Pick<User, 'showTips' | 'themeMode' | 'displayName' | 'disableOdometerReminders' | 'odometerReminderDays'>>) => Promise<void>;
  setAccountType: (accountType: AccountType, defaultPlan?: PlanId) => Promise<void>;
  updatePlan: (planId: PlanId) => Promise<void>;
  resetToFree: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * AuthProvider wraps the app and manages authentication state.
 * 
 * On mount, subscribes to Firebase Auth state changes.
 * When a user signs in, fetches their profile from Firestore.
 * If profile doesn't exist (first-time user), creates one with defaults.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);
  const skipSnapshotUntilRef = React.useRef<number>(0);

  const needsOnboarding = user !== null && !user.accountType;

  useEffect(() => {
    console.log('[AuthContext] Setting up auth state listener...');
    let unsubscribeUserDoc: (() => void) | null = null;
    let authTimeout: NodeJS.Timeout | null = null;
    let hasResolved = false;
    
    // Set a timeout to prevent infinite waiting for auth state
    authTimeout = setTimeout(() => {
      if (!hasResolved) {
        console.log('[AuthContext] Auth state timeout - proceeding without user');
        hasResolved = true;
        setUser(null);
        setIsLoading(false);
      }
    }, 10000); // 10 second timeout
    
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('[AuthContext] Auth state changed:', firebaseUser ? 'user found' : 'no user');
      
      if (authTimeout) {
        clearTimeout(authTimeout);
        authTimeout = null;
      }
      hasResolved = true;
      
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }
      
      if (firebaseUser) {
        const isAppleOrOAuth = firebaseUser.providerData.some(
          (p) => p.providerId === 'apple.com' || p.providerId === 'google.com'
        );
        setEmailVerified(isAppleOrOAuth || firebaseUser.emailVerified);
        
        try {
          console.log('[AuthContext] Loading user profile from Firestore...');
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          let initialUser: User;
          if (!userDoc.exists()) {
            console.log('[AuthContext] No profile found, creating...');
            initialUser = {
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              showTips: true,
              themeMode: 'light',
              createdAt: Date.now(),
            };
            try {
              await setDoc(userDocRef, initialUser);
            } catch (writeError) {
              console.error('[AuthContext] Failed to create user profile, signing out:', writeError);
              await firebaseSignOut(auth);
              setUser(null);
              setIsLoading(false);
              return;
            }
          } else {
            initialUser = userDoc.data() as User;
          }
          
          console.log('[AuthContext] User profile loaded');
          setUser(initialUser);
          
          unsubscribeUserDoc = onSnapshot(userDocRef, (snapshot) => {
            if (Date.now() < skipSnapshotUntilRef.current) {
              console.log('[AuthContext] Skipping snapshot - optimistic update active');
              return;
            }
            if (snapshot.exists()) {
              setUser(snapshot.data() as User);
            } else {
              setUser(null);
            }
          }, (error) => {
            console.error('[AuthContext] Error listening to user profile:', error);
            setUser(null);
          });
          
        } catch (error) {
          console.error('[AuthContext] Error loading user data:', error);
          setUser(null);
        }
      } else {
        console.log('[AuthContext] No user, setting null');
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => {
      if (authTimeout) {
        clearTimeout(authTimeout);
      }
      unsubscribeAuth();
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
      }
    };
  }, []);

  /**
   * Signs in an existing user with email and password.
   * Firebase Auth handles the actual authentication.
   * Profile loading happens in the onAuthStateChanged listener.
   */
  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  /**
   * Creates a new user account with email and password.
   * Also creates the Firestore user profile document.
   */
  async function signUp(email: string, password: string, displayName: string) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });
    
    await sendEmailVerification(credential.user);
    setPendingVerification(true);
    setEmailVerified(false);
    
    const newUser: User = {
      id: credential.user.uid,
      email: credential.user.email || email,
      displayName,
      showTips: true,
      themeMode: 'light',
      createdAt: Date.now(),
    };
    await setDoc(doc(db, 'users', credential.user.uid), newUser);
    setUser(newUser);
  }

  /**
   * Signs in with Apple using expo-apple-authentication.
   * Creates a Firestore profile if this is a new user.
   */
  async function signInWithApple() {
    const AppleAuthentication = await import('expo-apple-authentication');
    
    const appleCredential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    const { identityToken, fullName } = appleCredential;
    if (!identityToken) {
      throw new Error('No identity token received from Apple');
    }

    const provider = new OAuthProvider('apple.com');
    const oauthCredential = provider.credential({
      idToken: identityToken,
    });

    try {
      const userCredential = await signInWithCredential(auth, oauthCredential);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        const displayName = fullName?.givenName 
          ? `${fullName.givenName}${fullName.familyName ? ' ' + fullName.familyName : ''}`
          : firebaseUser.email?.split('@')[0] || 'User';

        const newUser: User = {
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName,
          showTips: true,
          themeMode: 'light',
          createdAt: Date.now(),
        };
        await setDoc(userDocRef, newUser);
        setUser(newUser);
      }
    } catch (error: any) {
      if (error?.code === 'auth/account-exists-with-different-credential') {
        const email = error?.customData?.email;
        if (email) {
          const methods = await fetchSignInMethodsForEmail(auth, email);
          const methodLabel = methods.includes('password')
            ? 'email and password'
            : methods.includes('google.com')
            ? 'Google Sign-In'
            : methods[0] || 'another method';
          throw { code: error.code, message: `An account with this email already exists. Please sign in with ${methodLabel} first.` };
        }
        throw { code: error.code, message: 'An account with this email already exists using a different sign-in method.' };
      }
      throw error;
    }
  }

  async function signInWithGoogle(idToken: string) {
    const credential = GoogleAuthProvider.credential(idToken);

    try {
      const userCredential = await signInWithCredential(auth, credential);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User';
        const newUser: User = {
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName,
          showTips: true,
          themeMode: 'light',
          createdAt: Date.now(),
        };
        await setDoc(userDocRef, newUser);
        setUser(newUser);
      }
    } catch (error: any) {
      if (error?.code === 'auth/account-exists-with-different-credential') {
        const email = error?.customData?.email;
        if (email) {
          const methods = await fetchSignInMethodsForEmail(auth, email);
          const methodLabel = methods.includes('password')
            ? 'email and password'
            : methods.includes('apple.com')
            ? 'Apple Sign-In'
            : methods[0] || 'another method';
          throw { code: error.code, message: `An account with this email already exists. Please sign in with ${methodLabel}, then link Google in your account settings.` };
        }
        throw { code: error.code, message: 'An account with this email already exists using a different sign-in method.' };
      }
      throw error;
    }
  }

  async function resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email);
  }

  async function resendVerificationEmail() {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      throw new Error('No user is currently signed in');
    }
    await sendEmailVerification(firebaseUser);
  }

  async function checkEmailVerified(): Promise<boolean> {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return false;
    
    await reload(firebaseUser);
    const verified = firebaseUser.emailVerified;
    setEmailVerified(verified);
    if (verified) {
      setPendingVerification(false);
    }
    return verified;
  }

  async function signOut() {
    await firebaseSignOut(auth);
    setUser(null);
    setEmailVerified(false);
    setPendingVerification(false);
  }

  /**
   * Permanently deletes the user's account.
   * 
   * IMPORTANT: This only deletes the users collection document
   * and the Firebase Auth record. Vehicle, task, and log data
   * cleanup happens in DataContext when the user is null.
   * 
   * Note: Firebase has a quirk where deleteUser may fail if the
   * user hasn't signed in recently. In production, you'd want to
   * re-authenticate before deletion.
   */
  async function deleteAccount() {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      throw new Error('No user is currently signed in');
    }
    
    try {
      await deleteDoc(doc(db, 'users', firebaseUser.uid));
    } catch (error: any) {
      console.error('Error deleting user document:', error);
      throw new Error('Failed to delete account data. Please try again.');
    }
    
    try {
      await firebaseDeleteUser(firebaseUser);
    } catch (error: any) {
      console.error('Error deleting Firebase user:', error);
      if (error.code === 'auth/requires-recent-login') {
        throw new Error('For security, please sign out and sign back in before deleting your account.');
      }
      throw new Error('Failed to delete account. Please try again.');
    }
    
    setUser(null);
  }

  /**
   * Updates user preferences (showTips, themeMode, displayName).
   * Uses Firestore merge to update only specified fields.
   */
  async function updateUserSettings(settings: Partial<Pick<User, 'showTips' | 'themeMode' | 'displayName' | 'disableOdometerReminders' | 'odometerReminderDays'>>) {
    if (!user) return;
    if (!auth.currentUser) return;
    
    const updatedUser = { ...user, ...settings };
    
    skipSnapshotUntilRef.current = Date.now() + 5000;
    setUser(updatedUser);
    
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), settings, { merge: true });
    } catch (error) {
      console.error('[AuthContext] Failed to update settings:', error);
    }
    
    skipSnapshotUntilRef.current = 0;
  }

  /**
   * Sets the account type during onboarding (personal or fleet).
   * Also initializes the default plan based on account type.
   */
  async function setAccountType(accountType: AccountType, preferredPlan?: PlanId) {
    if (!user) return;
    if (!auth.currentUser) {
      console.error('[AuthContext] No Firebase auth user - cannot save account type');
      return;
    }
    
    const previousUser = { ...user };
    const defaultPlan: PlanId = preferredPlan || (accountType === 'fleet' ? 'fleet_starter' : 'free');
    
    const firestoreUpdate = {
      accountType,
      plan: defaultPlan,
      updatedAt: Date.now(),
    };
    
    const plan = PLANS[defaultPlan];
    const updatedUser: User = {
      ...user,
      ...firestoreUpdate,
      vehicleLimit: plan.vehicleLimit,
      isLifetime: plan.isLifetime,
    };
    
    skipSnapshotUntilRef.current = Date.now() + 5000;
    setUser(updatedUser);
    
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), firestoreUpdate, { merge: true });
      console.log('[AuthContext] Account type saved to Firestore:', accountType);
    } catch (error) {
      console.error('[AuthContext] Failed to save account type, reverting:', error);
      setUser(previousUser);
    }
    
    skipSnapshotUntilRef.current = 0;
  }

  /**
   * Updates the user's plan (for simulated upgrades in dev mode).
   * Handles fleet <-> non-fleet transitions by clearing/setting fleet fields.
   */
  async function updatePlan(planId: PlanId) {
    if (!user) return;
    if (!auth.currentUser) return;
    
    const previousUser = { ...user };
    const plan = PLANS[planId];
    const downgrade = needsDowngradeCleanup(user.plan || 'free', planId);
    
    const firestoreUpdate: Record<string, any> = {
      plan: planId,
      accountType: plan.accountType,
      role: 'primary' as const,
      updatedAt: Date.now(),
    };
    
    if (downgrade.clearFleet) {
      firestoreUpdate.fleetId = null;
      firestoreUpdate.fleetRole = null;
    }
    
    const updatedUser: User = {
      ...user,
      plan: planId,
      accountType: plan.accountType,
      role: 'primary' as const,
      vehicleLimit: plan.vehicleLimit,
      userLimit: plan.userLimit,
      isLifetime: plan.isLifetime,
      updatedAt: Date.now(),
    };
    
    if (downgrade.clearFleet) {
      (updatedUser as any).fleetId = null;
      (updatedUser as any).fleetRole = null;
    }
    
    skipSnapshotUntilRef.current = Date.now() + 5000;
    setUser(updatedUser);
    
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), firestoreUpdate, { merge: true });
      console.log('[AuthContext] Plan updated to:', planId, downgrade.clearFleet ? '(fleet features removed)' : '');
    } catch (error) {
      console.error('[AuthContext] Failed to update plan, reverting:', error);
      setUser(previousUser);
    }
    
    skipSnapshotUntilRef.current = 0;
  }

  /**
   * Resets the user to the free plan (dev utility).
   */
  async function resetToFree() {
    if (!user) return;
    if (!auth.currentUser) return;
    
    const previousUser = { ...user };
    const freePlan = PLANS.free;
    
    const firestoreUpdate: Record<string, any> = {
      plan: 'free' as PlanId,
      accountType: 'personal' as AccountType,
      fleetId: null,
      fleetRole: null,
      updatedAt: Date.now(),
    };
    
    const updatedUser: User = {
      ...user,
      plan: 'free' as PlanId,
      accountType: 'personal' as AccountType,
      vehicleLimit: freePlan.vehicleLimit,
      isLifetime: false,
      updatedAt: Date.now(),
    };
    (updatedUser as any).fleetId = null;
    (updatedUser as any).fleetRole = null;
    
    skipSnapshotUntilRef.current = Date.now() + 5000;
    setUser(updatedUser);
    
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), firestoreUpdate, { merge: true });
      console.log('[AuthContext] Plan reset to free (fleet features cleared)');
    } catch (error) {
      console.error('[AuthContext] Failed to reset plan, reverting:', error);
      setUser(previousUser);
    }
    
    skipSnapshotUntilRef.current = 0;
  }

  /**
   * Refreshes the user profile from Firestore.
   * Call this after external updates (e.g., accepting fleet invite).
   */
  async function refreshUserProfile() {
    if (!auth.currentUser) return;
    
    try {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists()) {
        setUser(userDoc.data() as User);
      }
    } catch (error) {
      console.error('Error refreshing user profile:', error);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        needsOnboarding,
        emailVerified,
        pendingVerification,
        signIn,
        signUp,
        signInWithApple,
        signInWithGoogle,
        signOut,
        deleteAccount,
        resetPassword,
        resendVerificationEmail,
        checkEmailVerified,
        updateUserSettings,
        setAccountType,
        updatePlan,
        resetToFree,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context.
 * Must be used within an AuthProvider.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
