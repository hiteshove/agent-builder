// Theme configuration file - single source of truth for all theme tokens
// Add new themes by adding a new entry to the themes object

export type ThemeMode = 'light' | 'dark' | 'aurora';

export interface ThemeTokens {
  // Background colors
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  bgSidebar: string;
  bgCard: string;
  bgCardHover: string;
  bgInput: string;
  bgSurfaceVariant: string;
  bgOverlay: string;

  // Text colors
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  // Border colors
  borderPrimary: string;
  borderSecondary: string;
  borderFocus: string;

  // Accent colors
  accentPrimary: string;
  accentPrimaryHover: string;
  accentSecondary: string;

  // Status colors
  success: string;
  warning: string;
  error: string;
  info: string;

  // Special effects
  shadowColor: string;
  glowColor: string;

  // Sidebar specific
  sidebarBg: string;
  sidebarText: string;
  sidebarTextMuted: string;
  sidebarHover: string;
  sidebarActive: string;

  // Code block
  bgCodeBlock: string;
  textCode: string;
}

// Light theme - clean and minimal
const lightTheme: ThemeTokens = {
  bgPrimary: '#FCFCFC',
  bgSecondary: '#FFFFFF',
  bgTertiary: '#F4F4F5',
  bgSidebar: '#0D0D15',
  bgCard: '#FFFFFF',
  bgCardHover: '#FAFAFA',
  bgInput: '#FFFFFF',
  bgSurfaceVariant: '#f1f4f9',
  bgOverlay: 'rgba(0, 0, 0, 0.5)',

  textPrimary: '#18181B',
  textSecondary: '#3F3F46',
  textMuted: '#71717A',
  textInverse: '#FFFFFF',

  borderPrimary: '#E4E4E7',
  borderSecondary: '#F4F4F5',
  borderFocus: 'rgba(0, 0, 0, 0.1)',

  accentPrimary: '#18181B',
  accentPrimaryHover: '#27272A',
  accentSecondary: '#3B82F6',

  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  shadowColor: 'rgba(0, 0, 0, 0.1)',
  glowColor: 'rgba(59, 130, 246, 0.2)',

  sidebarBg: '#0D0D15',
  sidebarText: '#FFFFFF',
  sidebarTextMuted: '#71717A',
  sidebarHover: 'rgba(255, 255, 255, 0.1)',
  sidebarActive: 'rgba(255, 255, 255, 0.1)',

  bgCodeBlock: '#0D0D15',
  textCode: '#D4D4D8',
};

// Dark theme - sleek and modern
const darkTheme: ThemeTokens = {
  bgPrimary: '#09090B',
  bgSecondary: '#18181B',
  bgTertiary: '#27272A',
  bgSidebar: '#09090B',
  bgCard: '#18181B',
  bgCardHover: '#27272A',
  bgInput: '#27272A',
  bgSurfaceVariant: '#18181B',
  bgOverlay: 'rgba(0, 0, 0, 0.7)',

  textPrimary: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textInverse: '#18181B',

  borderPrimary: '#27272A',
  borderSecondary: '#3F3F46',
  borderFocus: 'rgba(255, 255, 255, 0.1)',

  accentPrimary: '#FAFAFA',
  accentPrimaryHover: '#E4E4E7',
  accentSecondary: '#3B82F6',

  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  shadowColor: 'rgba(0, 0, 0, 0.5)',
  glowColor: 'rgba(59, 130, 246, 0.3)',

  sidebarBg: '#09090B',
  sidebarText: '#FAFAFA',
  sidebarTextMuted: '#71717A',
  sidebarHover: 'rgba(255, 255, 255, 0.05)',
  sidebarActive: 'rgba(255, 255, 255, 0.1)',

  bgCodeBlock: '#09090B',
  textCode: '#A1A1AA',
};

