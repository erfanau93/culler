# Power Dialer + CRM - Design Guidelines

## 1. Brand Identity

**Purpose**: Professional sales tool for outbound calling teams. This is SOFTWARE, not an app - built for speed, efficiency, and all-day use.

**Aesthetic Direction**: **Brutally Minimal Power Tool**
- High-contrast, information-dense interface
- Dark mode default (reduces eye strain during long sessions)
- Zero decorative elements - every pixel serves a purpose
- One-handed operation priority
- Gesture-first interactions
- Think: Terminal UI meets modern Android, not consumer social app

**Memorable Element**: The dial session screen is a COMMAND CENTER - full-screen focus mode with swipe gestures for instant actions. No scrolling, no navigation chrome - just the lead and big action buttons.

## 2. Navigation Architecture

**Root Navigation**: Bottom Navigation (4 tabs)
- **Dial** (phone icon) - Active dial session
- **Leads** (list icon) - Campaign queue
- **Tasks** (check-circle icon) - Reminders/follow-ups
- **Stats** (bar-chart icon) - Session analytics

**Screen List**:
1. Dial Session - Core dialing interface
2. Lead Queue - Browse/filter campaign leads
3. Lead Profile - Full timeline and details (modal)
4. Tasks/Reminders - Due follow-ups
5. Campaign Setup - CSV upload and mapping
6. Settings - Configuration switches
7. Analytics - Call metrics

## 3. Screen-by-Screen Specifications

### Dial Session Screen (Tab 1)
**Purpose**: One-screen workflow for making calls and logging outcomes.

**Layout**:
- Header: Transparent, campaign name centered, settings icon right
- Content: NON-scrollable, fixed single-screen layout
- Top inset: insets.top + Spacing.xl
- Bottom inset: tabBarHeight + Spacing.xl

**Components**:
- Lead card (top 40% of screen):
  - Name (Display/Bold)
  - Company + phone below (Body/Regular, muted color)
  - Custom fields (2-3 key data points)
  - Swipeable left = Skip, right = DNC
- Giant call button (center, 80dp diameter FAB)
- During call: Timer + hang up button replace call button
- Post-call disposition grid (6 buttons, 2x3 grid):
  - Not Answered, Not Interested, Follow Up, Call Back, Meeting, Won
  - Each 48dp tall, full-width in grid
- Quick note input (bottom, collapsed by default, expands on tap)

**Empty State**: "No leads in queue" + "Upload CSV" button

### Lead Queue Screen (Tab 2)
**Purpose**: Browse and filter campaign leads.

**Layout**:
- Header: Fixed search bar, filter icon right
- Content: Scrollable list
- Top inset: headerHeight + Spacing.xl
- Bottom inset: tabBarHeight + Spacing.xl

**Components**:
- Campaign selector dropdown (above list)
- Lead list items:
  - Name + status badge
  - Phone + last call date
  - Tap = open Lead Profile modal
- FAB (bottom-right): Upload CSV icon

**Empty State**: Illustration + "Import your first campaign"

### Lead Profile (Modal)
**Purpose**: Full timeline and quick actions.

**Layout**:
- Header: Close button left, lead name centered, edit icon right
- Content: Scrollable timeline
- Top inset: Spacing.xl
- Bottom inset: insets.bottom + Spacing.xl

**Components**:
- Contact card (name, phone, email, company)
- Action buttons: Call, SMS, Email (row of 3)
- Timeline (chronological):
  - Call logs with duration and outcome
  - SMS messages
  - Email drafts
  - Notes
- Add note FAB

### Tasks Screen (Tab 3)
**Purpose**: Due follow-ups and reminders.

**Layout**:
- Header: Transparent, "Tasks" title, filter icon right
- Content: Scrollable list grouped by date
- Top inset: insets.top + Spacing.xl
- Bottom inset: tabBarHeight + Spacing.xl

**Components**:
- Date section headers (Today, Tomorrow, This Week)
- Task cards:
  - Lead name + reminder type
  - Due time
  - Tap = open Lead Profile
  - Swipe right = Complete

**Empty State**: "All caught up" + checkmark icon

### Campaign Setup (Stack screen)
**Purpose**: CSV upload and column mapping.

**Layout**:
- Header: Back button left, "Import Campaign" title
- Content: Scrollable form
- Submit button in header (right)
- Top inset: Spacing.xl
- Bottom inset: insets.bottom + Spacing.xl

**Components**:
- File picker button
- Campaign name input
- Column mapping dropdowns (when CSV loaded)
- Duplicate detection toggle
- "Import" button (header right, enabled when valid)

### Settings (Stack screen)
**Purpose**: Power-user configuration.

**Layout**:
- Header: Back button left, "Settings" title
- Content: Scrollable grouped list
- Top inset: Spacing.xl
- Bottom inset: insets.bottom + Spacing.xl

**Components**:
- Grouped settings sections:
  - Dialing (delay, timeout, retry rules)
  - Disposition rules (SMS/email auto-send per status)
  - Templates (SMS and email templates)
  - Business hours
  - Data (export, backup, wipe)

## 4. Color Palette

**Primary**: #00D9FF (Cyan - high energy, tech, stands out)
**Background**: #0A0A0A (Near-black, not pure black)
**Surface**: #1A1A1A (Cards, modals)
**Surface Variant**: #2A2A2A (Inputs, inactive states)
**Text Primary**: #FFFFFF
**Text Secondary**: #A0A0A0
**Success**: #00FF88 (Bright green for "Won")
**Warning**: #FFB800 (Amber for "Follow Up")
**Error**: #FF3B30 (Red for "DNC")

## 5. Typography

**Font**: System (Roboto on Android)
**Type Scale**:
- Display/Bold: 28sp (Lead name on dial screen)
- Title/Bold: 20sp (Section headers)
- Body/Regular: 16sp (Default text)
- Caption/Regular: 14sp (Metadata, timestamps)

## 6. Visual Design

- All buttons have ripple feedback (Material press state)
- Floating call button: shadowOffset {width: 0, height: 2}, shadowOpacity 0.10, shadowRadius 2
- Cards: 8dp corner radius, no shadow (flat design)
- Status badges: Pill-shaped (100dp radius), filled with semantic colors
- Inputs: Underline style (Material), not outlined boxes

## 7. Assets to Generate

**icon.png** - App icon: Phone handset with lightning bolt, cyan on dark background
**splash-icon.png** - Same as icon.png

**empty-queue.png** - Minimalist illustration of empty phone queue (simple line art), used on Lead Queue screen when no campaigns exist

**empty-tasks.png** - Simple checkmark in circle, used on Tasks screen when no reminders due

**avatar-placeholder.png** - Generic user silhouette for leads without photos, used in Lead Profile and dial session