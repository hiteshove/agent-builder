'use client';

import React, { useState } from 'react';
import { Workflows, Workflow } from '@/components/workflow/Workflows';
import { CreateWorkflowDialog } from '@/components/CreateWorkflowDialog';
import { toast } from 'sonner';

export default function WorkflowsPage() {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);

    const handleCreateWorkflow = () => {
        setEditingWorkflow(null);
        setIsDialogOpen(true);
    };

    const handleEditWorkflow = (workflow: Workflow) => {
        setEditingWorkflow(workflow);
        setIsDialogOpen(true);
    };

    const handleDialogClose = () => {
        setIsDialogOpen(false);
        setEditingWorkflow(null);
    };

    const handleWorkflowSave = (data: { name: string; description: string; color: string }) => {
        if (editingWorkflow) {
            toast.success(`Workflow "${data.name}" updated successfully!`);
        } else {
            toast.success(`Workflow "${data.name}" created successfully!`);
        }
        // Here you would update Redux or call API
    };

    return (
        <>
            <Workflows
                onCreateWorkflow={handleCreateWorkflow}
                onEditWorkflow={handleEditWorkflow}
            />

            <CreateWorkflowDialog
                isOpen={isDialogOpen}
                onClose={handleDialogClose}
                onCreate={handleWorkflowSave}
                editData={editingWorkflow ? {
                    id: editingWorkflow.id,
                    name: editingWorkflow.name,
                    description: editingWorkflow.description,
                    color: editingWorkflow.color,
                } : null}
            />
        </>
    );
}
