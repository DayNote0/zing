/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as appSettings from "../appSettings.js";
import type * as auth from "../auth.js";
import type * as calls from "../calls.js";
import type * as coins from "../coins.js";
import type * as friends from "../friends.js";
import type * as http from "../http.js";
import type * as lib from "../lib.js";
import type * as match from "../match.js";
import type * as messages from "../messages.js";
import type * as notifications from "../notifications.js";
import type * as profiles from "../profiles.js";
import type * as seedBots from "../seedBots.js";
import type * as websiteAdmin from "../websiteAdmin.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  appSettings: typeof appSettings;
  auth: typeof auth;
  calls: typeof calls;
  coins: typeof coins;
  friends: typeof friends;
  http: typeof http;
  lib: typeof lib;
  match: typeof match;
  messages: typeof messages;
  notifications: typeof notifications;
  profiles: typeof profiles;
  seedBots: typeof seedBots;
  websiteAdmin: typeof websiteAdmin;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
