'use client';

import React, { useState, useCallback } from 'react';
import { Node, Edge } from '@xyflow/react';
import { Workflows, Workflow } from '@/components/workflow/Workflows';
import { WorkflowBuilderScreen, BuilderMode } from '@/components/workflow/WorkflowBuilderScreen';
import { CreateWorkflowDialog } from '@/components/CreateWorkflowDialog';
import { WorkflowSettingsDialog } from '@/components/workflow/WorkflowSettingsDialog';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
    addWorkflow,
    updateWorkflow,
    removeWorkflow,
    duplicateWorkflow,
    setCurrentWorkflow,
    WorkflowData,
} from '@/store/slices/workflowSlice';

interface WorkflowFormData {
    name: string;
    description: string;
    color: string;
    template?: string;
}

// Convert WorkflowData to the Workflow type used by Workflows component
const toWorkflowListItem = (data: WorkflowData): Workflow => ({
    id: data.id,
    name: data.name,
    description: data.description,
    nodes: data.nodes.length,
    lastRun: data.lastRun,
    status: data.status,
    color: data.color,
    createdAt: data.createdAt,
});

export default function WorkflowsPage() {
    const dispatch = useAppDispatch();
    const { workflows, currentWorkflow } = useAppSelector(state => state.workflow);

    // Dialog state
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [editingWorkflow, setEditingWorkflow] = useState<WorkflowData | null>(null);

    // Builder state
    const [showBuilder, setShowBuilder] = useState(false);
    const [builderMode, setBuilderMode] = useState<BuilderMode>('create');

    // Create workflow: show dialog first
    const handleCreateWorkflow = useCallback(() => {
        setEditingWorkflow(null);
        setIsDialogOpen(true);
    }, []);

    // Edit workflow: show dialog first to edit details, then open builder
    const handleEditWorkflow = useCallback((workflow: Workflow) => {
        const fullWorkflow = workflows.find(w => w.id === workflow.id);
        if (fullWorkflow) {
            setEditingWorkflow(fullWorkflow);
            setIsDialogOpen(true);
        }
    }, [workflows]);

    // Run workflow: open builder directly in run mode
    const handleRunWorkflow = useCallback((workflow: Workflow) => {
        const fullWorkflow = workflows.find(w => w.id === workflow.id);
        if (fullWorkflow) {
            dispatch(setCurrentWorkflow(fullWorkflow));
            setBuilderMode('run');
            setShowBuilder(true);
        }
    }, [workflows, dispatch]);

    // Delete workflow
    const handleDeleteWorkflow = useCallback((workflowId: string) => {
        dispatch(removeWorkflow(workflowId));
        toast.success('Workflow deleted');
    }, [dispatch]);

    // Duplicate workflow
    const handleDuplicateWorkflow = useCallback((workflowId: string) => {
        dispatch(duplicateWorkflow(workflowId));
        toast.success('Workflow duplicated');
    }, [dispatch]);

    // Dialog close
    const handleDialogClose = useCallback(() => {
        setIsDialogOpen(false);
        setEditingWorkflow(null);
    }, []);

    // Dialog complete: open the workflow builder
    const handleDialogComplete = useCallback((data: WorkflowFormData) => {
        setIsDialogOpen(false);

        if (editingWorkflow) {
            // Editing existing workflow
            const updatedWorkflow: WorkflowData = {
                ...editingWorkflow,
                name: data.name,
                description: data.description,
                color: data.color,
            };
            dispatch(updateWorkflow(updatedWorkflow));
            dispatch(setCurrentWorkflow(updatedWorkflow));
            setBuilderMode('edit');
            toast.info(`Opening "${data.name}" for editing...`);
        } else {
            // Creating new workflow
            const newWorkflow: WorkflowData = {
                id: `workflow-${Date.now()}`,
                name: data.name,
                description: data.description,
                color: data.color,
                template: data.template,
                nodes: [],
                edges: [],
                status: 'draft',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            dispatch(addWorkflow(newWorkflow));
            dispatch(setCurrentWorkflow(newWorkflow));
            setBuilderMode('create');
            toast.success(`Created "${data.name}"! Now design your workflow.`);
        }

        setShowBuilder(true);
        setEditingWorkflow(null);
    }, [editingWorkflow, dispatch]);

    // Builder back: return to workflows list
    const handleBuilderBack = useCallback(() => {
        setShowBuilder(false);
        dispatch(setCurrentWorkflow(null));
    }, [dispatch]);

    // Builder save
    const handleBuilderSave = useCallback((
        workflowUpdates: { name?: string; nodes?: number; status?: 'active' | 'inactive' | 'draft' },
        nodes: Node[],
        edges: Edge[]
    ) => {
        if (currentWorkflow) {
            const updatedWorkflow: WorkflowData = {
                ...currentWorkflow,
                name: workflowUpdates.name || currentWorkflow.name,
                status: workflowUpdates.status || currentWorkflow.status,
                nodes,
                edges,
                updatedAt: new Date().toISOString(),
            };
            dispatch(updateWorkflow(updatedWorkflow));
            dispatch(setCurrentWorkflow(updatedWorkflow));
            toast.success(`Workflow "${updatedWorkflow.name}" saved!`);
        }
    }, [currentWorkflow, dispatch]);

    // Open settings
    const handleOpenSettings = useCallback(() => {
        setIsSettingsOpen(true);
    }, []);

    // Show builder in full screen mode
    if (showBuilder && currentWorkflow) {
        return (
            <WorkflowBuilderScreen
                workflow={toWorkflowListItem(currentWorkflow)}
                mode={builderMode}
                onBack={handleBuilderBack}
                onSave={handleBuilderSave}
                onOpenSettings={handleOpenSettings}
                initialNodes={currentWorkflow.nodes}
                initialEdges={currentWorkflow.edges}
            />
        );
    }

    // Show workflows list with dialog
    return (
        <>
            <Workflows
                workflows={workflows.map(toWorkflowListItem)}
                onCreateWorkflow={handleCreateWorkflow}
                onEditWorkflow={handleEditWorkflow}
                onRunWorkflow={handleRunWorkflow}
                onDeleteWorkflow={handleDeleteWorkflow}
                onDuplicateWorkflow={handleDuplicateWorkflow}
            />

            <CreateWorkflowDialog
                isOpen={isDialogOpen}
                onClose={handleDialogClose}
                onCreate={handleDialogComplete}
                editData={editingWorkflow ? {
                    id: editingWorkflow.id,
                    name: editingWorkflow.name,
                    description: editingWorkflow.description,
                    color: editingWorkflow.color,
                } : null}
            />

            <WorkflowSettingsDialog
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
            />
        </>
    );
}
