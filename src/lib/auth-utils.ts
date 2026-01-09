/**
 * Utilities for managing authentication state
 * Note: User data and workspaces are no longer cached in session storage
 * Only authentication tokens are managed for session persistence
 */

/**
 * Clear all authentication data from session storage
 * Note: This mainly clears any legacy data, as we no longer store user/workspace data
 */
export const clearAuthSession = (): void => {
  if (typeof window === 'undefined') return;
  
  // Clear any legacy session storage keys
  const legacyKeys = [
    'auth_user',
    'auth_workspaces', 
    'auth_current_workspace',
    'auth_last_refresh'
  ];
  
  legacyKeys.forEach(key => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Handle storage errors silently
    }
  });
};