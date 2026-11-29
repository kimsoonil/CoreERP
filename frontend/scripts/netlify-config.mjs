export function redirectsFor(origin) {
  if (!origin) throw new Error("COREERP_API_ORIGIN must point to the deployed Java API");
  const url = new URL(origin);
  if (
    url.protocol !== "https:" || url.username || url.password ||
    url.pathname !== "/" || url.search || url.hash ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.hostname.endsWith(".localhost")
  ) throw new Error("COREERP_API_ORIGIN must be a public HTTPS origin without credentials or a path");
  // Keep browser session cookies and CSRF requests on the frontend origin.
  // API proxy must precede the SPA fallback, including on direct route reloads.
  return `/api/* ${url.origin}/api/:splat 200!\n/* /index.html 200\n`;
}
