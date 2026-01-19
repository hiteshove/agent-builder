'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ActionNodeData {
    label: string;
    description?: string;
    actionType?: string;
    isRunning?: boolean;
    hasError?: boolean;
    [key: string]: unknown;
}

const ActionNode = memo(({ data, selected }: NodeProps) => {
    const nodeData = data as ActionNodeData;

    return (
        <div className={cn('workflow-node action-node', selected && 'selected')}>
            <div className="workflow-node-header">
                <div className="workflow-node-icon">
                    <Play className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="workflow-node-title">{nodeData.label || 'Action'}</div>
                    <div className="workflow-node-subtitle">Action</div>
                </div>
                {nodeData.isRunning && <div className="workflow-node-status running" />}
                {nodeData.hasError && <div className="workflow-node-status error" />}
            </div>

            {nodeData.description && (
                <div className="workflow-node-body">
                    <div className="workflow-node-field">
                        <div className="workflow-node-field-label">Action</div>
                        <div className="workflow-node-field-value">{nodeData.description}</div>
                    </div>
                </div>
            )}

            {/* Input handle */}
            <Handle
                type="target"
                position={Position.Left}
                id="input"
                style={{ background: '#3b82f6' }}
            />

            {/* Output handle */}
            <Handle
                type="source"
                position={Position.Right}
                id="output"
                style={{ background: '#3b82f6' }}
            />
        </div>
    );
});

ActionNode.displayName = 'ActionNode';

export default ActionNode;
