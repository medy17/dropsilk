/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as contact from "../contact.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as lib_counters from "../lib/counters.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_log from "../lib/log.js";
import type * as lib_network from "../lib/network.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_rooms from "../lib/rooms.js";
import type * as lib_sessions from "../lib/sessions.js";
import type * as network from "../network.js";
import type * as previews from "../previews.js";
import type * as protocol from "../protocol.js";
import type * as rooms from "../rooms.js";
import type * as sessions from "../sessions.js";
import type * as signals from "../signals.js";
import type * as status from "../status.js";
import type * as turn from "../turn.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  contact: typeof contact;
  crons: typeof crons;
  http: typeof http;
  "lib/counters": typeof lib_counters;
  "lib/errors": typeof lib_errors;
  "lib/log": typeof lib_log;
  "lib/network": typeof lib_network;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/rooms": typeof lib_rooms;
  "lib/sessions": typeof lib_sessions;
  network: typeof network;
  previews: typeof previews;
  protocol: typeof protocol;
  rooms: typeof rooms;
  sessions: typeof sessions;
  signals: typeof signals;
  status: typeof status;
  turn: typeof turn;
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

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
