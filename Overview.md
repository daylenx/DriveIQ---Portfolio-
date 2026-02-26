# DriveIQ - Vehicle Maintenance Tracking App (Portfolio Demo)

## Overview
DriveIQ is a cross-platform mobile application built with Expo React Native for comprehensive vehicle maintenance management. This is a **sanitized portfolio version** with mock data - safe for public GitHub publishing. All real Firebase credentials, API keys, and user data have been replaced with placeholders and demo datasets.

The app demonstrates: multi-vehicle management, smart maintenance scheduling, service logging, multi-user support (family/fleet), subscription tiers, SOS/roadside assistance, and theme customization.

## Portfolio Version Notes
- **No real Firebase connection** - AuthContext, DataContext, FleetContext, and FamilyContext all use in-memory mock data
- **Demo user auto-login** - App starts logged in as "Alex Demo" with Personal Pro plan
- **Pre-populated demo data** - 2 vehicles (Honda Civic, Toyota Tacoma), maintenance tasks with mixed statuses, 8 service logs
- **Server returns mock data** - Google Sheets export, Google Calendar sync, and Places API all return sample responses
- **No real API keys** - All credentials in firebase.ts, GoogleService-Info.plist, and app.json are placeholders

## User Preferences
- Color scheme: Blue primary (#2563EB), Orange accent (#F97316), Pink theme option (#EC4899)
- Clean, minimal mobile-optimized UI
- No emojis in the app
- Proper touch targets and safe areas
- Manual odometer updates only - NO GPS/location/motion/trip tracking

## System Architecture

### Frontend
- **Framework**: Expo SDK 54 with React Native
- **Navigation**: React Navigation 7+ (bottom tabs, stack navigators)
- **State Management**: React Context (AuthContext, DataContext, ThemeContext, FamilyContext, FleetContext, RevenueCatContext)
- **Data Layer**: In-memory mock data (production version uses Firebase Firestore)
- **Styling**: StyleSheet.create with theme constants
- **Storage**: AsyncStorage for local preferences

### Backend
- **Framework**: Express.js with TypeScript
- **Purpose**: Primarily for static file serving; API routes return mock/sample data

### Core Features
- **Authentication**: Mock auth with demo user (production uses Firebase Auth with email/password and Apple Sign-In)
- **Vehicle Management**: Add/manage vehicles with details (year, make, model, VIN, odometer), specific maintenance schedules per vehicle type (car, pickup, semi-truck)
- **Maintenance Tracking**: Preloaded maintenance library, smart dashboard with status (Due Soon, Overdue, Upcoming), service log creation with cost tracking
- **Subscription Plans**: Tiered plans (Free, Personal Pro, Family, Fleet Starter, Fleet Pro) with soft gating
- **Multi-User System**: Family Plan and Fleet System with role-based access (mock in demo)
- **Odometer Management**: Per-vehicle odometer units with automatic conversion
- **Analytics**: Cost summary for Pro users
- **Theme System**: Persisted theme selection with Light, Dark, and Pink options
- **Maintenance Logic**: "Whichever-comes-first" reminders (miles OR days)
- **SOS/Roadside Assistance**: Emergency tab with sample nearby places data

## External Dependencies
- **Expo React Native**: Cross-platform development framework
- **React Navigation**: For in-app navigation
- **AsyncStorage**: For local preference storage
- **Firebase SDK**: Installed but only used for type exports in portfolio version (not connected)

## Key Files
- `client/context/AuthContext.tsx` - Mock auth with demo user
- `client/context/DataContext.tsx` - Mock data layer with demo vehicles/tasks/logs
- `client/context/FleetContext.tsx` - Mock fleet context
- `client/context/FamilyContext.tsx` - Mock family context
- `client/lib/firebase.ts` - Firebase config with placeholder credentials
- `server/lib/` - Mock implementations for Google Sheets, Calendar, Places APIs
