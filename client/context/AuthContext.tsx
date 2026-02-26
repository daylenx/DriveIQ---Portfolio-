import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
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

const DEMO_USER: User = {
  id: 'demo-user-001',
  email: 'demo@driveiq.app',
  displayName: 'Alex Demo',
  showTips: true,
  themeMode: 'light',
  createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000,
  accountType: 'personal',
  plan: 'personal_pro',
  vehicleLimit: 5,
  isLifetime: false,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const needsOnboarding = user !== null && !user.accountType;
  const emailVerified = true;
  const pendingVerification = false;

  useEffect(() => {
    setUser({ ...DEMO_USER });
    setIsLoading(false);
  }, []);

  async function signIn(_email: string, _password: string) {
    setUser({ ...DEMO_USER });
  }

  async function signUp(_email: string, _password: string, displayName: string) {
    setUser({ ...DEMO_USER, displayName });
  }

  async function signInWithApple() {
    setUser({ ...DEMO_USER });
  }

  async function signInWithGoogle(_idToken: string) {
    setUser({ ...DEMO_USER });
  }

  async function signOut() {
    setUser(null);
  }

  async function deleteAccount() {
    setUser(null);
  }

  async function resetPassword(_email: string) {
  }

  async function resendVerificationEmail() {
  }

  async function checkEmailVerified(): Promise<boolean> {
    return true;
  }

  async function updateUserSettings(settings: Partial<Pick<User, 'showTips' | 'themeMode' | 'displayName' | 'disableOdometerReminders' | 'odometerReminderDays'>>) {
    if (!user) return;
    setUser(prev => prev ? { ...prev, ...settings } : prev);
  }

  async function setAccountType(accountType: AccountType, preferredPlan?: PlanId) {
    if (!user) return;

    const defaultPlan: PlanId = preferredPlan || (accountType === 'fleet' ? 'fleet_starter' : 'free');
    const plan = PLANS[defaultPlan];

    setUser(prev => prev ? {
      ...prev,
      accountType,
      plan: defaultPlan,
      vehicleLimit: plan.vehicleLimit,
      isLifetime: plan.isLifetime,
      updatedAt: Date.now(),
    } : prev);
  }

  async function updatePlan(planId: PlanId) {
    if (!user) return;

    const plan = PLANS[planId];
    const downgrade = needsDowngradeCleanup(user.plan || 'free', planId);

    const updates: Partial<User> = {
      plan: planId,
      accountType: plan.accountType,
      role: 'primary' as const,
      vehicleLimit: plan.vehicleLimit,
      userLimit: plan.userLimit,
      isLifetime: plan.isLifetime,
      updatedAt: Date.now(),
    };

    if (downgrade.clearFleet) {
      updates.fleetId = undefined;
      updates.fleetRole = undefined;
    }

    setUser(prev => prev ? { ...prev, ...updates } : prev);
  }

  async function resetToFree() {
    if (!user) return;

    const freePlan = PLANS.free;
    setUser(prev => prev ? {
      ...prev,
      plan: 'free' as PlanId,
      accountType: 'personal' as AccountType,
      vehicleLimit: freePlan.vehicleLimit,
      isLifetime: false,
      fleetId: undefined,
      fleetRole: undefined,
      updatedAt: Date.now(),
    } : prev);
  }

  async function refreshUserProfile() {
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

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
