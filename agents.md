# Super Labour - AI Agent Architecture & Implementation Reference

This document outlines the complete architecture, file structure, database schema, and implemented business logic for **Super Labour** built with **Expo (React Native)**, **Expo Router v3+**, **NativeWind v4**, and **AsyncStorage / Firestore**.

---

## 1. Directory & File Hierarchy (`src/app/`)

The application uses **Expo Router** file-based navigation located in `src/app/`:

```text
super labour/
├── src/
│   ├── app/
│   │   ├── _layout.tsx           # Root Stack layout with AppContextProvider & dark header
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx       # Bottom Tabs layout with 5 tabs and safe-area insets
│   │   │   ├── index.tsx         # Sites Tab (/ route)
│   │   │   ├── labors.tsx        # Labors Tab (/labors route)
│   │   │   ├── attendance.tsx    # Attendance Tab (/attendance route)
│   │   │   ├── cashbook.tsx      # Cashbook Tab (/cashbook route)
│   │   │   └── settings.tsx      # Settings Tab (/settings route)
│   │   ├── create-site.tsx       # Modal route (/create-site)
│   │   ├── add-labor.tsx         # Modal route (/add-labor)
│   │   └── add-transaction.tsx   # Modal route (/add-transaction)
│   ├── context/
│   │   └── AppContext.tsx        # Global reactive state provider
│   ├── services/
│   │   └── storage.ts            # Persistent storage service & wage calculation engine
│   └── types/
│       └── index.ts              # TypeScript interface definitions (Site, Labor, Attendance, Transaction)
├── index.ts                      # App entry point (imports 'expo-router/entry')
├── global.css                    # Tailwind CSS directives (@tailwind base; components; utilities;)
├── tailwind.config.js            # Tailwind config with nativewind/preset
├── metro.config.js               # Metro config wrapped with withNativeWind
├── babel.config.js               # Babel config with babel-preset-expo and nativewind/babel
├── nativewind-env.d.ts           # NativeWind & CSS module TypeScript declarations
├── package.json                  # Package dependencies & "main": "expo-router/entry"
└── app.json                      # Expo config with scheme: "superlabour"
```

---

## 2. Database Schema (Firestore / Local Storage)

### `Site` Model
- `id`: string
- `name`: string
- `iconName`: string (`'business-outline'`, `'home-outline'`, `'hammer-outline'`, etc.)
- `defaultDailySalary`: number
- `defaultOvertimeRate`: number
- `createdAt`: string (ISO 8601)

### `Labor` Model
- `id`: string
- `name`: string
- `phone`: string
- `dailySalary`: number
- `overtimeRate`: number
- `upiId`: string (optional)
- `siteId`: string | null
- `createdAt`: string (ISO 8601)

### `Attendance` Model
- `id`: string (`att-YYYY-MM-DD-laborId`)
- `date`: string (`YYYY-MM-DD`)
- `laborId`: string
- `siteId`: string
- `status`: `'PRESENT'` | `'ABSENT'` | `'HALF_DAY'` | `'OFF'`
- `overtimeHours`: number
- `calculatedPay`: number

### `Transaction` Model
- `id`: string
- `siteId`: string | null
- `title`: string
- `amount`: number
- `type`: `'INCOME'` | `'EXPENSE'`
- `date`: string (`YYYY-MM-DD`)
- `createdAt`: string (ISO 8601)

---

## 3. Core Business Logic & Calculations

### A. Attendance & Wage Calculation
- **Base Pay**:
  - `status == 'PRESENT'`: `basePay = labor.dailySalary`
  - `status == 'HALF_DAY'`: `basePay = labor.dailySalary / 2`
  - `status == 'ABSENT'` or `'OFF'`: `basePay = 0`
- **Overtime Pay**: `otPay = labor.overtimeRate * attendance.overtimeHours`
- **Total Pay for Day**: `calculatedPay = basePay + otPay`

### B. Cashbook Ledgers
- **Total Income**: `SUM(amount WHERE type == 'INCOME')`
- **Total Expense**: `SUM(amount WHERE type == 'EXPENSE')`
- **Net Balance**: `Total Income - Total Expense`

---

## 4. Design & Styling System (NativeWind v4)

- **Header Bar Background**: `#111328` (Dark Navy Blue)
- **Screen Background**: `#F6F7FA` (Off-white / Slate 50)
- **Tab Bar / FAB Color**: `#111328` with `#38BDF8` (Sky 400) active tab accent
- **Attendance Status Badges**:
  - Present (**P**): `#D1E7DD` light green background with `#0F5132` dark green text
  - Absent (**A**): `#F8D7DA` light red background with `#842029` dark red text
  - Half Day (**HD**): `#FFF3CD` light yellow background with `#664D03` dark yellow text
  - Off (**OFF**): Light gray badge
- **Cashbook Ledger Colors**:
  - Income Amount: `#198754` (Emerald green)
  - Expense Amount: `#DC3545` (Rose red)

---

## 5. Key Integrations

- **Native Contacts Integration**: Uses `expo-contacts` in `src/app/add-labor.tsx` via the **From Contacts** button to import worker contact details directly from native device contacts.
- **Phone Calls**: Integrates `Linking.openURL('tel:' + phone)` in `src/app/(tabs)/labors.tsx` for 1-tap phone calls.
- **Safe Area Insets**: Uses `useSafeAreaInsets()` in `src/app/(tabs)/_layout.tsx` for Android gesture bar and device system navigation compatibility.