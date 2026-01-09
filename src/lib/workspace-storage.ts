// Types for workspace storage
interface WorkspaceData {
  [key: string]: unknown;
  lastUpdated?: number;
}

interface UserPreferences {
  theme?: string;
  language?: string;
  sidebarCollapsed?: boolean;
  [key: string]: unknown;
}

interface NavigationHistoryItem {
  path: string;
  timestamp: number;
}

// Workspace data persistence utilities
export class WorkspaceStorage {
  private static WORKSPACE_KEY = 'workspace_data';
  private static LAST_WORKSPACE_KEY = 'last_workspace_id';
  private static USER_PREFERENCES_KEY = 'user_preferences';

  // Workspace data management
  static setWorkspaceData(workspaceId: string, data: WorkspaceData): void {
    if (typeof window === 'undefined') return;
    
    try {
      const workspaceData = this.getAllWorkspaceData();
      workspaceData[workspaceId] = {
        ...workspaceData[workspaceId],
        ...data,
        lastUpdated: typeof window !== 'undefined' ? Date.now() : 0,
      };
      
      localStorage.setItem(this.WORKSPACE_KEY, JSON.stringify(workspaceData));
      this.setLastWorkspaceId(workspaceId);
    } catch (error) {
      console.error('Failed to save workspace data:', error);
    }
  }

  static getWorkspaceData(workspaceId: string): WorkspaceData | null {
    if (typeof window === 'undefined') return null;
    
    try {
      const workspaceData = this.getAllWorkspaceData();
      return workspaceData[workspaceId] || null;
    } catch (error) {
      console.error('Failed to get workspace data:', error);
      return null;
    }
  }

  static getAllWorkspaceData(): Record<string, WorkspaceData> {
    if (typeof window === 'undefined') return {};
    
    try {
      const data = localStorage.getItem(this.WORKSPACE_KEY);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error('Failed to get all workspace data:', error);
      return {};
    }
  }

  static removeWorkspaceData(workspaceId: string): void {
    if (typeof window === 'undefined') return;
    
    try {
      const workspaceData = this.getAllWorkspaceData();
      delete workspaceData[workspaceId];
      localStorage.setItem(this.WORKSPACE_KEY, JSON.stringify(workspaceData));
    } catch (error) {
      console.error('Failed to remove workspace data:', error);
    }
  }

  // Last workspace management
  static setLastWorkspaceId(workspaceId: string): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.setItem(this.LAST_WORKSPACE_KEY, workspaceId);
    } catch (error) {
      console.error('Failed to save last workspace ID:', error);
    }
  }

  static getLastWorkspaceId(): string | null {
    if (typeof window === 'undefined') return null;
    
    try {
      return localStorage.getItem(this.LAST_WORKSPACE_KEY);
    } catch (error) {
      console.error('Failed to get last workspace ID:', error);
      return null;
    }
  }

  // User preferences management
  static setUserPreferences(preferences: UserPreferences): void {
    if (typeof window === 'undefined') return;
    
    try {
      const currentPrefs = this.getUserPreferences();
      const updatedPrefs = { ...currentPrefs, ...preferences };
      localStorage.setItem(this.USER_PREFERENCES_KEY, JSON.stringify(updatedPrefs));
    } catch (error) {
      console.error('Failed to save user preferences:', error);
    }
  }

  static getUserPreferences(): UserPreferences {
    if (typeof window === 'undefined') return {};
    
    try {
      const prefs = localStorage.getItem(this.USER_PREFERENCES_KEY);
      return prefs ? JSON.parse(prefs) : {};
    } catch (error) {
      console.error('Failed to get user preferences:', error);
      return {};
    }
  }

  // Clear all data (used on logout)
  static clearAll(): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.removeItem(this.WORKSPACE_KEY);
      localStorage.removeItem(this.LAST_WORKSPACE_KEY);
      localStorage.removeItem(this.USER_PREFERENCES_KEY);
    } catch (error) {
      console.error('Failed to clear workspace storage:', error);
    }
  }

  // Session storage for temporary data
  static setSessionData(key: string, data: unknown): void {
    if (typeof window === 'undefined') return;
    
    try {
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save session data:', error);
    }
  }

  static getSessionData(key: string): unknown {
    if (typeof window === 'undefined') return null;
    
    try {
      const data = sessionStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to get session data:', error);
      return null;
    }
  }

  static removeSessionData(key: string): void {
    if (typeof window === 'undefined') return;
    
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to remove session data:', error);
    }
  }

  // Workspace navigation history
  static addToNavigationHistory(workspaceId: string, path: string): void {
    if (typeof window === 'undefined') return;
    
    try {
      const historyKey = `nav_history_${workspaceId}`;
      const history = this.getSessionData(historyKey) as NavigationHistoryItem[] || [];
      
      // Remove duplicate and add to beginning
      const filteredHistory = history.filter((item: NavigationHistoryItem) => item.path !== path);
      const newHistory = [{ path, timestamp: Date.now() }, ...filteredHistory].slice(0, 10);
      
      this.setSessionData(historyKey, newHistory);
    } catch (error) {
      console.error('Failed to save navigation history:', error);
    }
  }

  static getNavigationHistory(workspaceId: string): NavigationHistoryItem[] {
    if (typeof window === 'undefined') return [];
    
    try {
      const historyKey = `nav_history_${workspaceId}`;
      return (this.getSessionData(historyKey) as NavigationHistoryItem[]) || [];
    } catch (error) {
      console.error('Failed to get navigation history:', error);
      return [];
    }
  }
}
