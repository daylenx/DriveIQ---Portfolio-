import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Pressable, Modal, TextInput, Platform, ActivityIndicator, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { PurchasesPackage } from 'react-native-purchases';

import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/context/AuthContext';
import { useFleet } from '@/context/FleetContext';
import { useRevenueCat } from '@/context/RevenueCatContext';
import { Spacing, BorderRadius } from '@/constants/theme';
import { PLANS, PlanId, Plan, AccountType } from '@/constants/plans';
import { DEV_PREVIEW_PAYWALL, PAYWALLS_ENABLED } from '@/constants/featureFlags';
import { useResponsive } from '@/hooks/useResponsive';
import { crossPlatformAlert } from '@/utils/alert';

interface PlanCardProps {
  plan: Plan;
  isCurrentPlan: boolean;
  onSelect: () => void;
  storePrice?: string | null;
  isPaywallActive: boolean;
  isPurchasing: boolean;
}

function PlanCard({ plan, isCurrentPlan, onSelect, storePrice, isPaywallActive, isPurchasing }: PlanCardProps) {
  const { theme } = useTheme();

  const displayPrice = storePrice || plan.priceCopy;

  const buttonLabel = isCurrentPlan
    ? 'Current Plan'
    : plan.id === 'free'
      ? 'Downgrade'
      : isPaywallActive
        ? 'Subscribe'
        : DEV_PREVIEW_PAYWALL
          ? 'Select Plan (Preview)'
          : 'Select Plan';

  return (
    <Card
      elevation={isCurrentPlan ? 2 : 1}
      style={{
        ...styles.planCard,
        ...(isCurrentPlan ? { borderWidth: 2, borderColor: theme.primary } : {}),
      }}
      onPress={isCurrentPlan ? undefined : onSelect}
    >
      <View style={styles.planHeader}>
        <View style={{ flex: 1 }}>
          <ThemedText type="h4">{plan.name}</ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {plan.description}
          </ThemedText>
        </View>
        {isCurrentPlan ? (
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <ThemedText type="small" style={{ color: '#FFFFFF', fontWeight: '600' }}>
              Current
            </ThemedText>
          </View>
        ) : null}
      </View>

      <ThemedText type="h2" style={styles.price}>
        {displayPrice}
      </ThemedText>
      {plan.isMonthly ? (
        <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: -Spacing.xs }}>
          Billed monthly. Auto-renews until canceled.
        </ThemedText>
      ) : null}

      <View style={styles.features}>
        {plan.features.map((feature, index) => (
          <View key={index} style={styles.featureRow}>
            <Feather name="check" size={16} color={theme.success} />
            <ThemedText type="small">{feature}</ThemedText>
          </View>
        ))}
      </View>

      {!isCurrentPlan ? (
        <Pressable
          style={[styles.selectButton, { backgroundColor: theme.primary, opacity: isPurchasing ? 0.6 : 1 }]}
          onPress={onSelect}
          disabled={isPurchasing}
        >
          <ThemedText type="body" style={{ color: '#FFFFFF', fontWeight: '600' }}>
            {buttonLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </Card>
  );
}

export default function PricingScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { user, updatePlan } = useAuth();
  const { createFleet, fleet } = useFleet();
  const { 
    isLoading: isRevenueCatLoading, 
    offerings, 
    purchasePackage, 
    restorePurchases,
    getPackagesForPlan 
  } = useRevenueCat();
  
  const [showFleetNameModal, setShowFleetNameModal] = useState(false);
  const [fleetName, setFleetName] = useState('');
  const [pendingFleetPlan, setPendingFleetPlan] = useState<PlanId | null>(null);
  const [isCreatingFleet, setIsCreatingFleet] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [paywallPlan, setPaywallPlan] = useState<PlanId | null>(null);
  const { isWide, contentMaxWidth } = useResponsive();

  const currentPlanId = user?.plan || 'free';
  const accountType = user?.accountType || 'personal';

  const personalPlans: PlanId[] = ['free', 'personal_pro', 'family'];
  const fleetPlans: PlanId[] = ['fleet_starter', 'fleet_pro'];

  const isPaywallsActive = PAYWALLS_ENABLED && Platform.OS === 'ios';

  const storePrices = useMemo(() => {
    const prices: Partial<Record<PlanId, string>> = {};
    if (!offerings) return prices;

    const paidPlans: PlanId[] = ['personal_pro', 'family', 'fleet_starter', 'fleet_pro'];
    for (const planId of paidPlans) {
      const packages = getPackagesForPlan(planId);
      if (packages.length > 0) {
        const pkg = packages[0];
        prices[planId] = `${pkg.product.priceString}/month`;
      }
    }
    return prices;
  }, [offerings, getPackagesForPlan]);

  const handleSelectPlan = (planId: PlanId) => {
    if (planId === currentPlanId) return;

    if (planId === 'free') {
      crossPlatformAlert(
        'Downgrade to Free',
        'Your current subscription features will remain active until the end of your billing period. You can manage your subscription in your device Settings.',
        [{ text: 'OK' }]
      );
      return;
    }

    setPaywallPlan(planId);
  };

  const handlePaywallConfirm = async () => {
    if (!paywallPlan) return;
    const planId = paywallPlan;

    if (isPaywallsActive) {
      const packages = getPackagesForPlan(planId);
      
      if (packages.length === 0) {
        crossPlatformAlert('Not Available', 'This plan is not available for purchase at this time. Please check back later.');
        setPaywallPlan(null);
        return;
      }

      if (planId === 'fleet_starter' || planId === 'fleet_pro') {
        if (!fleet) {
          setPaywallPlan(null);
          setPendingFleetPlan(planId);
          setShowFleetNameModal(true);
          return;
        }
      }

      setIsPurchasing(true);
      const success = await purchasePackage(packages[0]);
      setIsPurchasing(false);

      if (success) {
        setPaywallPlan(null);
        crossPlatformAlert('Subscribed', `You're now on the ${PLANS[planId].name} plan. Enjoy your new features!`);
        navigation.goBack();
      }
    } else if (DEV_PREVIEW_PAYWALL) {
      if (planId === 'fleet_starter' || planId === 'fleet_pro') {
        if (!fleet) {
          setPaywallPlan(null);
          setPendingFleetPlan(planId);
          setShowFleetNameModal(true);
          return;
        }
      }
      
      const currentIsFleet = accountType === 'fleet';
      const newIsFleet = PLANS[planId].accountType === 'fleet';
      if (currentIsFleet && !newIsFleet && fleet) {
        crossPlatformAlert(
          'Switch to Personal Plan',
          'Switching from a fleet plan will remove your fleet management features. Your fleet data will be preserved but you will no longer have access to fleet tools.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Switch Plan', 
              style: 'destructive',
              onPress: async () => {
                await updatePlan(planId);
                setPaywallPlan(null);
                navigation.goBack();
              }
            },
          ]
        );
        return;
      }
      
      await updatePlan(planId);
      setPaywallPlan(null);
      navigation.goBack();
    } else {
      setPaywallPlan(null);
      crossPlatformAlert(
        'Subscribe on iOS',
        'Subscriptions are managed through the DriveIQ iOS app. Please open DriveIQ on your iPhone or iPad to subscribe to this plan.'
      );
    }
  };

  const handleRestorePurchases = async () => {
    setIsPurchasing(true);
    await restorePurchases();
    setIsPurchasing(false);
  };

  const handleCreateFleet = async () => {
    if (!fleetName.trim()) {
      crossPlatformAlert('Fleet Name Required', 'Please enter a name for your fleet or company.');
      return;
    }
    
    if (!pendingFleetPlan) return;
    
    setIsCreatingFleet(true);
    try {
      await createFleet(fleetName.trim());
      
      if (isPaywallsActive) {
        const packages = getPackagesForPlan(pendingFleetPlan);
        if (packages.length > 0) {
          const success = await purchasePackage(packages[0]);
          if (!success) {
            setShowFleetNameModal(false);
            setFleetName('');
            setPendingFleetPlan(null);
            setIsCreatingFleet(false);
            return;
          }
        }
      } else {
        await updatePlan(pendingFleetPlan);
      }
      
      setShowFleetNameModal(false);
      setFleetName('');
      setPendingFleetPlan(null);
      navigation.goBack();
    } catch (error) {
      crossPlatformAlert('Error', 'Failed to create fleet. Please try again.');
      setShowFleetNameModal(false);
      setFleetName('');
      setPendingFleetPlan(null);
    } finally {
      setIsCreatingFleet(false);
    }
  };

  const handleDismissFleetModal = () => {
    setShowFleetNameModal(false);
    setFleetName('');
    setPendingFleetPlan(null);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
          isWide && { maxWidth: contentMaxWidth, alignSelf: 'center' as const, width: '100%' as any },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <ThemedText type="h2">Choose Your Plan</ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: 'center' }}>
            Upgrade to manage more vehicles and unlock premium features
          </ThemedText>
        </View>

        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>Personal Plans</ThemedText>
          {personalPlans.map((planId) => (
            <PlanCard
              key={planId}
              plan={PLANS[planId]}
              isCurrentPlan={currentPlanId === planId}
              onSelect={() => handleSelectPlan(planId)}
              storePrice={storePrices[planId]}
              isPaywallActive={isPaywallsActive}
              isPurchasing={isPurchasing}
            />
          ))}
        </View>

        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>Fleet Plans</ThemedText>
          {fleetPlans.map((planId) => (
            <PlanCard
              key={planId}
              plan={PLANS[planId]}
              isCurrentPlan={currentPlanId === planId}
              onSelect={() => handleSelectPlan(planId)}
              storePrice={storePrices[planId]}
              isPaywallActive={isPaywallsActive}
              isPurchasing={isPurchasing}
            />
          ))}
        </View>

        {Platform.OS === 'ios' ? (
          <Pressable
            style={styles.restoreButton}
            onPress={handleRestorePurchases}
            disabled={isPurchasing || isRevenueCatLoading}
          >
            <ThemedText type="body" style={{ color: theme.primary }}>
              Restore Purchases
            </ThemedText>
          </Pressable>
        ) : null}

        <View style={styles.legalSection}>
          <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: 'center', lineHeight: 18 }}>
            Subscriptions are billed monthly through Apple In-App Purchases. Payment is charged to your Apple ID account at confirmation of purchase. Subscriptions automatically renew unless canceled at least 24 hours before the end of the current billing period.
          </ThemedText>
          <View style={styles.legalLinks}>
            <Pressable onPress={() => (navigation as any).navigate('Legal', { type: 'terms' })}>
              <ThemedText type="small" style={{ color: theme.primary }}>
                Terms of Use (EULA)
              </ThemedText>
            </Pressable>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>|</ThemedText>
            <Pressable onPress={() => (navigation as any).navigate('Legal', { type: 'privacy' })}>
              <ThemedText type="small" style={{ color: theme.primary }}>
                Privacy Policy
              </ThemedText>
            </Pressable>
          </View>
        </View>

        {DEV_PREVIEW_PAYWALL && !PAYWALLS_ENABLED ? (
          <View style={[styles.devNote, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="info" size={16} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, flex: 1 }}>
              Payment preview mode: Plans can be selected without real payment. This is for testing only.
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>

      {(isPurchasing || isRevenueCatLoading) ? (
        <View style={styles.loadingOverlay}>
          <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundDefault }]}>
            <ActivityIndicator size="large" color={theme.primary} />
            <ThemedText type="body" style={{ marginTop: Spacing.md }}>
              Processing...
            </ThemedText>
          </View>
        </View>
      ) : null}

      <Modal
        visible={paywallPlan !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPaywallPlan(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setPaywallPlan(null)}
        >
          <ScrollView
            style={styles.paywallScrollOuter}
            contentContainerStyle={styles.paywallScrollContent}
            showsVerticalScrollIndicator={false}
          >
          <Pressable
            style={[styles.paywallModal, { backgroundColor: theme.backgroundDefault }]}
            onPress={(e) => e.stopPropagation()}
          >
            {paywallPlan ? (
              <>
                <ThemedText type="h3" style={{ textAlign: 'center' }}>
                  {PLANS[paywallPlan].name}
                </ThemedText>
                <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: 'center' }}>
                  {PLANS[paywallPlan].description}
                </ThemedText>

                <View style={[styles.paywallPriceBox, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <ThemedText type="h2" style={{ textAlign: 'center' }}>
                    {storePrices[paywallPlan] || PLANS[paywallPlan].priceCopy}
                  </ThemedText>
                  <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: 'center', fontWeight: '500' }}>
                    per month
                  </ThemedText>
                </View>

                <View style={[styles.paywallDurationBox, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
                  <View style={styles.paywallDurationRow}>
                    <Feather name="clock" size={16} color={theme.primary} />
                    <ThemedText type="body" style={{ fontWeight: '600' }}>
                      Subscription Duration
                    </ThemedText>
                  </View>
                  <ThemedText type="body" style={{ color: theme.textSecondary }}>
                    1 month (renews automatically)
                  </ThemedText>
                </View>

                <View style={[styles.paywallDivider, { backgroundColor: theme.border }]} />

                <ThemedText type="body" style={{ fontWeight: '600' }}>
                  Included each month:
                </ThemedText>
                <View style={styles.paywallFeatures}>
                  {PLANS[paywallPlan].features.map((feature, index) => (
                    <View key={index} style={styles.featureRow}>
                      <Feather name="check" size={16} color={theme.success} />
                      <ThemedText type="body">{feature}</ThemedText>
                    </View>
                  ))}
                </View>

                <Pressable
                  style={[styles.paywallButton, { backgroundColor: theme.primary, opacity: isPurchasing ? 0.6 : 1 }]}
                  onPress={handlePaywallConfirm}
                  disabled={isPurchasing}
                >
                  <ThemedText type="body" style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 17 }}>
                    {isPurchasing ? 'Processing...' : (
                      isPaywallsActive 
                        ? `Subscribe for ${storePrices[paywallPlan] || PLANS[paywallPlan].priceCopy}`
                        : `Subscribe for ${PLANS[paywallPlan].priceCopy}`
                    )}
                  </ThemedText>
                </Pressable>

                <Pressable
                  style={[styles.paywallCancelButton]}
                  onPress={() => setPaywallPlan(null)}
                >
                  <ThemedText type="body" style={{ color: theme.textSecondary }}>
                    Cancel
                  </ThemedText>
                </Pressable>

                <View style={styles.paywallLegal}>
                  <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: 'center', lineHeight: 18 }}>
                    {`${storePrices[paywallPlan] || PLANS[paywallPlan].priceCopy} per month. `}
                    Payment is charged to your Apple ID account at confirmation of purchase. Subscription automatically renews each month unless canceled at least 24 hours before the end of the current billing period. You can manage or cancel your subscription in your Apple ID account settings at any time.
                  </ThemedText>
                  <View style={styles.legalLinks}>
                    <Pressable onPress={() => { setPaywallPlan(null); (navigation as any).navigate('Legal', { type: 'terms' }); }}>
                      <ThemedText type="small" style={{ color: theme.primary }}>
                        Terms of Use
                      </ThemedText>
                    </Pressable>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>|</ThemedText>
                    <Pressable onPress={() => { setPaywallPlan(null); (navigation as any).navigate('Legal', { type: 'privacy' }); }}>
                      <ThemedText type="small" style={{ color: theme.primary }}>
                        Privacy Policy
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              </>
            ) : null}
          </Pressable>
          </ScrollView>
        </Pressable>
      </Modal>

      <Modal
        visible={showFleetNameModal}
        transparent
        animationType="fade"
        onRequestClose={handleDismissFleetModal}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={handleDismissFleetModal}
        >
          <Pressable
            style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}
            onPress={(e) => e.stopPropagation()}
          >
            <ThemedText type="h3" style={styles.modalTitle}>
              Name Your Fleet
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: 'center', marginBottom: Spacing.lg }}>
              Enter your company or fleet name
            </ThemedText>
            <TextInput
              style={[styles.fleetNameInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. ABC Trucking Co."
              placeholderTextColor={theme.textSecondary}
              value={fleetName}
              onChangeText={setFleetName}
              autoFocus
              autoCapitalize="words"
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.backgroundSecondary }]}
                onPress={handleDismissFleetModal}
              >
                <ThemedText type="body">Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.primary, opacity: isCreatingFleet ? 0.6 : 1 }]}
                onPress={handleCreateFleet}
                disabled={isCreatingFleet}
              >
                <ThemedText type="body" style={{ color: '#FFFFFF', fontWeight: '600' }}>
                  {isCreatingFleet ? 'Creating...' : 'Create Fleet'}
                </ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    gap: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.xs,
  },
  planCard: {
    gap: Spacing.md,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  price: {
    marginVertical: Spacing.xs,
  },
  features: {
    gap: Spacing.xs,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  selectButton: {
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  devNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  modalTitle: {
    marginBottom: Spacing.sm,
  },
  fleetNameInput: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    marginBottom: Spacing.lg,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  legalSection: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  legalLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  paywallScrollOuter: {
    flexGrow: 0,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  paywallScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  paywallModal: {
    width: '100%',
    maxWidth: 420,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    gap: Spacing.xs,
  },
  paywallPriceBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  paywallDurationBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  paywallDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  paywallDivider: {
    height: 1,
    width: '100%',
    marginVertical: Spacing.sm,
  },
  paywallFeatures: {
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  paywallButton: {
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallCancelButton: {
    height: Spacing.buttonHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallLegal: {
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
});
