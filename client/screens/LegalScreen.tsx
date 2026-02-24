import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, RouteProp } from '@react-navigation/native';

import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';

type LegalRouteParams = {
  Legal: { type: 'terms' | 'privacy' };
};

const PRIVACY_POLICY = `Last Updated: January 27, 2026

Introduction

DriveIQ ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application.

Please read this Privacy Policy carefully. By using DriveIQ, you agree to the collection and use of information in accordance with this policy.

Information We Collect

Information You Provide
- Account Information: When you create an account, we collect your email address and authentication credentials (password or Apple Sign-In token).
- Vehicle Information: Vehicle details you enter including year, make, model, VIN, license plate, nickname, and odometer readings.
- Maintenance Records: Service logs, maintenance schedules, costs, dates, and any notes you add.
- Receipt Photos: Images of service receipts you choose to upload.
- Fleet/Family Data: If you use fleet or family features, we collect member names, email addresses, and role assignments.

Information Collected Automatically
- Device Information: Device type, operating system version, and unique device identifiers for app functionality.
- Usage Data: How you interact with the app, including features used and screens visited.
- Crash Reports: Technical information about app crashes to help us improve stability.

Information We Do NOT Collect
- Location Data: DriveIQ does not track your location. We do not use GPS, motion sensors, or any form of trip tracking. All odometer updates are entered manually by you.
- Background Tracking: We do not collect any data when the app is not actively in use.
- Contacts: We do not access your phone's contact list unless you explicitly share contact information for family or fleet invitations.

How We Use Your Information

We use the information we collect to:
- Provide, maintain, and improve the DriveIQ app
- Create and manage your account
- Track your vehicle maintenance schedules and service history
- Send maintenance reminders and notifications (if enabled)
- Process subscription payments through Apple In-App Purchases
- Provide customer support
- Analyze usage patterns to improve the app
- Comply with legal obligations

Data Storage and Security

- Firebase: Your data is stored securely on Google Firebase servers with encryption at rest and in transit.
- Apple: Payment information is processed by Apple and is never stored by DriveIQ.
- RevenueCat: Subscription status is managed through RevenueCat, which receives only your anonymous user ID.
- Security Measures: We implement industry-standard security measures including encryption, secure authentication, and access controls.

Third-Party Services

DriveIQ uses the following third-party services:
- Firebase Authentication: User sign-in (email, auth tokens)
- Firebase Firestore: Data storage (all app data)
- Firebase Storage: Receipt photos (uploaded images)
- Apple Sign-In: Authentication (Apple ID token)
- RevenueCat: Subscription management (anonymous user ID)
- Google Places API: SOS feature (location, only when you tap "Find Nearby")

Each third-party service has its own privacy policy governing the use of your information.

Data Sharing

We do not sell, trade, or rent your personal information to third parties.

We may share your information only in the following circumstances:
- With Your Consent: When you explicitly authorize sharing (e.g., inviting family members or fleet drivers).
- Service Providers: With third-party services listed above that help us operate the app.
- Legal Requirements: If required by law, court order, or governmental authority.
- Business Transfers: In connection with a merger, acquisition, or sale of assets.

Your Rights and Choices

You have the right to:
- Access: Request a copy of your personal data.
- Correction: Update or correct inaccurate information.
- Deletion: Request deletion of your account and associated data.
- Export: Export your vehicle and maintenance data.
- Opt-Out: Disable notifications and reminders in app settings.

To exercise these rights, contact us at the email provided below.

Data Retention

We retain your data for as long as your account is active. If you delete your account:
- Your personal data will be deleted within 30 days.
- Anonymized, aggregated data may be retained for analytics purposes.
- Backup copies may persist for up to 90 days before being purged.

Children's Privacy

DriveIQ is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13.

Changes to This Privacy Policy

We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy in the app and updating the "Last Updated" date at the top.

California Privacy Rights (CCPA)

If you are a California resident, you have additional rights under the California Consumer Privacy Act, including the right to know what personal information is collected, the right to opt-out of the sale of personal information (we do not sell your data), and the right to non-discrimination.

Contact Us

If you have questions about this Privacy Policy, please contact us at:
Email: support@driveiqapp.com

By using DriveIQ, you acknowledge that you have read and understood this Privacy Policy.`;

