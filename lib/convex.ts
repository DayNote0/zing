import { ConvexReactClient } from 'convex/react';

const url = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!url) {
  throw new Error('EXPO_PUBLIC_CONVEX_URL is missing. Run convex deployment create / convex dev.');
}

export const convex = new ConvexReactClient(url);
