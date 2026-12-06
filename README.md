# Azara

Azar-style random video match + friends (chat, photo, voice, video).

## Stack

- Expo Router + local Android (`expo-dev-client`, WebRTC)
- Convex (`eyzen-tech` / `azara`) — email/password + Google OAuth
- Bundle ID: `com.eyvazco.zing`
- P2P WebRTC signaling via Convex

## Dev

```powershell
npm install
npx convex dev
npx expo start --dev-client
```

## Manuel APK (EAS yok)

Hepsi proje icinde. APK sadece `output/` altina gider.

```powershell
npm run prebuild       # android yoksa
npm run apk:debug      # -> output\Azara-debug.apk
npm run apk:release    # -> output\Azara-release.apk
```

Telefona yukle; PC'de `npm start` (dev-client), ayni Wi-Fi.

## Google giriş

Firebase proje: `zing-80b51` (apps: Web / Android `com.eyvazco.zing` / iOS `com.eyvazco.zing`).

`AUTH_GOOGLE_ID` + `AUTH_GOOGLE_SECRET` + `EXPO_URL=zing://` Convex’e yazıldı.

**Tek manuel adım** — [Google Cloud → Credentials](https://console.cloud.google.com/apis/credentials?project=zing-80b51) içinde Web client’a Authorized redirect URI ekle:

`https://optimistic-partridge-307.convex.site/api/auth/callback/google`

Client ID: `727138504211-bhsa7orngtcirn7rlh13j93mbib51tjq.apps.googleusercontent.com`

## Notlar

- `newArchEnabled=false` + `arm64-v8a`; CMake `CMAKE_OBJECT_PATH_MAX` (Windows)
- Camera / mic / photos: `app.json` + `AndroidManifest`
- Convex: https://dashboard.convex.dev/t/eyzen-tech/azara
