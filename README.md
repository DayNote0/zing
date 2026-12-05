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

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth client (**Web application**)
2. Authorized redirect URI:
   `https://optimistic-partridge-307.convex.site/api/auth/callback/google`
3. Convex env:

```powershell
npx convex env set AUTH_GOOGLE_ID "<client-id>"
npx convex env set AUTH_GOOGLE_SECRET "<client-secret>"
```

`EXPO_URL` zaten `zing://` olarak ayarlı.

## Notlar

- `newArchEnabled=false` + `arm64-v8a`; CMake `CMAKE_OBJECT_PATH_MAX` (Windows)
- Camera / mic / photos: `app.json` + `AndroidManifest`
- Convex: https://dashboard.convex.dev/t/eyzen-tech/azara
