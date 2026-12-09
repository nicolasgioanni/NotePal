// The addresses the docs show in examples: the app, its API and its MCP
// server.
//
// They are worked out from the environment when the site is built, not
// from each request, so that the docs pages are static: built once and
// served from the CDN. (Reading the request's host would make every page
// render on the server for every visitor.)

/**
 * The app's public origin:
 *  - APP_URL, when it is set;
 *  - on Vercel, the project's production domain (a variable Vercel sets
 *    for every build, previews included);
 *  - otherwise this machine, for development.
 */
const appUrl = () => {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  if (
    process.env.NODE_ENV === "production" &&
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  ) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return `http://localhost:${process.env.PORT || 3000}`;
};

export function docsUrls() {
  const app = appUrl();
  return {
    app,
    api: `${app}/api/v1`,
    mcp: `${app}/api/mcp`,
  };
}