// Aurora theme - vibrant with gradient accents
const auroraTheme: ThemeTokens = {
  bgPrimary: '#0F0F1A',
  bgSecondary: '#1A1A2E',
  bgTertiary: '#252540',
  bgSidebar: '#0A0A12',
  bgCard: '#1A1A2E',
  bgCardHover: '#252540',
  bgInput: '#252540',
  bgSurfaceVariant: '#1A1A2E',
  bgOverlay: 'rgba(10, 10, 18, 0.8)',

  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textInverse: '#0F0F1A',

  borderPrimary: 'rgba(139, 92, 246, 0.2)',
  borderSecondary: 'rgba(139, 92, 246, 0.1)',
  borderFocus: 'rgba(139, 92, 246, 0.4)',

  accentPrimary: '#8B5CF6',
  accentPrimaryHover: '#A78BFA',
  accentSecondary: '#EC4899',

  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#8B5CF6',

  shadowColor: 'rgba(139, 92, 246, 0.2)',
  glowColor: 'rgba(139, 92, 246, 0.4)',

  sidebarBg: '#0A0A12',
  sidebarText: '#F8FAFC',
  sidebarTextMuted: '#94A3B8',
  sidebarHover: 'rgba(139, 92, 246, 0.1)',
  sidebarActive: 'rgba(139, 92, 246, 0.2)',

  bgCodeBlock: '#0A0A14',
  textCode: '#CBD5E1',
};

// All themes - add new themes here
export const themes: Record<ThemeMode, ThemeTokens> = {
  light: lightTheme,
  dark: darkTheme,
  aurora: auroraTheme,
};

// Generate CSS variables from theme tokens
export function generateCSSVariables(theme: ThemeTokens): Record<string, string> {
  return {
    '--bg-primary': theme.bgPrimary,
    '--bg-secondary': theme.bgSecondary,
    '--bg-tertiary': theme.bgTertiary,
    '--bg-sidebar': theme.bgSidebar,
    '--bg-card': theme.bgCard,
    '--bg-card-hover': theme.bgCardHover,
    '--bg-input': theme.bgInput,
    '--bg-surface-variant': theme.bgSurfaceVariant,
    '--bg-overlay': theme.bgOverlay,

    '--text-primary': theme.textPrimary,
    '--text-secondary': theme.textSecondary,
    '--text-muted': theme.textMuted,
    '--text-inverse': theme.textInverse,

    '--border-primary': theme.borderPrimary,
    '--border-secondary': theme.borderSecondary,
    '--border-focus': theme.borderFocus,

    '--accent-primary': theme.accentPrimary,
    '--accent-primary-hover': theme.accentPrimaryHover,
    '--accent-secondary': theme.accentSecondary,

    '--color-success': theme.success,
    '--color-warning': theme.warning,
    '--color-error': theme.error,
    '--color-info': theme.info,

    '--shadow-color': theme.shadowColor,
    '--glow-color': theme.glowColor,

    '--sidebar-bg': theme.sidebarBg,
    '--sidebar-text': theme.sidebarText,
    '--sidebar-text-muted': theme.sidebarTextMuted,
    '--sidebar-hover': theme.sidebarHover,
    '--sidebar-active': theme.sidebarActive,

    '--bg-code-block': theme.bgCodeBlock,
    '--text-code': theme.textCode,
  };
}

// Apply theme to document
export function applyTheme(themeMode: ThemeMode): void {
  if (typeof window === 'undefined') return;

  const theme = themes[themeMode];
  const cssVars = generateCSSVariables(theme);
  const root = document.documentElement;

  Object.entries(cssVars).forEach(([property, value]) => {
    root.style.setProperty(property, value);
  });

  // Also set data attribute for conditional styling
  root.setAttribute('data-theme', themeMode);
}

// Apply compact mode
export function applyCompactMode(isCompact: boolean): void {
  if (typeof window === 'undefined') return;

  const root = document.documentElement;
  root.setAttribute('data-compact', isCompact ? 'true' : 'false');

  // Adjust spacing variables for compact mode
  if (isCompact) {
    root.style.setProperty('--spacing-base', '0.75rem');
    root.style.setProperty('--spacing-card', '1rem');
    root.style.setProperty('--spacing-section', '1.5rem');
  } else {
    root.style.setProperty('--spacing-base', '1rem');
    root.style.setProperty('--spacing-card', '1.5rem');
    root.style.setProperty('--spacing-section', '2rem');
  }
}

// Get theme metadata for UI display
export const themeMetadata: Record<ThemeMode, { label: string; description: string }> = {
  light: { label: 'Light', description: 'Clean & crisp' },
  dark: { label: 'Dark', description: 'Easy on the eyes' },
  aurora: { label: 'Aurora', description: 'Vibrant & dynamic' },
};
