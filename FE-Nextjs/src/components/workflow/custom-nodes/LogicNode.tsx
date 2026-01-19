'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LogicNodeData {
    label: string;
    description?: string;
    condition?: string;
    isRunning?: boolean;
    [key: string]: unknown;
}

const LogicNode = memo(({ data, selected }: NodeProps) => {
    const nodeData = data as LogicNodeData;

    return (
        <div className={cn('workflow-node logic-node', selected && 'selected')}>
            <div className="workflow-node-header">
                <div className="workflow-node-icon">
                    <GitBranch className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="workflow-node-title">{nodeData.label || 'Condition'}</div>
                    <div className="workflow-node-subtitle">Logic</div>
                </div>
                {nodeData.isRunning && <div className="workflow-node-status running" />}
            </div>

            {nodeData.condition && (
                <div className="workflow-node-body">
                    <div className="workflow-node-field">
                        <div className="workflow-node-field-label">Condition</div>
                        <div className="workflow-node-field-value">{nodeData.condition}</div>
                    </div>
                </div>
            )}

            {/* Input handle */}
            <Handle
                type="target"
                position={Position.Left}
                id="input"
                style={{ background: '#f59e0b' }}
            />

            {/* True output */}
            <Handle
                type="source"
                position={Position.Right}
                id="true"
                style={{ background: '#10b981', top: '35%' }}
            />

            {/* False output */}
            <Handle
                type="source"
                position={Position.Right}
                id="false"
                style={{ background: '#ef4444', top: '65%' }}
            />
        </div>
    );
});

LogicNode.displayName = 'LogicNode';

export default LogicNode;
