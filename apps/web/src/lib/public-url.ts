/**
 * DEMO SWITCH — set this back to `true` only while working on this machine.
 *
 * `true`: auth redirects and API calls stay on this machine.
 * `false` (demo deploy): use the public host. On Vercel the runtime sees an
 * internal localhost, so the public origin is x-forwarded-host, then
 * NEXT_PUBLIC_SITE_URL, then VERCEL_URL. The browser then calls /api/v1 on
 * that same host. Also set NEXT_PUBLIC_SITE_URL to the public demo URL and
 * do not put http://localhost:8000 in NEXT_PUBLIC_API_URL on Vercel.
 * Local requests still stay on localhost because they are not on Vercel.
 */
function localOnly(): boolean {
  return false;
}

function stripSlash(value: string): string {
  return value.replace(/\/$/, "");
}

export function isLocalHost(host: string): boolean {
  const hostname = host.trim().toLowerCase().replace(/:\d+$/, "");
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function publicOrigin(value: string | undefined): string | null {
  if (!value?.trim()) {
    return null;
  }
  try {
    const url = new URL(value.trim());
    if (isLocalHost(url.host)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

function deploymentOrigin(): string | null {
  const raw = process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) {
    return null;
  }
  return publicOrigin(raw.startsWith("http") ? raw : `https://${raw}`);
}

/** Injected by Vercel service bindings. Do not set this in the dashboard. */
function internalApiOrigin(): string | null {
  const raw = process.env.AUTEUR_API_INTERNAL_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    return new URL(raw.startsWith("http") ? raw : `https://${raw}`).origin;
  } catch {
    return stripSlash(raw);
  }
}

type RequestLike = {
  headers: { get(name: string): string | null };
  nextUrl: { origin: string; host: string };
};

function onVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

/** Browser-facing origin. With localOnly(), the request host is the only origin. */
export function requestOrigin(request: RequestLike): string {
  if (localOnly() || !onVercel()) {
    return request.nextUrl.origin;
  }
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost && !isLocalHost(forwardedHost)) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }
  if (!isLocalHost(request.nextUrl.host)) {
    return request.nextUrl.origin;
  }
  return publicOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? deploymentOrigin() ?? request.nextUrl.origin;
}

export function redirectTo(request: RequestLike, path: string): URL {
  return new URL(path, requestOrigin(request));
}

/**
 * Absolute or same-origin URL for an API path.
 * With localOnly() this is always NEXT_PUBLIC_API_URL (http://localhost:8000).
 * With localOnly() false, a localhost value is ignored on Vercel.
 */
export function apiUrl(path: string, host?: string | null): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const configuredPublic = publicOrigin(configured);
  const pageHost = host ?? (typeof window !== "undefined" ? window.location.host : null);

  if (localOnly() || !onVercel() || (pageHost && isLocalHost(pageHost))) {
    return `${stripSlash(configured || "http://localhost:8000")}${suffix}`;
  }
  if (typeof window !== "undefined") {
    return configuredPublic ? `${configuredPublic}${suffix}` : suffix;
  }
  const internal = internalApiOrigin();
  if (internal) {
    return `${internal}${suffix}`;
  }
  if (configuredPublic) {
    return `${configuredPublic}${suffix}`;
  }
  if (pageHost) {
    return `https://${pageHost}${suffix}`;
  }
  return `${deploymentOrigin() ?? publicOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:8000"}${suffix}`;
}
