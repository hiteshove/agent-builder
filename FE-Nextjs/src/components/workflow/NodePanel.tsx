'use client';

import React, { useState } from 'react';
import {
    Search,
    Zap,
    Play,
    GitBranch,
    Plug,
    GripVertical,
    ChevronDown,
    Mail,
    Clock,
    Webhook,
    MessageSquare,
    Database,
    Code,
    Send,
    Filter,
    Merge,
    Split,
    Slack,
    Github,
    CircleStop,
    CheckCircle2,
    XCircle,
    Flag
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NodeItem {
    id: string;
    name: string;
    description: string;
    type: 'trigger' | 'action' | 'logic' | 'integration' | 'end';
    icon: React.ElementType;
    accentColor?: string;
}

interface NodeCategory {
    id: string;
    name: string;
    icon: React.ElementType;
    color: string;
    nodes: NodeItem[];
}

const nodeCategories: NodeCategory[] = [
    {
        id: 'triggers',
        name: 'Triggers',
        icon: Zap,
        color: '#10b981',
        nodes: [
            { id: 'webhook', name: 'Webhook', description: 'HTTP webhook trigger', type: 'trigger', icon: Webhook },
            { id: 'schedule', name: 'Schedule', description: 'Cron/time-based trigger', type: 'trigger', icon: Clock },
            { id: 'email-trigger', name: 'Email Received', description: 'When email arrives', type: 'trigger', icon: Mail },
            { id: 'form-submit', name: 'Form Submit', description: 'On form submission', type: 'trigger', icon: MessageSquare },
        ],
    },
    {
        id: 'actions',
        name: 'Actions',
        icon: Play,
        color: '#3b82f6',
        nodes: [
            { id: 'send-email', name: 'Send Email', description: 'Send an email', type: 'action', icon: Send },
            { id: 'http-request', name: 'HTTP Request', description: 'Make API call', type: 'action', icon: Code },
            { id: 'database', name: 'Database', description: 'Query database', type: 'action', icon: Database },
            { id: 'delay', name: 'Delay', description: 'Wait for time', type: 'action', icon: Clock },
        ],
    },
    {
        id: 'logic',
        name: 'Logic',
        icon: GitBranch,
        color: '#f59e0b',
        nodes: [
            { id: 'condition', name: 'IF Condition', description: 'Branch based on condition', type: 'logic', icon: GitBranch },
            { id: 'filter', name: 'Filter', description: 'Filter data', type: 'logic', icon: Filter },
            { id: 'merge', name: 'Merge', description: 'Combine branches', type: 'logic', icon: Merge },
            { id: 'split', name: 'Split', description: 'Split into branches', type: 'logic', icon: Split },
        ],
    },
    {
        id: 'integrations',
        name: 'Integrations',
        icon: Plug,
        color: '#8b5cf6',
        nodes: [
            { id: 'slack', name: 'Slack', description: 'Send Slack message', type: 'integration', icon: Slack },
            { id: 'github', name: 'GitHub', description: 'GitHub actions', type: 'integration', icon: Github },
            { id: 'openai', name: 'OpenAI', description: 'AI completion', type: 'integration', icon: Code },
            { id: 'custom-api', name: 'Custom API', description: 'Any REST API', type: 'integration', icon: Plug },
        ],
    },
    {
        id: 'end-nodes',
        name: 'End Nodes',
        icon: Flag,
        color: '#6b7280',
        nodes: [
            { id: 'end', name: 'End', description: 'Terminate workflow', type: 'end', icon: CircleStop, accentColor: '#6b7280' },
            { id: 'complete', name: 'Complete', description: 'Success completion', type: 'end', icon: CheckCircle2, accentColor: '#10b981' },
            { id: 'error', name: 'Error', description: 'Error termination', type: 'end', icon: XCircle, accentColor: '#ef4444' },
        ],
    },
];

interface NodePanelProps {
    onDragStart?: (event: React.DragEvent, nodeData: { type: string; nodeType: string; label: string }) => void;
}

export const NodePanel: React.FC<NodePanelProps> = ({ onDragStart }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedCategories, setExpandedCategories] = useState<string[]>(
        nodeCategories.map(c => c.id)
    );

    const toggleCategory = (categoryId: string) => {
        setExpandedCategories(prev =>
            prev.includes(categoryId)
                ? prev.filter(id => id !== categoryId)
                : [...prev, categoryId]
        );
    };

    const handleDragStart = (event: React.DragEvent, node: NodeItem) => {
        const nodeData = {
            type: node.type,
            nodeType: node.id,
            label: node.name,
        };

        event.dataTransfer.setData('application/reactflow', JSON.stringify(nodeData));
        event.dataTransfer.effectAllowed = 'move';

        onDragStart?.(event, nodeData);
    };

    const filteredCategories = nodeCategories.map(category => ({
        ...category,
        nodes: category.nodes.filter(node =>
            node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            node.description.toLowerCase().includes(searchQuery.toLowerCase())
        ),
    })).filter(category => category.nodes.length > 0);

    return (
        <div className="node-panel">
            <div className="node-panel-header">
                <h2 className="node-panel-title">Node Library</h2>
                <p className="node-panel-subtitle">Drag nodes to the canvas</p>
            </div>

            <div className="node-panel-search">
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                        type="text"
                        placeholder="Search nodes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9"
                    />
                </div>
            </div>

            <div className="node-panel-content">
                {filteredCategories.map((category) => {
                    const CategoryIcon = category.icon;
                    const isExpanded = expandedCategories.includes(category.id);

                    return (
                        <div key={category.id} className="node-category">
                            <button
                                onClick={() => toggleCategory(category.id)}
                                className="node-category-header w-full"
                            >
                                <div className="flex items-center gap-2">
                                    <CategoryIcon
                                        className="w-3.5 h-3.5"
                                        style={{ color: category.color }}
                                    />
                                    <span className="node-category-title">{category.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="node-category-count">{category.nodes.length}</span>
                                    <ChevronDown
                                        className={cn(
                                            "w-3.5 h-3.5 text-white/30 transition-transform",
                                            !isExpanded && "-rotate-90"
                                        )}
                                    />
                                </div>
                            </button>

                            {isExpanded && (
                                <div className="mt-2">
                                    {category.nodes.map((node) => {
                                        const NodeIcon = node.icon;
                                        // Use accentColor for end nodes, otherwise use CSS class
                                        const iconStyle = node.accentColor
                                            ? { background: `linear-gradient(135deg, ${node.accentColor}, ${node.accentColor}dd)` }
                                            : undefined;
                                        return (
                                            <div
                                                key={node.id}
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, node)}
                                                className="node-item"
                                            >
                                                <div
                                                    className={cn('node-item-icon', !node.accentColor && node.type)}
                                                    style={iconStyle}
                                                >
                                                    <NodeIcon className="w-4 h-4" />
                                                </div>
                                                <div className="node-item-content">
                                                    <div className="node-item-name">{node.name}</div>
                                                    <div className="node-item-description">{node.description}</div>
                                                </div>
                                                <GripVertical className="w-4 h-4 node-item-drag-handle" />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}

                {filteredCategories.length === 0 && (
                    <div className="text-center py-8">
                        <p className="text-white/40 text-sm">No nodes found</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NodePanel;
