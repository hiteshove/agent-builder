'use client';

import React, { useState, useEffect } from 'react';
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
import { toast } from 'sonner';

interface MainLayoutShellProps {
    children: React.ReactNode;
}

export const MainLayoutShell: React.FC<MainLayoutShellProps> = ({ children }) => {
    const dispatch = useDispatch();
    const { workspaces, currentWorkspace } = useSelector((state: RootState) => state.workspace);
    const userProfile = useSelector((state: RootState) => state.userProfile);
    const authUser = useSelector((state: RootState) => state.auth.user);

    const [isManageWorkspacesOpen, setIsManageWorkspacesOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize user profile from session + localStorage (once)
    useEffect(() => {
        if (authUser && !userProfile.isInitialized) {
            dispatch(initializeFromSession({
                name: authUser.name,
                email: authUser.email,
                image: null,
                plan: 'Free Plan',
            }));
        }
    }, [authUser, userProfile.isInitialized, dispatch]);

    // Fetch workspaces from API on mount
    useEffect(() => {
        const fetchWorkspaces = async () => {
            if (!authUser) {
                setIsLoading(false);
                return;
            }
            try {
                setIsLoading(true);
                const response = await api.getWorkspaces();
                if (response.data && response.data.length > 0) {
                    // Map API response to Workspace type
                    const mappedWorkspaces: Workspace[] = response.data.map((ws: any) => ({
                        id: ws.id || ws._id,
                        name: ws.name,
                        icon: ws.icon || 'folder',
                        color: ws.color || '#10b981',
                        agentCount: ws.agentCount || 0,
                    }));
                    dispatch(setWorkspaces(mappedWorkspaces));
                    if (!currentWorkspace) {
                        dispatch(setCurrentWorkspace(mappedWorkspaces[0]));
                    }
                }
            } catch (e) {
                console.error("Failed to fetch workspaces", e);
                // Keep mock data if API fails
            } finally {
                setIsLoading(false);
            }
        };
        fetchWorkspaces();
    }, [dispatch, authUser]);

    const handleCreateWorkspace = async (workspaceData: { name: string; icon: string; color: string }) => {
        try {
            // Call API first
            const response = await api.createWorkspace(workspaceData as any);

            const newWorkspace: Workspace = {
                id: response.data?.id || Math.random().toString(36).substr(2, 9),
                name: workspaceData.name,
                icon: workspaceData.icon as 'folder' | 'briefcase' | 'code' | 'users',
                color: workspaceData.color,
                agentCount: 0,
            };

            dispatch(addWorkspace(newWorkspace));
            dispatch(setCurrentWorkspace(newWorkspace));
            toast.success("Workspace created!");
        } catch (e) {
            console.error("Failed to create workspace", e);
            toast.error("Failed to create workspace");
        }
    };

    const handleEditWorkspace = async (workspaceId: string, data: { name: string; color: string }) => {
        try {
            // Call API (optional - may not exist yet)
            // await api.updateWorkspace(workspaceId, data);
            
            dispatch(updateWorkspace({ id: workspaceId, data }));
            toast.success("Workspace updated!");
        } catch (e) {
            console.error("Failed to update workspace", e);
            toast.error("Failed to update workspace");
        }
    };

    const handleDeleteWorkspace = async (workspaceId: string) => {
        try {
            // Call API (optional - may not exist yet)
            // await api.deleteWorkspace(workspaceId);
            
            dispatch(removeWorkspace(workspaceId));
            toast.success("Workspace deleted!");
        } catch (e) {
            console.error("Failed to delete workspace", e);
            toast.error("Failed to delete workspace");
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
                workspaces={workspaces}
                currentWorkspace={currentWorkspace || workspaces[0]}
                onCreateWorkspace={handleCreateWorkspace}
                onEditWorkspace={handleEditWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
            />

            <AppSidebar
                user={userProfile}
                workspaces={workspaces}
                currentWorkspace={currentWorkspace || workspaces[0]}
                onSelectWorkspace={(w) => dispatch(setCurrentWorkspace(w))}
                onOpenManageWorkspaces={() => setIsManageWorkspacesOpen(true)}
            />

            <main className={cn(
                "flex-1 relative flex flex-col min-w-0 bg-[#FCFCFC] transition-all duration-500",
                "rounded-[32px] my-2 mr-2 ml-1 border border-white/5 shadow-2xl shadow-[#040408]/50 overflow-hidden"
            )}>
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
            </main>
        </div>
    );
};
