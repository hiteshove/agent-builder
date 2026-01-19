'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TriggerNodeData {
    label: string;
    description?: string;
    triggerType?: string;
    isRunning?: boolean;
    [key: string]: unknown;
}

const TriggerNode = memo(({ data, selected }: NodeProps) => {
    const nodeData = data as TriggerNodeData;

    return (
        <div className={cn('workflow-node trigger-node', selected && 'selected')}>
            <div className="workflow-node-header">
                <div className="workflow-node-icon">
                    <Zap className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="workflow-node-title">{nodeData.label || 'Trigger'}</div>
                    <div className="workflow-node-subtitle">Trigger</div>
                </div>
                {nodeData.isRunning && <div className="workflow-node-status running" />}
            </div>

            {nodeData.description && (
                <div className="workflow-node-body">
                    <div className="workflow-node-field">
                        <div className="workflow-node-field-label">When</div>
                        <div className="workflow-node-field-value">{nodeData.description}</div>
                    </div>
                </div>
            )}

            {/* Output handle only - triggers don't have inputs */}
            <Handle
                type="source"
                position={Position.Right}
                id="output"
                style={{ background: '#10b981' }}
            />
        </div>
    );
});

TriggerNode.displayName = 'TriggerNode';

export default TriggerNode;
