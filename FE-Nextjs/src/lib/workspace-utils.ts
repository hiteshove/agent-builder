// Utility functions for workspace name handling

/**
 * Converts workspace name to URL-safe format
 * @param name - The workspace name
 * @returns URL-safe workspace name
 */
export const workspaceNameToUrl = (name: string): string => {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
};

/**
 * Converts URL-safe workspace name back to display format (if needed)
 * Note: This is a simple implementation. In practice, you might want to store
 * the original name separately since URL conversion can lose information
 * @param urlName - The URL-safe workspace name
 * @returns Display-friendly workspace name
 */
export const urlToWorkspaceName = (urlName: string): string => {
  return urlName.replace(/-/g, ' ')
    .replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
};

// Type for a complete workspace
interface Workspace {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
}

/**
 * Finds a workspace by URL-safe name from a list of workspaces
 * @param workspaces - Array of workspaces
 * @param urlName - URL-safe workspace name to find
 * @returns The matching workspace or undefined
 */
export const findWorkspaceByUrl = (workspaces: Workspace[], urlName: string): Workspace | undefined => {
  return workspaces.find(ws => workspaceNameToUrl(ws.name) === urlName);
};

/**
 * Gets the URL for a workspace
 * @param workspace - The workspace object
 * @param path - Optional path to append (e.g., 'dashboard', 'agents')
 * @returns The full workspace URL path
 */
export const getWorkspaceUrl = (workspace: Workspace, path?: string): string => {
  const urlName = workspaceNameToUrl(workspace.name);
  const basePath = `/workspace/${urlName}`;
  return path ? `${basePath}/${path}` : basePath;
};