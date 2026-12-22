// Responses that may include per-user data must never be cached by browsers,
// CDNs or proxies. Public catalogue data is cached separately in server code.
export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
};
