# Azara

Azar-style random video match + friends chat (message, photo, voice, video).

## Stack

- Expo Router (development build for WebRTC)
- Convex (`eyzen-tech` / `azara`)
- Email + password auth
- P2P WebRTC signaling via Convex

## Setup

```bash
npm install
npx convex dev
npx expo start
```

Video/voice needs a native WebRTC build later (not Expo Go). Auth, match queue, friends, chat and photos work with:

```bash
npx expo start
```

Dashboard: https://dashboard.convex.dev/t/eyzen-tech/azara
