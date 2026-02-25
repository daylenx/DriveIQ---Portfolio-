import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, AppState, AppStateStatus } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Button } from '@/components/Button';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/context/AuthContext';
import { Spacing, BorderRadius } from '@/constants/theme';
import { Pressable } from 'react-native';
import { crossPlatformAlert } from '@/utils/alert';

export default function VerifyEmailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { user, signOut, resendVerificationEmail, checkEmailVerified } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleCheck = useCallback(async () => {
    setIsChecking(true);
    try {
      const verified = await checkEmailVerified();
      if (!verified) {
        crossPlatformAlert('Not Yet Verified', 'Please check your email and tap the verification link, then try again.');
      }
    } catch {
      crossPlatformAlert('Error', 'Could not check verification status. Please try again.');
    } finally {
      setIsChecking(false);
    }
  }, [checkEmailVerified]);

  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        handleCheck();
      }
    };
    const subscription = AppState.addEventListener('change', handleAppState);
    return () => subscription.remove();
  }, [handleCheck]);

  const handleResend = async () => {
    setIsResending(true);
    try {
      await resendVerificationEmail();
      setCooldown(60);
      crossPlatformAlert('Email Sent', 'A new verification email has been sent. Please check your inbox.');
    } catch (error: any) {
      if (error?.code === 'auth/too-many-requests') {
        crossPlatformAlert('Too Many Requests', 'Please wait a few minutes before requesting another email.');
      } else {
        crossPlatformAlert('Error', 'Failed to send verification email. Please try again.');
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing['4xl'],
            paddingBottom: insets.bottom + Spacing['2xl'],
          },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="mail" size={48} color={theme.primary} />
        </View>

        <ThemedText type="h2" style={styles.title}>
          Verify Your Email
        </ThemedText>

        <ThemedText type="body" style={[styles.message, { color: theme.textSecondary }]}>
          We sent a verification link to:
        </ThemedText>

        <ThemedText type="body" style={[styles.email, { color: theme.text }]}>
          {user?.email}
        </ThemedText>

        <ThemedText type="body" style={[styles.message, { color: theme.textSecondary }]}>
          Tap the link in the email to verify your account, then come back here.
        </ThemedText>

        <View style={styles.actions}>
          <Button onPress={handleCheck} disabled={isChecking}>
            {isChecking ? (
              <ActivityIndicator color={theme.buttonText} />
            ) : (
              "I've Verified My Email"
            )}
          </Button>

          <Pressable
            onPress={handleResend}
            disabled={isResending || cooldown > 0}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                backgroundColor: theme.backgroundDefault,
                borderColor: theme.border,
                opacity: (isResending || cooldown > 0) ? 0.5 : pressed ? 0.8 : 1,
              },
            ]}
          >
            {isResending ? (
              <ActivityIndicator color={theme.primary} size="small" />
            ) : (
              <ThemedText type="body" style={{ color: theme.primary, fontWeight: '600' }}>
                {cooldown > 0 ? `Resend Email (${cooldown}s)` : 'Resend Verification Email'}
              </ThemedText>
            )}
          </Pressable>

          <Pressable onPress={signOut} style={styles.signOutButton}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              Sign Out
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing['2xl'],
  },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  message: {
    textAlign: 'center',
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  email: {
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
    marginTop: Spacing['2xl'],
  },
  secondaryButton: {
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  signOutButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
});
