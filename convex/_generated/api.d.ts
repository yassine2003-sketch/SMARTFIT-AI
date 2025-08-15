/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as clerkMiddleware from "../clerkMiddleware.js";
import type * as http from "../http.js";
import type * as planProgress from "../planProgress.js";
import type * as plans from "../plans.js";
import type * as users from "../users.js";
import type * as workoutLogs from "../workoutLogs.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  clerkMiddleware: typeof clerkMiddleware;
  http: typeof http;
  planProgress: typeof planProgress;
  plans: typeof plans;
  users: typeof users;
  workoutLogs: typeof workoutLogs;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
