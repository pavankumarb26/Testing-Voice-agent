# OmniDimension Dispatch Call App (iOS, Android & Web)

A cross-platform **iPhone, Android, and Web** dashboard for OmniDimension's `POST /calls/dispatch` endpoint, backed by a secure Node/Express server-side API proxy so your `OMNIDIM_API_KEY` is never exposed in client or browser code.

## Setup

1. Copy `.env.example` to `.env` and add your OmniDimension API key:

```env
OMNIDIM_API_KEY=your_actual_omnidimension_key
OMNIDIM_BASE_URL=https://omnidim.io/api/v1
PORT=3001
EXPO_PUBLIC_API_URL=http://localhost:3001
```

> **Physical iPhone / Android device note:** When testing on a physical phone via Expo Go, set `EXPO_PUBLIC_API_URL` in `.env` to your computer's local LAN IP (for example `http://192.168.1.50:3001`) so the phone can reach your local proxy server.

2. Install dependencies:

```bash
npm install
```

## Running the App

- **Web + Proxy Server (dev):** `npm run dev:web`
- **iOS / Android + Proxy Server (dev):** `npm run dev` (then press `i` for iOS Simulator, `a` for Android Emulator, or scan the QR code in Expo Go)
- **Production Web Build + Single-Origin Proxy:**
  ```bash
  npm run build:web
  npm run server
  ```
  Then open `http://localhost:3001`.

## Verification

```bash
npm run typecheck
npm test
```
