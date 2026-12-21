# ⚡ WebPulse

> **Turn any website into an isolated, lightweight, native-feel mobile app.**

WebPulse is a privacy-first web app container built with **React Native 0.88** and **Expo SDK 58**. It gives you the freedom to run your favorite web applications (ChatGPT, Claude, GitHub, Reddit, Notion, X, YouTube, etc.) with native mobile ergonomics, ad/tracker shielding, smart dark mode, desktop user-agent switching, and sandboxed storage isolation.

---

## ✨ Features

- **🌐 Smart Site Inspector**: Paste any URL to auto-extract page title, brand theme colors, and high-resolution icons (with fallback to Google S2 favicon service).
- **🚀 18+ One-Tap Presets**: Instant curated setup for popular services:
  - *AI & Dev*: ChatGPT, Claude, GitHub, Linear, Figma, Hacker News
  - *Social*: X (Twitter), Reddit, Bluesky, Threads
  - *Media & Chat*: YouTube, Twitch, Spotify, Discord, Telegram
  - *Productivity*: Notion, Wikipedia, Google Keep
- **🛡️ Shield (Ad & Tracker Blocker)**:
  - **Network Request Blocker**: Blocks 30+ major ad and tracking domains in real time before connections initiate (`doubleclick`, `googlesyndication`, `adnxs`, `criteo`, `hotjar`, etc.).
  - **Cosmetic DOM Hider**: Injected script with `MutationObserver` to automatically suppress banner overlays, ad containers, and sponsored elements.
  - **Live Block Counter**: Real-time HUD showing intercepted ads and trackers.
- **🌙 Smart Force Dark Mode**:
  - Inverts page background and text while intelligently preserving images, videos, SVGs, and canvas elements without discoloration.
- **💻 Desktop Mode Switcher**:
  - 1-tap toggle between Mobile Chrome and macOS Desktop Safari user-agents for responsive sites that hide features on mobile.
- **🔒 Sandboxing & Privacy**:
  - Optional Incognito mode per app (no persistent cache or cookies).
  - 1-tap site cache & cookie clearing from the app context sheet.
- **📱 Native Mobile Experience**:
  - Hardware Android Back button navigation (`goBack()` inside webview or exit if at root).
  - Native pull-to-refresh toggle.
  - Immersive edge-to-edge layout with auto-hiding navigation drawer.
  - Haptic feedback on interactions (`expo-haptics`).
- **🎨 4 Sleek Themes**: Midnight, Dark, Cyberpunk, and Light with dynamic accent palette customization.
- **📦 Backup & Portability**:
  - 1-tap JSON export and import to back up and restore your full web app library.
- **🔗 Deep Linking**:
  - Open any URL directly into WebPulse via `webpulse://open?url=https://example.com`.

---

## 🛠️ Tech Stack

- **Framework**: React Native `0.88.1` + Expo SDK `~58.0.21`
- **Language**: TypeScript `6.0.3` (Strict mode, 100% type-safe)
- **Container**: `react-native-webview 14.0.1`
- **State & Storage**: `@react-native-async-storage/async-storage 2.2.0`
- **System Utilities**: `expo-clipboard`, `expo-haptics`, `expo-keep-awake`, `react-native-safe-area-context`

---

## 📁 Architecture & Code Organization

```
webpulse/
├── assets/                  # App icon, adaptive icon, splash screen
├── src/
│   ├── types/
│   │   └── webapp.ts        # WebApp, AppSettings, SiteMetadata interfaces
│   ├── constants/
│   │   ├── theme.ts         # Midnight, Dark, Cyberpunk, Light palettes
│   │   └── presets.ts       # 18+ curated presets with themes & categories
│   ├── services/
│   │   ├── StorageService.ts # AsyncStorage CRUD, import/export backup
│   │   ├── MetadataService.ts# URL normalizer & live HTML metadata parser
│   │   └── ShieldService.ts  # Ad blocking rules, CSS dark mode, UA strings
│   ├── context/
│   │   └── ThemeContext.tsx # Global theme provider & hooks
│   ├── components/
│   │   ├── Header.tsx       # Search, category filter, view switcher
│   │   ├── WebAppCard.tsx   # Grid & List card views with status badges
│   │   ├── AddWebAppModal.tsx# URL inspect & custom app builder
│   │   ├── PresetsModal.tsx # 1-tap preset catalog
│   │   ├── SettingsModal.tsx# Theme picker, defaults, JSON backup/restore
│   │   └── WebAppActionModal.tsx# Context sheet (Pin, Edit, Clear cache, Delete)
│   └── screens/
│       ├── HomeScreen.tsx   # Library dashboard with search & filtering
│       └── WebRunnerScreen.tsx # Sandboxed WebView runner with HUD controls
├── App.tsx                  # Root navigation & app lifecycle
├── app.json                 # Expo config & Android intent filters
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js `18+` or `20+`
- Expo CLI (`npx expo`)
- Android Studio / Android Device with USB Debugging (for Android builds)

### Installation

```bash
cd webpulse
npm install
```

### Running Locally

```bash
# Start Expo development server
npx expo start

# Run on Android emulator / connected USB device
npx expo run:android
```

### Type Checking

```bash
npx tsc --noEmit
```

---

## 📄 License

MIT © [Emmanouil Athanasopoulos](https://github.com/athanasso)

