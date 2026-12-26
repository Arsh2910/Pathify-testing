const normalizeOrigin = (value: string): string | undefined => {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
};

export const getAllowedOrigins = (
  env: NodeJS.ProcessEnv = process.env,
): Set<string> => {
  const configured = [env.CLIENT_URL, ...(env.CORS_ORIGINS || "").split(",")];
  const origins = configured
    .filter((origin): origin is string => Boolean(origin?.trim()))
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin));

  if (env.NODE_ENV === "development" || env.NODE_ENV === "test") {
    origins.push("http://localhost:5173");
  }

  return new Set(origins);
};

export const isAllowedOrigin = (
  origin: string | undefined,
  allowedOrigins: Set<string>,
): boolean => !origin || allowedOrigins.has(origin);
