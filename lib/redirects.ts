const DEFAULT_REDIRECT = "/dashboard";

export function getSafeRedirect(next: string | null) {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return DEFAULT_REDIRECT;
  }
  return next;
}
