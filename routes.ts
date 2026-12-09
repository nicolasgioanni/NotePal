/**
 * An array of routes that are accessible to the public
 * These routes do not require authentication
 * @type {string[]}
 */
export const publicRoutes = ["/", "/demo", "/ideas"];

/**
 * Prefixes of public routes. Everything under them is open to everyone,
 * signed in or not: /p/{slug} is a note, deck or quiz published to the web.
 * @type {string[]}
 */
export const publicRoutePrefixes = ["/p/"];

/**
 * Routes the session logic never touches: the docs, and routes that
 * authenticate each request themselves (the REST API with an API key, the
 * MCP server with a key or an OAuth token, and the OAuth endpoints that
 * issue those tokens). They are never redirected to the login page.
 * @type {string[]}
 */
export const openRoutePrefixes = [
  "/docs",
  "/api/docs",
  "/api/v1",
  "/api/mcp",
  "/api/oauth",
  "/.well-known",
];

/**
 * An array of routes that are used for authentication
 * These routes will redirect logged in users to the dashboard
 * @type {string[]}
 */
export const authRoutes = ["/login", "/verify-email"];

/**
 * The prefix for api authentication routes
 * Routes that start with this prefix are used for API authentication purposes
 * @type {string}
 */
export const apiAuthPrefix = "/api/auth";

/**
 * An array of routes that are used for onboarding
 * @type {string[]}
 */
export const onboardingRoutes = ["/onboarding"];

/**
 * The default route to redirect to after logging in
 * @type {string}
 */
export const DEFAULT_LOGIN_REDIRECT = "/dashboard";
