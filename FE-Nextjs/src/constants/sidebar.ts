export interface SidebarItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  iconAlt: string;
}

export const SIDEBAR_ITEMS: SidebarItem[] = [
  {
    id: 'dashboard',
    label: 'Home',
    path: 'dashboard',
    icon: '/home.svg',
    iconAlt: 'Home'
  },
  {
    id: 'discover',
    label: 'Discover Temples',
    path: 'discover',
    icon: '/globe.svg',
    iconAlt: 'Globe'
  },
  {
    id: 'knowledge-base',
    label: 'Knowledge Base',
    path: 'knowledge-base',
    icon: '/folder-icon.svg',
    iconAlt: 'Folder'
  },
  {
    id: 'agents',
    label: 'My Agents',
    path: 'agents',
    icon: '/cpu-chip.svg',
    iconAlt: 'Cpu Chip'
  }
];

// CSS classes for different states
export const SIDEBAR_STYLES = {
  active: 'p-3 bg-indigo-50 rounded-lg flex items-center gap-3 transition-all hover:bg-indigo-100',
  inactive: 'p-3 rounded-lg flex items-center gap-3 hover:bg-gray-50 transition-all',
  activeText: 'text-indigo-600 text-sm font-medium',
  inactiveText: 'text-slate-600 text-sm font-normal'
} as const;