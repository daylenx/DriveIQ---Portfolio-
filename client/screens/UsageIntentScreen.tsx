import React from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/context/AuthContext';
import { Spacing, BorderRadius } from '@/constants/theme';
import { AccountType, PlanId } from '@/constants/plans';

interface IntentOption {
  id: string;
  accountType: AccountType;
  defaultPlan: PlanId;
  title: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  planHint: string;
  isPaid: boolean;
}

const options: IntentOption[] = [
  {
    id: 'single',
    accountType: 'personal',
    defaultPlan: 'free',
    title: 'Just My Vehicle',
    description: 'Track maintenance for a single car or truck',
    icon: 'navigation',
    planHint: 'Free',
    isPaid: false,
  },
  {
    id: 'multi',
    accountType: 'personal',
    defaultPlan: 'personal_pro',
    title: 'Multiple Vehicles',
    description: 'Manage several vehicles on my own',
    icon: 'layers',
    planHint: 'Personal Pro',
    isPaid: true,
  },
  {
    id: 'family',
    accountType: 'personal',
    defaultPlan: 'family',
    title: 'Family / Household',
    description: 'Share vehicle tracking with family members',
    icon: 'users',
    planHint: 'Family Plan',
    isPaid: true,
  },
  {
    id: 'fleet',
    accountType: 'fleet',
    defaultPlan: 'fleet_starter',
    title: 'Small Business Fleet',
    description: 'Manage a team of drivers and company vehicles',
    icon: 'briefcase',
    planHint: 'Fleet Starter',
    isPaid: true,
  },
  {
    id: 'fleet_large',
    accountType: 'fleet',
    defaultPlan: 'fleet_pro',
    title: 'Large Fleet Operations',
    description: 'Enterprise-level fleet with advanced reporting',
    icon: 'truck',
    planHint: 'Fleet Pro',
    isPaid: true,
  },
];

const REMINDER_OPTIONS = [
  { days: 3, label: '3 days' },
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
  { days: 21, label: '21 days' },
];

export default function UsageIntentScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { setAccountType, updateUserSettings } = useAuth();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [reminderDays, setReminderDays] = React.useState(14);

  const selectedOption = options.find(o => o.id === selectedId);

  const handleContinue = async () => {
    if (!selectedOption) return;

    setIsLoading(true);
    try {
      await setAccountType(selectedOption.accountType, selectedOption.defaultPlan);
      await updateUserSettings({ odometerReminderDays: reminderDays, disableOdometerReminders: false });
    } catch (error) {
      console.error('Error setting account type:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing['3xl'], paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
            <Feather name="help-circle" size={32} color={theme.primary} />
          </View>
          <ThemedText type="h2" style={styles.title}>Choose your setup.</ThemedText>
          <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
            You can change this later.
          </ThemedText>
        </View>

        <View style={styles.options}>
          {options.map((option) => {
            const isSelected = selectedId === option.id;
            return (
              <Card
                key={option.id}
                onPress={() => setSelectedId(option.id)}
                elevation={isSelected ? 2 : 1}
                style={{
                  ...styles.optionCard,
                  ...(isSelected ? { borderWidth: 2, borderColor: theme.primary } : {}),
                }}
              >
                <View style={styles.optionContent}>
                  <View style={[styles.optionIcon, { backgroundColor: theme.backgroundSecondary }]}>
                    <Feather name={option.icon} size={22} color={theme.primary} />
                  </View>
                  <View style={styles.optionText}>
                    <View style={styles.optionTitleRow}>
                      <ThemedText type="h4">{option.title}</ThemedText>
                      {option.isPaid ? (
                        <View style={[styles.paidBadge, { backgroundColor: theme.accent + '20' }]}>
                          <ThemedText type="small" style={{ color: theme.accent, fontSize: 10, fontWeight: '700' }}>
                            PAID
                          </ThemedText>
                        </View>
                      ) : null}
                    </View>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {option.description}
                    </ThemedText>
                  </View>
                  {isSelected ? (
                    <View style={[styles.checkmark, { backgroundColor: theme.primary }]}>
                      <Feather name="check" size={16} color="#FFFFFF" />
                    </View>
                  ) : (
                    <View style={[styles.radioOuter, { borderColor: theme.border }]} />
                  )}
                </View>
              </Card>
            );
          })}
        </View>

        {selectedOption ? (
          <View style={[styles.planHint, { backgroundColor: theme.primary + '10' }]}>
            <Feather name="info" size={14} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.primary, flex: 1 }}>
              {selectedOption.isPaid
                ? `This option uses the ${selectedOption.planHint} plan, which requires a subscription. You'll be asked to subscribe after setup.`
                : `We'll start you on the ${selectedOption.planHint} plan. You can upgrade anytime in Settings.`}
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.reminderSection}>
          <View style={styles.reminderHeader}>
            <Feather name="bell" size={18} color={theme.primary} />
            <ThemedText type="h4">Odometer Reminder</ThemedText>
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            How often should we remind you to update your odometer?
          </ThemedText>
          <View style={styles.reminderChips}>
            {REMINDER_OPTIONS.map((option) => {
              const isSelected = reminderDays === option.days;
              return (
                <Pressable
                  key={option.days}
                  onPress={() => setReminderDays(option.days)}
                  style={[
                    styles.reminderChip,
                    {
                      backgroundColor: isSelected ? theme.primary : theme.backgroundSecondary,
                      borderWidth: 1,
                      borderColor: isSelected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    type="body"
                    style={{
                      color: isSelected ? '#FFFFFF' : theme.text,
                      fontWeight: isSelected ? '600' : '400',
                      fontSize: 14,
                    }}
                  >
                    {option.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary, fontStyle: 'italic' }}>
            You can change this anytime in Settings.
          </ThemedText>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={[
              styles.continueButton,
              { backgroundColor: selectedOption ? theme.primary : theme.backgroundTertiary },
            ]}
            onPress={handleContinue}
            disabled={!selectedOption || isLoading}
          >
            <ThemedText
              type="body"
              style={{
                color: selectedOption ? '#FFFFFF' : theme.textSecondary,
                fontWeight: '600',
              }}
            >
              {isLoading ? 'Setting up...' : 'Continue'}
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  options: {
    gap: Spacing.sm,
  },
  optionCard: {
    padding: Spacing.md,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  paidBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
  },
  reminderSection: {
    marginTop: Spacing.xl,
    gap: Spacing.sm,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  reminderChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  reminderChip: {
    flex: 1,
    minWidth: 70,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: Spacing.lg,
  },
  continueButton: {
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
