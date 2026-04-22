import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  User,
  Palette,
  Cpu,
  ShieldCheck,
  CreditCard,
  ChevronRight,
  LogOut,
  Sparkles,
  Zap,
  Shield,
  Moon,
  Sun,
  Monitor,
  Check,
  ChevronLeft,
  Plug,
  Users,
  Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'next/navigation';
import { RootState } from '@/store';
import { setTheme, toggleCompactMode } from '@/store/slices/themeSlice';
import { setDefaultModel, setTemperature } from '@/store/slices/aiSlice';
import { themeMetadata } from '@/config/themes';
import ConnectionsSettings from './ConnectionsSettings';
import TeamSettings from './TeamSettings';
import WorkspaceSettings from './WorkspaceSettings';
import { usePermissions } from '@/hooks/usePermissions';

interface SettingsProps {
  user: {
    displayName?: string | null;
    avatarUrl?: string | null;
    email?: string | null;
  };
  onSignOut: () => void;
  onBack?: () => void;
  onUpdateProfile?: (data: { displayName?: string; avatarUrl?: string | null; avatarFile?: File | null }) => void;
}

type SettingsSection = 'profile' | 'appearance' | 'ai' | 'workspace' | 'team' | 'security' | 'billing' | 'connectors';

export const Settings: React.FC<SettingsProps> = ({ user, onSignOut, onBack, onUpdateProfile }) => {
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const { mode: currentTheme, isCompact } = useSelector((state: RootState) => state.theme);
  const { defaultModel, temperature } = useSelector((state: RootState) => state.ai);
  const {
    role,
    canInviteMembers,
    canViewWorkspace,
    canCreateWorkspace,
    canEditWorkspace,
    canDeleteWorkspace,
    canViewWorkspaceSettings,
    canViewTeamSettings,
  } = usePermissions();

  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');

  const availableSections = useMemo<SettingsSection[]>(() => {
    const sectionIds: SettingsSection[] = ['profile', 'appearance', 'ai'];

    // Workspace tab removed per requirements
    if (canViewTeamSettings) {
      sectionIds.push('team');
    }

    sectionIds.push('connectors', 'security', 'billing');

    return sectionIds;
  }, [canViewWorkspaceSettings, canViewTeamSettings]);

  // Set active section from query params if available
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && availableSections.includes(tab as SettingsSection)) {
      setActiveSection(tab as SettingsSection);
    }
  }, [availableSections, searchParams]);

  useEffect(() => {
    if (!availableSections.includes(activeSection)) {
      setActiveSection('profile');
    }
  }, [activeSection, availableSections]);

  // Profile state - initialized from Redux profile (which was initialized from session + localStorage)
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === 'string') {
          setAvatarUrl(result);
          setAvatarFile(file);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl(null);
    setAvatarFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      if (onUpdateProfile) {
        await onUpdateProfile({ displayName, avatarUrl, avatarFile });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges =
    displayName !== (user?.displayName || '') ||
    avatarUrl !== (user?.avatarUrl || null) ||
    avatarFile !== null;

  const sections = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'ai', label: 'AI configuration', icon: Cpu },
    // Workspace removed

    ...(canViewTeamSettings ? [{ id: 'team', label: 'Team', icon: Users }] : []),
    { id: 'connectors', label: 'Connectors', icon: Plug },
    { id: 'security', label: 'Security', icon: ShieldCheck },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'profile':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Profile</h3>
              <p className="text-[var(--text-muted)] text-sm">Manage your public information and avatar.</p>
            </div>

            <div className="flex items-center gap-6 p-6 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)]">
              <div className="relative group">
                <div className="w-20 h-20 rounded-[24px] overflow-hidden bg-[var(--bg-tertiary)] border-2 border-[var(--bg-card)] shadow-sm transition-transform group-hover:scale-105">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[var(--bg-tertiary)]">
                      <User className="w-8 h-8 text-[var(--text-muted)]" />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-sm flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all"
                >
                  <Palette className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Avatar image</h4>
                <p className="text-xs text-[var(--text-muted)] mb-3">Upload a square image for your profile avatar.</p>
                <div className="flex gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl px-4 text-xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-xl px-4 text-xs text-zinc-500"
                    onClick={handleRemoveAvatar}
                    disabled={!avatarUrl}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[var(--text-primary)]">Display name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^a-zA-Z0-9\s.]/g, '');
                    setDisplayName(value);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)] transition-all text-sm"
                  placeholder="Enter your name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-[var(--text-primary)]">Email address</label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-tertiary)] text-[var(--text-muted)] text-sm cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-secondary)]">
              <Button
                className="rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] px-8 py-5 text-sm disabled:opacity-50"
                onClick={handleSaveChanges}
                disabled={!hasChanges || isSaving}
              >
                {isSaving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </div>
        );

      case 'appearance':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Appearance</h3>
              <p className="text-[var(--text-muted)] text-sm">Customize how Intelegencia looks and feels.</p>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Theme mode</h4>
              <div className="grid grid-cols-3 gap-4">
                {([
                  { id: 'light', icon: Sun },
                  { id: 'dark', icon: Moon },
                  { id: 'aurora', icon: Sparkles },
                ] as const).map((theme) => {
                  const isActive = currentTheme === theme.id;
                  const meta = themeMetadata[theme.id];
                  return (
                    <button
                      key={theme.id}
                      onClick={() => dispatch(setTheme(theme.id))}
                      className={cn(
                        "flex flex-col items-start gap-4 p-4 rounded-[24px] border transition-all text-left group relative",
                        isActive
                          ? "border-[var(--accent-primary)] bg-[var(--bg-card)] ring-2 ring-[var(--border-focus)] shadow-sm"
                          : "border-[var(--border-primary)] hover:border-[var(--border-secondary)] bg-[var(--bg-tertiary)]/50"
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                        isActive ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]" : "bg-[var(--bg-card)] border border-[var(--border-secondary)]"
                      )}>
                        <theme.icon className={cn("w-5 h-5", isActive ? "text-[var(--text-inverse)]" : "text-[var(--text-muted)]")} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">{meta.label}</p>
                        <p className="text-xs text-[var(--text-muted)]">{meta.description}</p>
                      </div>
                      {isActive && (
                        <div className="absolute top-3 right-3">
                          <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Interface density</h4>
              <div className="p-4 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center">
                    <Zap className="w-5 h-5 text-[var(--text-muted)]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Compact mode</p>
                    <p className="text-xs text-[var(--text-muted)]">Show more information with less padding.</p>
                  </div>
                </div>
                <button
                  onClick={() => dispatch(toggleCompactMode())}
                  className={cn(
                    "w-12 h-6 rounded-full relative transition-colors",
                    isCompact ? "bg-[var(--accent-primary)]" : "bg-[var(--border-primary)]"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all",
                    isCompact ? "left-7" : "left-1"
                  )} />
                </button>
              </div>
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">AI configuration</h3>
              <p className="text-[var(--text-muted)] text-sm">Fine-tune your default agent intelligence.</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-semibold text-[var(--text-primary)]">Default global model</label>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { id: 'GPT-4o', name: 'GPT-4o', provider: 'OpenAI', desc: 'Most capable model for complex reasoning.' },
                    { id: 'Claude 3.5 Sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', desc: 'Superior speed and creative writing.' },
                    { id: 'Llama 3.1 405B', name: 'Llama 3.1 405B', provider: 'Meta', desc: 'Powerful open-source intelligence.' },
                  ].map((model) => (
                    <button
                      key={model.id}
                      onClick={() => dispatch(setDefaultModel(model.id))}
                      className={cn(
                        "flex items-center gap-4 p-4 rounded-[24px] border transition-all text-left",
                        model.id === defaultModel ? "border-[var(--accent-primary)] bg-[var(--bg-card)] ring-2 ring-[var(--border-focus)] shadow-sm" : "border-[var(--border-primary)] hover:border-[var(--border-secondary)] bg-[var(--bg-tertiary)]/50"
                      )}
                    >
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0">
                        <Cpu className="w-5 h-5 text-[var(--text-muted)]" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{model.name}</p>
                          <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-1.5 py-0.5 rounded-md">{model.provider}</span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">{model.desc}</p>
                      </div>
                      {model.id === defaultModel && <Check className="w-5 h-5 text-[var(--accent-primary)]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[var(--text-primary)]">Intelligence temperature</label>
                  <span className="text-sm font-medium text-[var(--text-muted)]">{temperature}</span>
                </div>
                <div className="relative h-6 flex items-center">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => dispatch(setTemperature(parseFloat(e.target.value)))}
                    style={{
                      background: `linear-gradient(to right, var(--accent-primary) 0%, var(--accent-primary) ${temperature * 100}%, var(--bg-tertiary) ${temperature * 100}%, var(--bg-tertiary) 100%)`
                    }}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer accent-[var(--accent-primary)]"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">
                  <span>Focused</span>
                  <span>Creative</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Security</h3>
              <p className="text-[var(--text-muted)] text-sm">Protect your workspace and account access.</p>
            </div>

            <div className="space-y-4">
              <div className="p-5 rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-secondary)] shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                    <Shield className="w-6 h-6 text-[var(--text-muted)]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Two-factor authentication</p>
                    <p className="text-xs text-[var(--text-muted)]">Add an extra layer of security to your account.</p>
                  </div>
                </div>
                <Button variant="outline" className="rounded-xl px-4 text-xs font-semibold">Enable</Button>
              </div>

              <div className="p-5 rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-secondary)] shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                    <Monitor className="w-6 h-6 text-[var(--text-muted)]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Active sessions</p>
                    <p className="text-xs text-[var(--text-muted)]">Currently logged in from 2 devices.</p>
                  </div>
                </div>
                <Button variant="ghost" className="rounded-xl px-4 text-xs font-semibold text-[var(--text-muted)]">View all</Button>
              </div>
            </div>

            <div className="pt-6">
              <h4 className="text-sm font-semibold text-[var(--color-error)] mb-4 uppercase tracking-widest">Danger zone</h4>
              <div className="p-6 rounded-[24px] bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-error)]">Delete account</p>
                  <p className="text-xs text-[var(--color-error)]/80">Permanently remove your account and all data.</p>
                </div>
                <Button variant="outline" className="rounded-xl border-[var(--color-error)]/30 text-[var(--color-error)] hover:bg-[var(--color-error)]/10 px-4 text-xs font-semibold">Delete</Button>
              </div>
            </div>
          </div>
        );

      case 'billing':
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div>
              <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Billing</h3>
              <p className="text-[var(--text-muted)] text-sm">Manage your subscription and payment methods.</p>
            </div>

            <div className="p-8 rounded-[32px] bg-[var(--accent-primary)] text-[var(--text-inverse)] relative overflow-hidden">
              <div className="relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-widest bg-[var(--text-inverse)]/10 px-2 py-1 rounded-md mb-4 inline-block">Current plan</span>
                <h2 className="text-3xl font-bold mb-2">Pro monthly</h2>
                <p className="text-[var(--text-inverse)]/60 text-sm mb-6">Unlimited agents, 100k tokens/month, priority support.</p>
                <div className="flex items-center gap-4">
                  <Button className="bg-[var(--text-inverse)] text-[var(--accent-primary)] hover:bg-[var(--text-inverse)]/90 rounded-xl px-6 py-5 text-sm font-bold">Manage plan</Button>
                  <span className="text-sm text-[var(--text-inverse)]/60">Next billing: Feb 5, 2026</span>
                </div>
              </div>

              {/* Aurora background accent */}
              <div className="absolute inset-0 opacity-20 pointer-events-none">
                <div className="absolute top-0 right-0 w-[80%] h-full bg-[conic-gradient(from_0deg,cyan,blue,violet,rose,cyan)] blur-[80px]" />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">Payment methods</h4>
              <div className="p-4 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-8 rounded-md bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center font-bold text-[10px] tracking-tighter text-blue-600">
                    VISA
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">•••• 4242</p>
                    <p className="text-[10px] text-[var(--text-muted)]">Expires 12/28</p>
                  </div>
                </div>
                <Button variant="ghost" className="rounded-xl px-4 text-xs text-[var(--text-muted)]">Edit</Button>
              </div>
            </div>
          </div>
        );

      case 'workspace':
        return (
          <WorkspaceSettings
            canViewWorkspace={canViewWorkspace}
            canCreateWorkspace={canCreateWorkspace}
            canEditWorkspace={canEditWorkspace}
            canDeleteWorkspace={canDeleteWorkspace}
          />
        );

      case 'team':
        return <TeamSettings userRole={role} canInviteMembers={canInviteMembers} />;

      case 'connectors':
        return <ConnectionsSettings />;

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Aurora Background (Subtle Version) */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-0">
        <div className="absolute top-0 right-0 w-full h-full bg-[conic-gradient(from_270deg,#3b82f6,#8b5cf6,#ec4899)] blur-[120px]" />
      </div>

      {/* Header */}
      <div className="h-16 border-b border-[var(--border-primary)] flex items-center justify-between px-8 bg-[var(--bg-secondary)]/50 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="w-8 h-8 rounded-full hover:bg-[var(--bg-tertiary)] flex items-center justify-center transition-colors group"
            >
              <ChevronLeft className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
            </button>
          )}
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">Settings</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={onSignOut}
            variant="ghost"
            className="rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50 gap-2 text-xs font-semibold px-4"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden z-10">
        {/* Settings Sidebar */}
        <div className="w-72 border-r border-[var(--border-primary)] flex flex-col p-4 bg-[var(--bg-secondary)]/30 shrink-0 overflow-y-auto">
          <div className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id as SettingsSection)}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-[18px] transition-all group",
                  activeSection === section.id
                    ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-xl shadow-[var(--shadow-color)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
                )}
              >
                <div className="flex items-center gap-3">
                  <section.icon className={cn(
                    "w-4 h-4 transition-colors",
                    activeSection === section.id ? "text-[var(--text-inverse)]" : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                  )} />
                  <span className="text-sm font-medium">{section.label}</span>
                </div>
                {activeSection !== section.id && (
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                )}
              </button>
            ))}
          </div>

          {/* <div className="mt-auto pt-6 px-4">
            <div className="p-4 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-secondary)]">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-2">Workspace</p>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-bold text-xs">I</div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">Intelegencia Lab</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Professional</p>
                </div>
              </div>
              <Button variant="outline" className="w-full rounded-xl text-[10px] h-8 bg-[var(--bg-card)] border-[var(--border-primary)]">Manage workspace</Button>
            </div>
          </div> */}
        </div>

        {/* Settings Content */}
        <div className="flex-1 overflow-y-auto bg-[var(--bg-secondary)]/50">
          <div className="max-w-3xl mx-auto py-12 px-8 pb-32">
            {renderSectionContent()}
          </div>
        </div>
      </div>
    </div>
  );
};