const TERMS_OF_USE = `Last Updated: February 24, 2026

1. Acceptance of Terms

By downloading, installing, or using DriveIQ ("the App"), you agree to be bound by these Terms of Use. If you do not agree to these terms, do not use the App.

2. Description of Service

DriveIQ is a vehicle maintenance tracking application that allows users to manage multiple vehicles and their maintenance schedules, log service records with manual odometer updates, track maintenance costs and history, and manage family or fleet vehicle access.

3. Subscription Plans

DriveIQ offers the following auto-renewable subscription plans:

- Free: No charge. Includes 1 vehicle, basic maintenance tracking.
- Personal Pro: $4.99 per month. Up to 5 vehicles, all vehicle types, cost analytics.
- Family Plan: $7.99 per month. Up to 5 vehicles, up to 5 family members, shared maintenance logs.
- Fleet Starter: $14.99 per month. Up to 20 vehicles, unlimited team members, fleet management tools.
- Fleet Pro: $29.99+ per month. Unlimited vehicles, unlimited team members, advanced reporting, priority support.

Subscription Terms

- Subscriptions are billed monthly through Apple In-App Purchases.
- Payment is charged to your Apple ID account at confirmation of purchase.
- Subscriptions automatically renew unless canceled at least 24 hours before the end of the current billing period.
- Your account will be charged for renewal within 24 hours prior to the end of the current period at the same price.
- You can manage and cancel your subscriptions by going to your Account Settings on the App Store after purchase.
- Any unused portion of a free trial period, if offered, will be forfeited when you purchase a subscription.
- Prices are in US dollars and may vary in other countries.

4. Account Registration

You must create an account to use DriveIQ. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.

5. User Responsibilities

You agree to provide accurate and complete information, use the App only for lawful purposes, not attempt to reverse engineer, decompile, or disassemble the App, not use the App to transmit harmful or malicious content, and maintain accurate odometer readings and vehicle information.

6. Intellectual Property

The App and its original content, features, and functionality are owned by DriveIQ and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.

7. Data and Privacy

Your use of the App is also governed by our Privacy Policy. By using the App, you consent to the collection and use of your information as described in our Privacy Policy.

8. Disclaimer of Warranties

The App is provided "as is" and "as available" without warranties of any kind, either express or implied. DriveIQ does not warrant that the App will be uninterrupted or error-free, that maintenance recommendations are a substitute for professional mechanical advice, or that data will never be lost.

9. Limitation of Liability

DriveIQ shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the App, including but not limited to vehicle damage, missed maintenance, or data loss.

10. Termination

We may terminate or suspend your account at any time without prior notice for conduct that we believe violates these Terms of Use or is harmful to other users, us, or third parties, or for any other reason at our sole discretion.

11. Changes to Terms

We reserve the right to modify these Terms of Use at any time. Changes will be effective immediately upon posting in the App. Your continued use of the App after changes constitutes acceptance of the modified terms.

12. Governing Law

These Terms of Use shall be governed by and construed in accordance with the laws of the United States, without regard to conflict of law principles.

13. Contact

If you have questions about these Terms of Use, please contact us at:
Email: support@driveiqapp.com

By using DriveIQ, you acknowledge that you have read and understood these Terms of Use.`;

export default function LegalScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<LegalRouteParams, 'Legal'>>();
  const { theme } = useTheme();
  const { isWide, contentMaxWidth } = useResponsive();
  const isTerms = route.params?.type === 'terms';

  const content = isTerms ? TERMS_OF_USE : PRIVACY_POLICY;
  const paragraphs = content.split('\n\n');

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
        {paragraphs.map((paragraph, index) => {
          const trimmed = paragraph.trim();
          if (!trimmed) return null;

          const isHeading = /^\d+\./.test(trimmed) || trimmed === trimmed.toUpperCase() || trimmed.startsWith('Last Updated');
          const isSectionTitle = /^[A-Z]/.test(trimmed) && !trimmed.includes('.') && trimmed.length < 80 && !trimmed.startsWith('- ') && !trimmed.startsWith('Last');
          const isBullet = trimmed.startsWith('- ');

          if (isBullet) {
            const bullets = trimmed.split('\n').filter(line => line.trim());
            return (
              <React.Fragment key={index}>
                {bullets.map((bullet, bIndex) => (
                  <ThemedText
                    key={`${index}-${bIndex}`}
                    type="body"
                    style={[styles.bulletText, { color: theme.textSecondary }]}
                  >
                    {bullet.trim()}
                  </ThemedText>
                ))}
              </React.Fragment>
            );
          }

          if (isHeading || isSectionTitle) {
            return (
              <ThemedText key={index} type="h4" style={styles.heading}>
                {trimmed}
              </ThemedText>
            );
          }

          return (
            <ThemedText key={index} type="body" style={[styles.paragraph, { color: theme.textSecondary }]}>
              {trimmed}
            </ThemedText>
          );
        })}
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
    gap: Spacing.sm,
  },
  heading: {
    marginTop: Spacing.md,
  },
  paragraph: {
    lineHeight: 22,
  },
  bulletText: {
    lineHeight: 22,
    paddingLeft: Spacing.md,
  },
});
