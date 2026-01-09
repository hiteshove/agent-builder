/**
 * JWT Token validation utilities
 */

interface JWTPayload {
  exp: number;
  iat: number;
  sub?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Decode JWT token without verification (for checking expiry)
 */
export const decodeJWT = (token: string): JWTPayload | null => {
  try {
    // Basic validation
    if (!token || typeof token !== 'string') {
      return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payload = parts[1];
    if (!payload) {
      return null;
    }

    // Add padding if needed
    const paddedPayload = payload + '='.repeat((4 - payload.length % 4) % 4);
    
    // More robust base64 decoding
    let decoded: string;
    try {
      decoded = atob(paddedPayload.replace(/-/g, '+').replace(/_/g, '/'));
    } catch (decodeError) {
      console.warn('Base64 decode failed:', decodeError);
      return null;
    }
    
    return JSON.parse(decoded);
  } catch (error) {
    console.warn('Failed to decode JWT token:', error);
    return null;
  }
};

/**
 * Check if JWT token is expired
 */
export const isTokenExpired = (token: string): boolean => {
  try {
    const payload = decodeJWT(token);
    if (!payload || !payload.exp) {
      return true;
    }

    // Add 5 minute buffer before expiry
    const bufferTime = 5 * 60; // 5 minutes in seconds
    const currentTime = Math.floor(Date.now() / 1000);
    
    return payload.exp <= currentTime + bufferTime;
  } catch (error) {
    console.warn('Error checking token expiry:', error);
    return true; // Consider expired if we can't validate
  }
};

/**
 * Check if token is valid (exists and not expired)
 */
export const isTokenValid = (token: string | null): boolean => {
  if (!token) {
    return false;
  }

  try {
    return !isTokenExpired(token);
  } catch (error) {
    console.warn('Token validation failed:', error);
    return false;
  }
};

/**
 * Get token expiry time in milliseconds
 */
export const getTokenExpiry = (token: string): number | null => {
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return null;
  }

  return payload.exp * 1000; // Convert to milliseconds
};

/**
 * Get remaining time before token expires (in seconds)
 */
export const getTokenTimeToExpiry = (token: string): number | null => {
  const expiry = getTokenExpiry(token);
  if (!expiry) {
    return null;
  }

  const currentTime = Date.now();
  const timeRemaining = Math.floor((expiry - currentTime) / 1000);
  
  return Math.max(0, timeRemaining);
};