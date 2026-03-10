'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Plug } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface IntegrationNodeData {
    label: string;
    description?: string;
    service?: string;
    endpoint?: string;
    isRunning?: boolean;
    hasError?: boolean;
    [key: string]: unknown;
}

const IntegrationNode = memo(({ data, selected }: NodeProps) => {
    const nodeData = data as IntegrationNodeData;

    return (
        <div className={cn('workflow-node integration-node', selected && 'selected')}>
            <div className="workflow-node-header">
                <div className="workflow-node-icon">
                    <Plug className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="workflow-node-title">{nodeData.label || 'Integration'}</div>
                    <div className="workflow-node-subtitle">{nodeData.service || 'API'}</div>
                </div>
                {nodeData.isRunning && <div className="workflow-node-status running" />}
                {nodeData.hasError && <div className="workflow-node-status error" />}
            </div>

            {(nodeData.description || nodeData.endpoint) && (
                <div className="workflow-node-body">
                    {nodeData.endpoint && (
                        <div className="workflow-node-field">
                            <div className="workflow-node-field-label">Endpoint</div>
                            <div className="workflow-node-field-value">{nodeData.endpoint}</div>
                        </div>
                    )}
                    {nodeData.description && (
                        <div className="workflow-node-field">
                            <div className="workflow-node-field-label">Action</div>
                            <div className="workflow-node-field-value">{nodeData.description}</div>
                        </div>
                    )}
                </div>
            )}

            {/* Input handle */}
            <Handle
                type="target"
                position={Position.Left}
                id="input"
                style={{ background: '#8b5cf6' }}
            />

            {/* Output handle */}
            <Handle
                type="source"
                position={Position.Right}
                id="output"
                style={{ background: '#8b5cf6' }}
            />
        </div>
    );
});

IntegrationNode.displayName = 'IntegrationNode';

export default IntegrationNode;
