/**
 * Where the API lives.
 *
 * In production this is '/api', and vercel.json proxies that path through to
 * Render. The requests are then same-origin as far as the browser is
 * concerned, which is what keeps the session cookie working — browsers are
 * increasingly strict about cookies sent to a third-party domain.
 *
 * In development it falls back to the local server.
 */
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';