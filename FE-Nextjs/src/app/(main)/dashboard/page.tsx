'use client';

import React, { useState } from 'react';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { setCurrentWorkspace, addWorkspace, updateWorkspace, removeWorkspace } from '@/store/slices/workspaceSlice';
import type { Workspace } from '@/store/slices/workspaceSlice';
import { addAgent, updateAgent, removeAgent } from '@/store/slices/agentSlice';
import { ManageWorkspacesDialog } from '@/components/workspace/ManageWorkspacesDialog';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import type { Agent } from '@/types/api';
import { usePermissions } from '@/hooks/usePermissions';

export default function DashboardPage() {
    const { workspaces, currentWorkspace } = useSelector((state: RootState) => state.workspace);
    const agents = useSelector((state: RootState) => state.agent.agents);
    const dispatch = useDispatch();
    const router = useRouter();
    const [isManageWorkspacesOpen, setIsManageWorkspacesOpen] = useState(false);
    const { canCreateWorkspace, canEditWorkspace, canDeleteWorkspace } = usePermissions();

    const handleCreateWorkspace = async (workspaceData: { name: string; icon: string; color: string }) => {
        if (!canCreateWorkspace) {
            toast.error("You do not have permission to create workspaces.");
            return;
        }

        const newWorkspace: Workspace = {
            id: Math.random().toString(36).substr(2, 9),
            name: workspaceData.name,
            icon: workspaceData.icon as Workspace['icon'],
            color: workspaceData.color,
            agentCount: 0,
        };
        dispatch(addWorkspace(newWorkspace));
        dispatch(setCurrentWorkspace(newWorkspace));
        toast.success("Workspace created");
    };

    const handleEditWorkspace = (workspaceId: string, data: { name: string; color: string }) => {
        if (!canEditWorkspace) {
            toast.error("You do not have permission to edit workspaces.");
            return;
        }

        dispatch(updateWorkspace({ id: workspaceId, data }));
        toast.success("Workspace updated!");
    };

    const handleDeleteWorkspace = (workspaceId: string) => {
        if (!canDeleteWorkspace) {
            toast.error("You do not have permission to delete workspaces.");
            return;
        }

        dispatch(removeWorkspace(workspaceId));
        toast.success("Workspace deleted!");
    };

    const handleAgentCreated = (agentData: Partial<Agent>) => {
        const newAgent: Agent = {
            id: Math.random().toString(36).substr(2, 9),
            name: agentData.name || 'New Agent',
            description: agentData.description || 'A new AI agent',
            model: agentData.model || 'GPT-4o',
            status: 'idle',
            tasksCompleted: 0,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${agentData.name}`,
            role: agentData.role || 'General',
            lastActive: 'Never',
            type: agentData.type || 'chat',
        };
        dispatch(addAgent(newAgent));
        toast.success("Agent created successfully!");
    };

    const handleStartStopAgent = (agent: Agent) => {
        const newStatus = agent.status === 'running' ? 'idle' : 'running';
        dispatch(updateAgent({
            ...agent,
            status: newStatus,
            lastActive: 'Just now',
            lastActiveTimestamp: Date.now()
        }));
        toast.success(newStatus === 'running' ? `${agent.name} started` : `${agent.name} stopped`);
    };

    const handleEditAgent = (agent: Agent, data: { name: string; description: string }) => {
        dispatch(updateAgent({
            ...agent,
            name: data.name,
            description: data.description
        }));
        toast.success("Agent updated successfully!");
    };

    const handleDeleteAgent = (agent: Agent) => {
        dispatch(removeAgent(agent.id));
        toast.success(`${agent.name} deleted`);
    };

    return (
        <>
            <ManageWorkspacesDialog
                isOpen={isManageWorkspacesOpen}
                onClose={() => setIsManageWorkspacesOpen(false)}
                workspaces={workspaces}
                currentWorkspace={currentWorkspace || workspaces[0]}
                onCreateWorkspace={handleCreateWorkspace}
                onEditWorkspace={handleEditWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
                canCreateWorkspace={canCreateWorkspace}
                canEditWorkspace={canEditWorkspace}
                canDeleteWorkspace={canDeleteWorkspace}
            />

            <Dashboard
                agents={agents}
                onSelectAgent={(agent) => router.push(`/agent/${agent.id}`)}
                onCreateAgent={handleAgentCreated}
                onStartStopAgent={handleStartStopAgent}
                onEditAgent={handleEditAgent}
                onDeleteAgent={handleDeleteAgent}
                workspaces={workspaces}
                currentWorkspace={currentWorkspace || workspaces[0]}
                onSelectWorkspace={(w) => dispatch(setCurrentWorkspace(w))}
                onOpenManageWorkspaces={() => setIsManageWorkspacesOpen(true)}
            />
        </>
    );
}

