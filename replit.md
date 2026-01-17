# PowerDialer - Sales Autodialer + CRM

## Overview
PowerDialer is a mobile-first power dialer and CRM app built for high-volume outbound sales. It's designed for one-handed operation with gesture-based interactions and a brutally fast UX.

## Current State
MVP complete with all core features:
- Power dialer with auto-call via native phone app
- CSV campaign import with column mapping
- 7 disposition types with rules (Not Answered, Not Interested, Follow Up, Call Back, Meeting Booked, Won, DNC)
- Auto-SMS/Email templates after dispositions
- Tasks/reminders system with due dates
- Lead timeline with call history
- Session analytics dashboard

## Tech Stack
- **Frontend**: React Native (Expo) with TypeScript
- **Backend**: Express.js (minimal - mainly for landing page)
- **Storage**: AsyncStorage for local persistence
- **Navigation**: React Navigation 7+ with bottom tabs

## Project Structure
```
client/
├── App.tsx                 # Root component with providers
├── components/             # Reusable UI components
│   ├── CallButton.tsx      # Main dial button with pulse animation
│   ├── DispositionButton.tsx # Outcome buttons with colors
│   ├── LeadCard.tsx        # Swipeable lead display
│   ├── TaskCard.tsx        # Task/reminder items
│   ├── SMSTemplateModal.tsx # SMS composer with templates
│   ├── EmailTemplateModal.tsx # Email composer
│   └── ...
├── screens/
│   ├── DialScreen.tsx      # Main dialing interface
│   ├── LeadsScreen.tsx     # Campaign leads list
│   ├── TasksScreen.tsx     # Reminders grouped by date
│   ├── StatsScreen.tsx     # Session analytics
│   ├── LeadProfileScreen.tsx # Lead details + timeline
│   ├── CampaignSetupScreen.tsx # CSV import
│   └── SettingsScreen.tsx  # Configuration
├── navigation/
│   ├── MainTabNavigator.tsx # 4-tab navigation
│   └── RootStackNavigator.tsx # Stack with modals
├── lib/
│   └── storage.ts          # AsyncStorage CRUD operations
├── types/
│   └── index.ts            # TypeScript interfaces
└── constants/
    └── theme.ts            # Colors, spacing, typography
```

## Key Features

### Calling
- Tapping the call button opens the device's native phone app with the number
- Call timer tracks duration
- After hanging up, disposition buttons appear

### Dispositions
Each disposition triggers different actions:
- **Not Answered**: Marks lead, updates stats
- **Not Interested**: Removes from queue
- **Follow Up**: Creates task for next day, shows SMS modal
- **Call Back**: Creates task for 1 hour, shows SMS modal
- **Meeting Booked**: Creates task, shows SMS + Email modals
- **Won**: Marks as closed won
- **DNC**: Do Not Call - removes permanently

### SMS/Email Templates
- Templates support variables: `{{firstName}}`, `{{lastName}}`, `{{company}}`, `{{phone}}`, `{{email}}`
- SMS opens the device's messaging app with pre-filled content
- Email opens the device's mail app with subject and body

### Gestures
- Swipe left on lead card = Skip to next
- Swipe right on lead card = Mark as DNC
- Swipe right on task = Complete

## Design
- Dark mode default (#0A0A0A background)
- Primary color: Cyan (#00D9FF)
- One-handed operation priority
- High-contrast, information-dense interface

## Running the App
1. Frontend runs on port 8081 (Expo dev server)
2. Use QR code to test on real device via Expo Go
3. Calling/SMS features require a real device (won't work on web)

## Data Storage
All data stored locally via AsyncStorage:
- `powerdialer_leads` - Lead records
- `powerdialer_campaigns` - Campaign metadata
- `powerdialer_call_logs` - Call history
- `powerdialer_tasks` - Reminders
- `powerdialer_timeline` - Activity events
- `powerdialer_session_stats` - Current session metrics
- `powerdialer_settings` - User preferences
