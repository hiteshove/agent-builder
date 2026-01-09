/**
 * Cookie Utility Functions
 * Handles browser cookie operations
 */

export const TOKEN_COOKIE_NAME = "auth_token";
export const COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

/**
 * Set a cookie with optional max age
 */
export const setCookie = (
  name: string,
  value: string,
  maxAge?: number
): void => {
  if (typeof document === "undefined") return;
  const expires = maxAge ? `; max-age=${maxAge}` : "";
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}${expires}; path=/; SameSite=Strict`;
};

/**
 * Get a cookie value by name
 */
export const getCookie = (name: string): string | null => {
  if (typeof document === "undefined") return null;
  const nameEQ = `${name}=`;
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const c = cookie.trim();
    if (c.indexOf(nameEQ) === 0) {
      return decodeURIComponent(c.substring(nameEQ.length));
    }
  }
  return null;
};

/**
 * Delete a cookie by name
 */
export const deleteCookie = (name: string): void => {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};

/**
 * Set the authentication token cookie
 */
export const setAuthToken = (token: string | null): void => {
  if (token) {
    setCookie(TOKEN_COOKIE_NAME, token, COOKIE_MAX_AGE);
  } else {
    deleteCookie(TOKEN_COOKIE_NAME);
  }
};

/**
 * Get the authentication token from cookies
 */
export const getAuthToken = (): string | null => {
  return getCookie(TOKEN_COOKIE_NAME);
};

/**
 * Clear all authentication related cookies
 */
export const clearAuthCookies = (): void => {
  deleteCookie(TOKEN_COOKIE_NAME);
};
