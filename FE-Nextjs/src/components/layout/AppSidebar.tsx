import React, { useState } from 'react';
import {
  Home,
  Compass,
  Database,
  Plus,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  UserPlus,
  Settings,
  FolderOpen,
  Briefcase,
  Code,
  Users as UsersIcon,
  ChevronDown,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '@/lib/api-client';
import { useRouter, usePathname } from 'next/navigation';
import type { Workspace } from '@/components/workspace/WorkspaceSelector';
import Image from 'next/image';
import { useAppDispatch } from '@/store/hooks';
import { clearAuth } from '@/store/authSlice';
import { clearProfile } from '@/store/slices/userProfileSlice';
import { clearWorkspaces } from '@/store/slices/workspaceSlice';
import { clearAgents } from '@/store/slices/agentSlice';
import { clearConnectors } from '@/store/slices/connectorSlice';
import { clearWorkflows } from '@/store/slices/workflowSlice';

interface AppSidebarProps {
  user: {
    displayName?: string | null;
    avatarUrl?: string | null;
    email?: string | null;
    plan?: string | null;
  };
  workspaces: Workspace[];
  currentWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
  onOpenManageWorkspaces: () => void;
  canViewWorkspaces?: boolean;
  canCreateWorkspace?: boolean;
  canManageWorkspaces?: boolean;
}

const iconMap = {
  folder: FolderOpen,
  briefcase: Briefcase,
  code: Code,
  users: UsersIcon,
};

export const AppSidebar: React.FC<AppSidebarProps> = ({
  user,
  workspaces,
  currentWorkspace,
  onSelectWorkspace,
  onOpenManageWorkspaces,
  canViewWorkspaces = true,
  canCreateWorkspace = true,
  canManageWorkspaces = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const handleLogout = async () => {
    try {
      // Clear all Redux state
      dispatch(clearAuth());
      dispatch(clearProfile());
      dispatch(clearWorkspaces());
      dispatch(clearAgents());
      dispatch(clearConnectors());
      dispatch(clearWorkflows());

      // Clear localStorage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('userProfile');
        localStorage.removeItem('aiSettings');
        localStorage.removeItem('themePreferences');
      }

      // Clear auth cookie and API cache
      api.logout();

      router.replace('/login');
      router.refresh();
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const navItems = [
    { id: 'chat', path: '/chat', icon: Home, label: 'Home' },
    { id: 'dashboard', path: '/dashboard', icon: Compass, label: 'Dashboard' },
    { id: 'layers', path: '/knowledge', icon: Database, label: 'Knowledge Base' },
    { id: 'workflows', path: '/workflows', label: 'Workflows', customIcon: <Image src="/workflow-gray.svg" alt="workflow" className='w-5 h-5' width={24} height={24} />, activeCustomIcon: <Image src="/workflow.svg" alt="workflow-active" className='w-5 h-5' width={24} height={24} /> },
  ];

  const getActiveTab = (path: string) => {
    const item = navItems.find((nav) => path.startsWith(nav.path));
    return item ? item.id : 'chat';
  };

  const activeTab = getActiveTab(pathname);

  return (
    <motion.div
      initial={false}
      animate={{ width: isExpanded ? 240 : 68 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="h-screen bg-[#0D0D15] flex flex-col items-center py-6 shrink-0 relative z-50"
    >
      {/* Dynamic Header Section */}
      <div
        className={cn(
          "mb-10 w-full flex items-center transition-all duration-300 px-3 min-h-[40px]",
          isExpanded ? "justify-between" : "justify-center"
        )}
        onMouseEnter={() => setIsHeaderHovered(true)}
        onMouseLeave={() => setIsHeaderHovered(false)}
      >
        <div className="flex items-center">
          <AnimatePresence mode="wait">
            {(!isExpanded && isHeaderHovered) ? (
              <motion.button
                key="expand-btn"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => setIsExpanded(true)}
                className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all border border-white/10 shadow-sm active:scale-95"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </motion.button>
            ) : (
              <motion.div
                key="logo-section"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center"
              >
                <div className="w-10 h-10 flex items-center justify-center text-white bg-white/5 rounded-xl shrink-0 border border-white/5 shadow-inner transition-colors">
                  <Image src="/logo.svg" alt="logo" className='w-5 h-5' width={24} height={24} />
                </div>
                {isExpanded && (
                  <motion.span
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-white font-semibold text-lg ml-3 flex-1 whitespace-nowrap"
                  >
                    Agent Builder
                  </motion.span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {isExpanded && (
          <button
            onClick={() => setIsExpanded(false)}
            className="p-2 hover:bg-white/10 rounded-xl text-zinc-400 hover:text-white transition-all bg-white/5 border border-white/5 shadow-sm active:scale-95"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Navigation */}
      <div className="flex-1 flex flex-col gap-3 w-full px-3 overflow-hidden">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => router.push(item.path)}
              className={cn(
                "relative w-full h-10 flex items-center rounded-xl transition-all duration-300 px-3 group",
                isActive ? "text-white" : "text-zinc-500 hover:text-white hover:bg-white/5"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabSidebar"
                  className="absolute inset-0 rounded-xl -z-10"
                  initial={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                  animate={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <div className="flex items-center justify-center w-5 h-5 shrink-0">
                {!item.icon ? (isActive ? item.activeCustomIcon : item.customIcon) : <item.icon className="w-5 h-5" />}
              </div>
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="ml-3 text-sm font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>

      {/* Workspace Selector Section */}
      <div className="w-full px-3 py-4 border-t border-white/5">
        {!canViewWorkspaces ? (
          <div className="px-2 py-3 text-[10px] leading-4 text-zinc-500">
            You do not have permission to view workspaces.
          </div>
        ) : (
          <div className="relative">
            {/* Workspace Menu Dropdown */}
            <AnimatePresence>
              {isWorkspaceMenuOpen && (
                <>
                  {/* Backdrop */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsWorkspaceMenuOpen(false)}
                  />

                  {/* Dropdown Panel */}
                  <motion.div
                    initial={{ opacity: 0, x: -10, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -10, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={cn(
                      "absolute left-0 bottom-full mb-2 z-50",
                      "bg-[#12121A] border border-white/10",
                      "rounded-[20px] shadow-2xl overflow-hidden",
                      isExpanded ? "w-[216px]" : "w-[240px]"
                    )}
                  >
                    {/* Workspace List */}
                    <div className="p-2 max-h-[280px] overflow-y-auto custom-scrollbar-dark">
                      {workspaces.map((workspace) => {
                        const WorkspaceIcon = iconMap[workspace.icon];
                        const isActive = workspace.id === currentWorkspace.id;
                        
                        return (
                          <button
                            key={workspace.id}
                            onClick={() => {
                              onSelectWorkspace(workspace);
                              setIsWorkspaceMenuOpen(false);
                            }}
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px]",
                              "transition-all duration-200 group relative",
                              isActive
                                ? "bg-white/10"
                                : "hover:bg-white/5"
                            )}
                          >
                            <div
                              className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                                "transition-all duration-200"
                              )}
                              style={{ backgroundColor: `${workspace.color}${isActive ? '30' : '20'}` }}
                            >
                              <WorkspaceIcon
                                className="w-4 h-4"
                                style={{ color: workspace.color }}
                              />
                            </div>

                            <div className="flex-1 flex flex-col items-start min-w-0">
                              <span className={cn(
                                "text-[13px] font-semibold leading-none mb-1 truncate w-full text-left",
                                isActive ? "text-white" : "text-zinc-300"
                              )}>
                                {workspace.name}
                              </span>
                              <span className="text-[10px] text-zinc-500 leading-none">
                                {workspace?._count?.agents ?? 0} {workspace?._count?.agents === 1 ? 'agent' : 'agents'}
                              </span>
                            </div>

                            {isActive && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="shrink-0"
                              >
                                <Check className="w-4 h-4 text-emerald-400" />
                              </motion.div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* New Workspace & Manage Workspaces */}
                    <div className="p-2 pt-0">
                      {canCreateWorkspace && (
                        <button
                          onClick={() => {
                            onOpenManageWorkspaces();
                            setIsWorkspaceMenuOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px]",
                            "hover:bg-white/5",
                            "transition-all duration-200 group"
                          )}
                        >
                          <Plus className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
                          <span className="text-[13px] font-medium text-zinc-400 group-hover:text-white transition-colors">
                            New workspace
                          </span>
                        </button>
                      )}
                      {canManageWorkspaces && (
                        <button
                          onClick={() => {
                            onOpenManageWorkspaces();
                            setIsWorkspaceMenuOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px]",
                            "hover:bg-white/5",
                            "transition-all duration-200 group"
                          )}
                        >
                          <MoreVertical className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
                          <span className="text-[13px] font-medium text-zinc-400 group-hover:text-white transition-colors">
                            Manage workspaces
                          </span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Workspace Trigger Button */}
            <button
              onClick={() => setIsWorkspaceMenuOpen(!isWorkspaceMenuOpen)}
              className={cn(
                "w-full flex items-center rounded-xl bg-white/5 hover:bg-white/10 transition-all p-2",
                isWorkspaceMenuOpen && "bg-white/10 ring-1 ring-white/10",
                !isExpanded && "justify-center",
                isExpanded ? "h-14" : "h-10"
              )}
            >
              {(() => {
                const WorkspaceIcon = iconMap[currentWorkspace?.icon ?? 'folder'];
                return (
                  <>
                    <div
                      className={cn(
                        "rounded-full flex items-center justify-center shrink-0",
                        isExpanded ? "w-10 h-10" : "w-6 h-6"
                      )}
                      style={{ backgroundColor: `${currentWorkspace?.color}30` }}
                    >
                      <WorkspaceIcon
                        className={isExpanded ? "w-5 h-5" : "w-3.5 h-3.5"}
                        style={{ color: currentWorkspace?.color }}
                      />
                    </div>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="ml-3 overflow-hidden flex-1"
                      >
                        <p className="text-xs font-semibold text-white truncate leading-none mb-1">
                          {currentWorkspace?.name}
                        </p>
                        <p className="text-[10px] text-zinc-500 font-medium leading-none">
                          {currentWorkspace?._count?.agents} {currentWorkspace?._count?.agents === 1 ? 'agent' : 'agents'}
                        </p>
                      </motion.div>
                    )}
                    {isExpanded && (
                      <ChevronDown
                        className={cn(
                          "w-3.5 h-3.5 text-zinc-500 transition-transform duration-300",
                          isWorkspaceMenuOpen && "rotate-180 text-white"
                        )}
                      />
                    )}
                  </>
                );
              })()}
            </button>
          </div>
        )}
      </div>

      {/* Profile Section */}
      <div className="mt-auto pb-4 w-full px-3 relative">
        <AnimatePresence>
          {isProfileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsProfileMenuOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className={cn(
                  "absolute bottom-16 left-3 bg-[#12121A] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50",
                  isExpanded ? "w-[216px]" : "w-[180px]"
                )}
              >
                <div className="p-1.5 flex flex-col gap-0.5">
                  <button
                    onClick={() => {
                      router.push('/settings');
                      setIsProfileMenuOpen(false);
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all text-sm group"
                  >
                    <Settings className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
                    <span>Settings</span>
                  </button>
                  <div className="h-px bg-white/5 my-1 mx-2" />
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2 text-red-400/80 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all text-sm group"
                  >
                    <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span>Log out</span>
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <div
          onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
          className={cn(
            "h-12 w-full flex items-center rounded-xl bg-white/5 cursor-pointer hover:bg-white/10 transition-all p-2",
            isProfileMenuOpen && "bg-white/10 ring-1 ring-white/10",
            !isExpanded && "justify-center"
          )}
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-700">
                <span className="text-white text-xs font-bold">
                  {(user?.displayName || user?.email || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="ml-3 overflow-hidden flex-1"
            >
              <p className="text-xs font-medium text-white truncate">
                {user?.displayName || user?.email?.split('@')[0] || "User"}
              </p>
              <p className="text-[10px] text-zinc-500 font-medium whitespace-nowrap uppercase tracking-wider">
                {user?.plan || "Free Plan"}
              </p>
            </motion.div>
          )}
          {isExpanded && (
            <MoreVertical
              className={cn(
                "w-3.5 h-3.5 text-zinc-500 transition-transform duration-300",
                isProfileMenuOpen && "rotate-90 text-white"
              )}
            />
          )}
        </div>
      </div>
    </motion.div>
  );
};