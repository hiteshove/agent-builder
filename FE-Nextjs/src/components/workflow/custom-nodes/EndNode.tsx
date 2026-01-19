'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Flag, CheckCircle2, XCircle, CircleStop } from 'lucide-react';
import { cn } from '@/lib/utils';

export type EndNodeVariant = 'end' | 'complete' | 'error';

export interface EndNodeData {
    label?: string;
    variant?: EndNodeVariant;
    isComplete?: boolean;
    [key: string]: unknown;
}

const getVariantConfig = (label?: string, variant?: EndNodeVariant) => {
    // Determine variant from explicit prop or from label
    const effectiveVariant = variant ||
        (label?.toLowerCase().includes('complete') ? 'complete' :
            label?.toLowerCase().includes('error') ? 'error' : 'end');

    switch (effectiveVariant) {
        case 'complete':
            return {
                icon: CheckCircle2,
                accentColor: '#10b981',
                borderColor: '#10b981',
                bgGradient: 'linear-gradient(135deg, #10b981, #059669)',
                subtitle: 'Success',
                className: 'complete-node',
            };
        case 'error':
            return {
                icon: XCircle,
                accentColor: '#ef4444',
                borderColor: '#ef4444',
                bgGradient: 'linear-gradient(135deg, #ef4444, #dc2626)',
                subtitle: 'Error',
                className: 'error-node',
            };
        case 'end':
        default:
            return {
                icon: CircleStop,
                accentColor: '#6b7280',
                borderColor: '#6b7280',
                bgGradient: 'linear-gradient(135deg, #6b7280, #4b5563)',
                subtitle: 'Finish',
                className: 'end-node',
            };
    }
};

const EndNode = memo(({ data, selected }: NodeProps) => {
    const nodeData = data as EndNodeData;
    const config = getVariantConfig(nodeData.label, nodeData.variant);
    const Icon = config.icon;

    return (
        <div
            className={cn('workflow-node', config.className, selected && 'selected')}
            style={{
                '--node-accent-color': config.accentColor,
                borderTop: `2px solid ${config.borderColor}`,
            } as React.CSSProperties}
        >
            <div className="workflow-node-header">
                <div
                    className="workflow-node-icon"
                    style={{ background: config.bgGradient }}
                >
                    <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="workflow-node-title">{nodeData.label || 'End'}</div>
                    <div className="workflow-node-subtitle">{config.subtitle}</div>
                </div>
                {nodeData.isComplete && <div className="workflow-node-status" />}
            </div>

            {/* Input handle only - end nodes don't have outputs */}
            <Handle
                type="target"
                position={Position.Left}
                id="input"
                style={{
                    background: '#1e1e2d',
                    borderColor: config.accentColor,
                }}
            />
        </div>
    );
});

EndNode.displayName = 'EndNode';

export default EndNode;
