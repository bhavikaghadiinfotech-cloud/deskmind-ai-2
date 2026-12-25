
import "server-only";

export function isValidAgentId(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export function normalizeOrigin(
  value: string
): string | null {
  try {
    const url = new URL(value.trim());

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    if (/[\s;,*'"]/.test(url.origin)) {
      return null;
    }

    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function isAllowedOrigin(
  origin: string,
  allowedDomains: string[]
): boolean {
  const normalizedOrigin = normalizeOrigin(origin);

  if (!normalizedOrigin) {
    return false;
  }

  return allowedDomains.some(
    (domain) =>
      normalizeOrigin(domain) === normalizedOrigin
  );
}

export function buildFrameAncestors(
  allowedDomains: unknown[]
): string {
  const origins = [
    ...new Set(
      allowedDomains
        .filter(
          (domain): domain is string =>
            typeof domain === "string"
        )
        .map(normalizeOrigin)
        .filter(
          (origin): origin is string =>
            origin !== null
        )
    ),
  ];

  if (origins.length === 0) {
    return "frame-ancestors 'none';";
  }

  return `frame-ancestors ${origins.join(" ")};`;
}
