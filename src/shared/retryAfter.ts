import type { NormalizedApiError } from "../types/commonTypes";

/** `details.retryAfterSeconds` of a 429, when the backend sent a sane one. */
export const retryAfterSeconds = (error: NormalizedApiError): number | null => {
  const details = error.details;
  if (typeof details !== "object" || details === null) return null;
  const value = (details as { retryAfterSeconds?: unknown }).retryAfterSeconds;
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
};
