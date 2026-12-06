# Azara

Azar-style random video match + friends (chat, photo, voice, video).

## Stack

- Expo Router + local Android / iOS (`expo-dev-client`, WebRTC)
- Convex (`eyzen-tech` / `azara`) — email/password + Google OAuth
- Bundle ID: `com.eyvazco.zing`
- P2P WebRTC signaling via Convex

## Dev

```bash
npm install
npx convex dev
npx expo start --dev-client
```

## Manuel APK (EAS yok)

Hepsi proje icinde. APK sadece `output/` altina gider.

```powershell
npm run prebuild:android   # android yoksa (veya: npm run prebuild)
npm run apk:debug          # -> output\Azara-debug.apk
npm run apk:release        # -> output\Azara-release.apk
```

Telefona yukle; PC'de `npm start` (dev-client), ayni Wi-Fi.

## Manuel iOS (EAS yok)

EAS yok. Native `ios/` lokal prebuild ile olusur; yayin Xcode Archive / App Store Connect uzerinden.

### 1. Prebuild

```bash
npm run prebuild:ios   # -> ios/ + CocoaPods
```

### 2. Xcode signing (eyzentech.info)

1. `open ios/Zing.xcworkspace` (veya Finder'dan workspace'i ac)
2. Target **Zing** → Signing & Capabilities
3. Team: **eyzentech.info** Apple Developer hesabi
4. Automatically manage signing
5. Bundle ID: `com.eyvazco.zing` (App Store Connect'te uygulama yoksa olustur)

### 3. Archive ve yukle

**Xcode UI:**

1. Scheme: **Zing**, destination: **Any iOS Device**
2. Product → Archive
3. Organizer → Distribute App → App Store Connect → Upload

**CLI (opsiyonel):**

```bash
# Team ID'yi Apple Developer / Xcode'dan al, sonra:
DEVELOPMENT_TEAM=XXXXXXXXXX npm run ios:archive
# -> output/Zing.xcarchive + output/ios/*.ipa
```

Dev: Xcode **Debug** icin Metro gerekli (`npx expo start --dev-client`). Metro’suz denemek icin scheme **Release**.

## Google giriş

Firebase proje: `zing-80b51` (apps: Web / Android `com.eyvazco.zing` / iOS `com.eyvazco.zing`).

`AUTH_GOOGLE_ID` + `AUTH_GOOGLE_SECRET` + `EXPO_URL=zing://` Convex’e yazıldı.

**Tek manuel adım** — [Google Cloud → Credentials](https://console.cloud.google.com/apis/credentials?project=zing-80b51) içinde Web client’a Authorized redirect URI ekle:

`https://optimistic-partridge-307.convex.site/api/auth/callback/google`

Client ID: `727138504211-bhsa7orngtcirn7rlh13j93mbib51tjq.apps.googleusercontent.com`

## Notlar

- `newArchEnabled=false` + `arm64-v8a`; CMake `CMAKE_OBJECT_PATH_MAX` (Windows)
- Camera / mic / photos: `app.json` + `AndroidManifest` / iOS Info.plist
- iOS: `buildNumber`, `ITSAppUsesNonExemptEncryption`, `UIBackgroundModes: audio`
- Xcode 26.2+: `expo-modules-jsi` Swift data-race fix via `patches/` (`patch-package`)
- Convex: https://dashboard.convex.dev/t/eyzen-tech/azara
