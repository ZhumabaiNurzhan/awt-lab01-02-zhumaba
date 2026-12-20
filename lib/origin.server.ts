import "server-only";

export function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const configured = process.env.SITE_URL;
  if (!origin) return false;
  try {
    const expected = configured ?? (process.env.NODE_ENV === "production" ? "" : request.url);
    return Boolean(expected) && new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}
