# Super Labour - Site & Worker Management App

**Super Labour** is a mobile application built with **Expo (React Native)** and **NativeWind v4 (Tailwind CSS)** for managing work sites, labor attendance, overtime wages, and site financial cashbooks.

---

## 🚀 Key Features

### 1. Work Sites Management
- View active work sites with category icons (Construction, Apartment, Repair, Roofing, etc.).
- Track active worker counts and default daily/overtime wage rates.
- Search and filter sites instantly.
- Create new work sites with custom icons and default pay rates.

### 2. Labor Directory
- Worker profiles with initial avatars, phone numbers, daily salary tags, and assigned site badges.
- **1-Tap Direct Phone Calling** via `Linking.openURL('tel:...')`.
- **Native Contacts Integration**: Import worker names and phone numbers directly from native device contacts via `expo-contacts`.
- Assign workers to specific work sites or unassigned pools.

### 3. Site Attendance & Overtime Tracker
- **Daily Summary Bar**: Real-time counter for Present (P), Absent (A), Half Day (HD), Overtime Hours (OT), and Total Calculated Daily Payout.
- **Date Selector**: Quickly switch dates to mark past or present attendance.
- **Grouped Site Accordion**: Expandable site cards showing assigned workers.
- **Status Toggles & OT Stepper**: Mark worker status with color-coded badges (`P` green, `A` red, `HD` yellow, `OFF` gray) and increment/decrement OT hours with real-time wage calculation.

### 4. Cashbook Ledger
- Financial overview cards: **Total Income**, **Total Expense**, and **Net Cash Balance**.
- Categorized transaction feed (`+` green income / `-` red expense) with date and site tags.
- Filter transactions by **All Entries**, **Income**, or **Expense**.

### 5. Settings & Demo Data
- Reset / Restore demo seed data for instant testing.
- Offline-first persistence via `@react-native-async-storage/async-storage` + Firestore support.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: Expo (SDK 57) + React Native 0.86
- **Routing**: Expo Router v57 (File-based routing under `src/app/`)
- **Styling**: NativeWind v4 + Tailwind CSS v3
- **Icons**: `@expo/vector-icons` (Ionicons)
- **Native APIs**: `expo-contacts`, `expo-linking`, `react-native-safe-area-context`
- **State Management**: React Context (`AppContext`) + Persistent `AsyncStorage`

---

## 📂 Project Structure

```text
super labour/
├── src/
│   ├── app/
│   │   ├── _layout.tsx           # Root layout with Stack navigator & AppContextProvider
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx       # Bottom Tabs layout (5 tabs)
│   │   │   ├── index.tsx         # Sites Tab (/ route)
│   │   │   ├── labors.tsx        # Labors Tab (/labors route)
│   │   │   ├── attendance.tsx    # Attendance Tab (/attendance route)
│   │   │   ├── cashbook.tsx      # Cashbook Tab (/cashbook route)
│   │   │   └── settings.tsx      # Settings Tab (/settings route)
│   │   ├── create-site.tsx       # Modal: Create Site (/create-site)
│   │   ├── add-labor.tsx         # Modal: Add Labor (/add-labor)
│   │   └── add-transaction.tsx   # Modal: Add Transaction (/add-transaction)
│   ├── context/
│   │   └── AppContext.tsx        # Global state provider
│   ├── services/
│   │   └── storage.ts            # Data storage & calculation engine
│   └── types/
│       └── index.ts              # TypeScript interfaces
├── index.ts                      # Expo Router entry point
├── global.css                    # Tailwind CSS directives
├── tailwind.config.js            # Tailwind configuration
├── metro.config.js               # Metro config with NativeWind
├── babel.config.js               # Babel preset & plugin config
├── package.json
└── app.json
```

---

## ⚡ Getting Started

### 1. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 2. Environment Variables (.env)
Copy the example environment file and add your Firebase credentials:
```bash
cp .env.example .env
```

### 3. Run Locally
Start the Expo development server:
```bash
npx expo start
```

### 3. Run on Android Emulator or Device
```bash
npx expo run:android
```

---

## 🧪 Type Checking

To run TypeScript verification across the entire project:
```bash
npx tsc --noEmit
```
