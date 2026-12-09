# TableCheck — Live Cafe & Date Wingman

A hybrid React Native (Expo) + Supabase app that combines **Social Cafe Discovery** with **Personal Safety & Vetting**:

1. **QR / 100m Geofenced Cafe Check-In** ([CafeHubScreen.tsx](src/screens/CafeHubScreen.tsx))
   - Check in via table QR slug (`TC-KP3-BEAN`, `TC-KP2-WAVE`, `TC-CP-VELVET`) or 100m PostGIS geofence.
   - Phone numbers are never shared; exact table labels stay masked until a Table Invite (`Chat`, `Co-work`, `Quick Table Game`) is mutually accepted.
   - Includes a built-in **Quick Table Game** (Tic-Tac-Toe icebreaker) once matched.

2. **On-Device Auto-Redact "Gut-Check" Share** ([GutCheckScreen.tsx](src/screens/GutCheckScreen.tsx), [redactionEngine.ts](src/services/redactionEngine.ts))
   - Detects & masks phone numbers, `@handles`, emails, names, and faces locally on-device before anything is shared.
   - Send to **3 Trusted Friends** or an **Anonymous Peer Room** for real-time Green / Yellow / Red Flag voting and annotations.

3. **Covert "Cafe Exit" Signal** ([WingmanExitScreen.tsx](src/screens/WingmanExitScreen.tsx), [StealthExitBar.tsx](src/components/StealthExitBar.tsx), [FakeUrgentCallOverlay.tsx](src/components/FakeUrgentCallOverlay.tsx))
   - Trigger via double-tapping the subtle top espresso widget or entering the `Vol- → Vol- → Vol+` pattern.
   - Launches a realistic **Urgent Fake Call** (with live timer & natural exit script) or dispatches a **Same-Cafe Wingman Ping** to nearby verified visitors.

4. **Auto-Expiry Privacy Architecture** ([001_init_tablecheck.sql](supabase/migrations/001_init_tablecheck.sql))
   - `pg_cron` purges cafe check-ins every **4 hours**, gut-check screenshots/votes every **24 hours**, and exit signals every **1 hour**.

## Quick Start (Local Interactive Demo Mode)

```bash
cd tablecheck
npm run web      # Preview in browser
# or
npm start        # Scan QR with Expo Go on iOS / Android
```

## Connecting Live Supabase (PostGIS + Realtime + pg_cron)

1. Create a Supabase project and run:
   - `supabase/migrations/001_init_tablecheck.sql`
   - `supabase/seed.sql`
2. Copy `.env.example` to `.env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
3. Restart Expo (`npx expo start -c`). The top bar badge automatically switches from `DEMO MODE` to `SUPABASE LIVE`.
