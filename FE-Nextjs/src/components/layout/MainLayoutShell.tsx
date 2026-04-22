'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ManageWorkspacesDialog } from '@/components/workspace/ManageWorkspacesDialog';
import { Toaster } from '@/components/ui/sonner';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { setWorkspaces, setCurrentWorkspace, addWorkspace, updateWorkspace, removeWorkspace } from '@/store/slices/workspaceSlice';
import { initializeFromSession } from '@/store/slices/userProfileSlice';
import type { Workspace } from '@/store/slices/workspaceSlice';
import type { Company } from '@/types/api';
import { toast } from 'sonner';
import { Plus, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/usePermissions';

interface MainLayoutShellProps {
    children: React.ReactNode;
}

export const MainLayoutShell: React.FC<MainLayoutShellProps> = ({ children }) => {
    const dispatch = useDispatch();
    const { workspaces, currentWorkspace } = useSelector((state: RootState) => state.workspace);
    const agents = useSelector((state: RootState) => state.agent.agents);
    const userProfile = useSelector((state: RootState) => state.userProfile);
    const authUser = useSelector((state: RootState) => state.auth.user);
    const {
        canViewWorkspace,
        canCreateWorkspace,
        canEditWorkspace,
        canDeleteWorkspace,
        canViewWorkspaceSettings,
    } = usePermissions();

    const [isManageWorkspacesOpen, setIsManageWorkspacesOpen] = useState(false);
    const [, setIsLoading] = useState(true);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [showCreateWorkspacePrompt, setShowCreateWorkspacePrompt] = useState(false);
    const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

    const successfulAgentCountByWorkspaceId = useMemo(() => {
        const counts = new Map<string, number>();
        agents.forEach((agent) => {
            if (!agent.workspaceId) return;
            // Count successfully created agents for workspace totals.
            // Exclude agents that failed creation or are still in queue.
            if (agent.status === 'error' || agent.status === 'queued') return;
            counts.set(agent.workspaceId, (counts.get(agent.workspaceId) || 0) + 1);
        });
        return counts;
    }, [agents]);

    const workspacesWithSuccessfulCounts = useMemo(
        () =>
            workspaces.map((workspace) => ({
                ...workspace,
                agentCount: successfulAgentCountByWorkspaceId.get(workspace.id) || 0,
            })),
        [workspaces, successfulAgentCountByWorkspaceId],
    );

    const currentWorkspaceWithSuccessfulCount = useMemo(() => {
        if (!currentWorkspace) return undefined;
        return (
            workspacesWithSuccessfulCounts.find((workspace) => workspace.id === currentWorkspace.id) ||
            currentWorkspace
        );
    }, [currentWorkspace, workspacesWithSuccessfulCounts]);

    // Initialize user profile from session + localStorage (once)
    useEffect(() => {
        if (authUser && !userProfile.isInitialized) {
            dispatch(initializeFromSession({
                name: authUser.name,
                email: authUser.email,
                image: null,
                plan: 'Free Plan',
                companyRole: authUser.companyRole ?? null,
            }));
        }
    }, [authUser, userProfile.isInitialized, dispatch]);

    // Fetch workspaces from API on mount
    useEffect(() => {
        const fetchData = async () => {
            if (!authUser) {
                setIsLoading(false);
                return;
            }
            try {
                setIsLoading(true);

                // Fetch companies first
                const companiesResponse = await api.getMyCompanies();
                if (companiesResponse.data) {
                    setCompanies(companiesResponse.data);
                }

                // Fetch workspaces
                const response = await api.getWorkspaces();
                if (response.data && response.data.length > 0) {
                    // Map API response to Workspace type
                    const mappedWorkspaces: Workspace[] = response.data.map((ws) => ({
                        id: ws.id,
                        name: ws.name,
                        icon: 'folder',
                        color: '#10b981',
                        agentCount: ws?._count?.agents || 0,
                    }));
                    dispatch(setWorkspaces(mappedWorkspaces));
                    if (!currentWorkspace) {
                        dispatch(setCurrentWorkspace(mappedWorkspaces[0]));
                    }
                    setShowCreateWorkspacePrompt(false);
                } else {
                    // No workspaces - show create prompt if user has a company
                    setShowCreateWorkspacePrompt(!!(companiesResponse.data && companiesResponse.data.length > 0));
                }
            } catch (e) {
                console.error("Failed to fetch data", e);
                // Keep mock data if API fails
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [dispatch, authUser, currentWorkspace]);

    const handleCreateFirstWorkspace = async () => {
        if (!canCreateWorkspace) {
            toast.error("You do not have permission to create workspaces.");
            return;
        }

        if (companies.length === 0) {
            toast.error("No company found. Please contact support.");
            return;
        }

        setIsCreatingWorkspace(true);
        try {
            const company = companies[0]; // Use the first company
            const response = await api.createWorkspace({
                name: "My First Workspace",
                companyId: company.id,
            });

            if (response.data) {
                const newWorkspace: Workspace = {
                    id: response.data.id,
                    name: response.data.name,
                    icon: 'folder',
                    color: '#10b981',
                    agentCount: 0,
                };
                dispatch(addWorkspace(newWorkspace));
                dispatch(setCurrentWorkspace(newWorkspace));
                setShowCreateWorkspacePrompt(false);
                toast.success("Workspace created successfully!");
            }
        } catch (e) {
            console.error("Failed to create workspace", e);
            toast.error("Failed to create workspace");
        } finally {
            setIsCreatingWorkspace(false);
        }
    };

    const handleCreateWorkspace = async (workspaceData: { name: string; icon: string; color: string }): Promise<boolean> => {
        if (!canCreateWorkspace) {
            toast.error("You do not have permission to create workspaces.");
            return false;
        }

        if (companies.length === 0) {
            toast.error("No company found. Please contact support.");
            return false;
        }

        try {
            const company = companies[0]; // Use the first company
            const response = await api.createWorkspace({
                name: workspaceData.name,
                companyId: company.id,
            });

            if (response.error) {
                toast.error("Failed to create workspace");
                return false;
            }

            const newWorkspace: Workspace = {
                id: response.data?.id || Math.random().toString(36).substr(2, 9),
                name: workspaceData.name,
                icon: workspaceData.icon as 'folder' | 'briefcase' | 'code' | 'users',
                color: workspaceData.color,
                agentCount: 0,
            };

            dispatch(addWorkspace(newWorkspace));
            dispatch(setCurrentWorkspace(newWorkspace));
            toast.success("Workspace created successfully!");
            return true;
        } catch (e) {
            console.error("Failed to create workspace", e);
            toast.error("An unexpected error occurred while creating workspace");
            return false;
        }
    };

    const handleEditWorkspace = async (workspaceId: string, data: { name: string; color: string }): Promise<boolean> => {
        if (!canEditWorkspace) {
            toast.error("You do not have permission to edit workspaces.");
            return false;
        }

        try {
            const response = await api.updateWorkspace(workspaceId, data);

            if (response.error) {
                toast.error("Failed to update workspace");
                return false;
            }

            dispatch(updateWorkspace({ id: workspaceId, data }));
            toast.success("Workspace updated successfully!");
            return true;
        } catch (e) {
            console.error("Failed to update workspace", e);
            toast.error("An unexpected error occurred while updating workspace");
            return false;
        }
    };

    const handleDeleteWorkspace = async (workspaceId: string) => {
        if (!canDeleteWorkspace) {
            toast.error("You do not have permission to delete workspaces.");
            return;
        }

        try {
            const response = await api.deleteWorkspace(workspaceId);

            if (response.error) {
                toast.error("Failed to delete workspace");
                return;
            }

            dispatch(removeWorkspace(workspaceId));
            toast.success("Workspace deleted successfully!");
        } catch (e) {
            console.error("Failed to delete workspace", e);
            toast.error("An unexpected error occurred while deleting workspace");
        }
    };

    return (
        <div className="flex h-screen bg-[oklch(14%_0.03_260)] text-foreground overflow-hidden font-sans">
            <Toaster
                position="top-center"
                expand={false}
                richColors
                toastOptions={{
                    style: {
                        borderRadius: '100px',
                        padding: '12px 24px',
                        fontSize: '14px',
                        fontWeight: '500',
                        border: 'none',
                    },
                    className: "rounded-full shadow-xl",
                }}
            />

            <ManageWorkspacesDialog
                isOpen={isManageWorkspacesOpen}
                onClose={() => setIsManageWorkspacesOpen(false)}
                workspaces={workspacesWithSuccessfulCounts}
                currentWorkspace={currentWorkspaceWithSuccessfulCount || workspacesWithSuccessfulCounts[0]}
                onCreateWorkspace={handleCreateWorkspace}
                onEditWorkspace={handleEditWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
                canCreateWorkspace={canCreateWorkspace}
                canEditWorkspace={canEditWorkspace}
                canDeleteWorkspace={canDeleteWorkspace}
            />

            <AppSidebar
                user={userProfile}
                workspaces={workspacesWithSuccessfulCounts}
                currentWorkspace={currentWorkspaceWithSuccessfulCount || workspacesWithSuccessfulCounts[0]}
                onSelectWorkspace={(w) => dispatch(setCurrentWorkspace(w))}
                onOpenManageWorkspaces={() => {
                    if (!canViewWorkspaceSettings) {
                        toast.error('You do not have permission to manage workspaces.');
                        return;
                    }

                    setIsManageWorkspacesOpen(true);
                }}
                canViewWorkspaces={canViewWorkspace}
                canCreateWorkspace={canCreateWorkspace}
                canManageWorkspaces={canViewWorkspaceSettings}
            />

            <main className={cn(
                "flex-1 relative flex flex-col min-w-0 bg-[#FCFCFC] transition-all duration-500",
                "rounded-[32px] my-2 mr-2 ml-1 border border-white/5 shadow-2xl shadow-[#040408]/50 overflow-hidden"
            )}>
                {/* Show create workspace prompt if no workspaces */}
                {showCreateWorkspacePrompt ? (
                    <div className="flex-1 flex items-center justify-center p-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center max-w-md"
                        >
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                                <Building2 className="w-10 h-10 text-white" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">
                                Welcome to Agent Builder!
                            </h2>
                            <p className="text-gray-600 mb-6">
                                You do not have any workspaces yet. Create your first workspace to get started building AI agents.
                            </p>
                            {canCreateWorkspace ? (
                                <Button
                                    onClick={handleCreateFirstWorkspace}
                                    disabled={isCreatingWorkspace}
                                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-medium"
                                >
                                    {isCreatingWorkspace ? (
                                        <motion.div
                                            animate={{ rotate: 360 }}
                                            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                                            className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                                        />
                                    ) : (
                                        <Plus className="w-5 h-5 mr-2" />
                                    )}
                                    Create Your First Workspace
                                </Button>
                            ) : (
                                <p className="text-sm text-gray-500">
                                    You do not have permission to manage workspaces.
                                </p>
                            )}
                        </motion.div>
                    </div>
                ) : (
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentWorkspace?.id || 'main'}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="flex-1 flex flex-col overflow-hidden"
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                )}
            </main>
        </div>
    );
};
