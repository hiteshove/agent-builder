'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, Play, Settings } from 'lucide-react';
import { Node } from '@xyflow/react';
import { cn } from '@/lib/utils';

interface PropertiesPanelProps {
    selectedNode: Node | null;
    onClose: () => void;
    onNodeUpdate: (nodeId: string, data: Record<string, unknown>) => void;
    onNodeDelete: (nodeId: string) => void;
    onNodeTest?: (nodeId: string) => void;
}

interface FieldConfig {
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'select';
    placeholder?: string;
    options?: { value: string; label: string }[];
}

const getFieldsForNodeType = (nodeType: string): FieldConfig[] => {
    const commonFields: FieldConfig[] = [
        { key: 'label', label: 'Node Name', type: 'text', placeholder: 'Enter node name' },
        { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe what this node does' },
    ];

    switch (nodeType) {
        case 'trigger':
            return [
                ...commonFields,
                {
                    key: 'triggerType',
                    label: 'Trigger Type',
                    type: 'select',
                    options: [
                        { value: 'webhook', label: 'Webhook' },
                        { value: 'schedule', label: 'Schedule' },
                        { value: 'email', label: 'Email' },
                        { value: 'form', label: 'Form Submit' },
                    ]
                },
            ];
        case 'action':
            return [
                ...commonFields,
                {
                    key: 'actionType',
                    label: 'Action Type',
                    type: 'select',
                    options: [
                        { value: 'email', label: 'Send Email' },
                        { value: 'http', label: 'HTTP Request' },
                        { value: 'database', label: 'Database Query' },
                        { value: 'delay', label: 'Delay' },
                    ]
                },
            ];
        case 'logic':
            return [
                ...commonFields,
                { key: 'condition', label: 'Condition', type: 'textarea', placeholder: 'e.g., data.value > 100' },
            ];
        case 'integration':
            return [
                ...commonFields,
                { key: 'service', label: 'Service', type: 'text', placeholder: 'e.g., Slack, GitHub' },
                { key: 'endpoint', label: 'Endpoint', type: 'text', placeholder: 'API endpoint' },
            ];
        case 'end':
            return [
                { key: 'label', label: 'Node Name', type: 'text', placeholder: 'Enter node name' },
            ];
        default:
            return commonFields;
    }
};

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
    selectedNode,
    onClose,
    onNodeUpdate,
    onNodeDelete,
    onNodeTest,
}) => {
    const [formData, setFormData] = useState<Record<string, string>>({});

    useEffect(() => {
        if (selectedNode) {
            const data = selectedNode.data as Record<string, unknown>;
            const newFormData: Record<string, string> = {};
            Object.entries(data).forEach(([key, value]) => {
                if (typeof value === 'string') {
                    newFormData[key] = value;
                }
            });
            setFormData(newFormData);
        }
    }, [selectedNode]);

    if (!selectedNode) {
        return (
            <div className="properties-panel">
                <div className="properties-panel-header">
                    <h3 className="properties-panel-title">Properties</h3>
                </div>
                <div className="properties-panel-content flex items-center justify-center">
                    <div className="text-center">
                        <Settings className="w-10 h-10 mx-auto mb-3 text-white/20" />
                        <p className="text-white/40 text-sm">Select a node to view properties</p>
                    </div>
                </div>
            </div>
        );
    }

    const nodeType = selectedNode.type || 'action';
    const fields = getFieldsForNodeType(nodeType);

    const handleFieldChange = (key: string, value: string) => {
        const newFormData = { ...formData, [key]: value };
        setFormData(newFormData);
        onNodeUpdate(selectedNode.id, newFormData);
    };

    const handleDelete = () => {
        onNodeDelete(selectedNode.id);
        onClose();
    };

    const handleTest = () => {
        onNodeTest?.(selectedNode.id);
    };

    const getNodeTypeLabel = (type: string) => {
        switch (type) {
            case 'trigger': return 'Trigger';
            case 'action': return 'Action';
            case 'logic': return 'Logic';
            case 'integration': return 'Integration';
            case 'end': return 'End';
            default: return 'Node';
        }
    };

    const getNodeTypeColor = (type: string) => {
        switch (type) {
            case 'trigger': return '#10b981';
            case 'action': return '#3b82f6';
            case 'logic': return '#f59e0b';
            case 'integration': return '#8b5cf6';
            case 'end': return '#6b7280';
            default: return '#6366f1';
        }
    };

    return (
        <div className="properties-panel">
            <div className="properties-panel-header">
                <div className="flex items-center gap-3">
                    <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ background: `${getNodeTypeColor(nodeType)}20` }}
                    >
                        <div
                            className="w-3 h-3 rounded-full"
                            style={{ background: getNodeTypeColor(nodeType) }}
                        />
                    </div>
                    <div>
                        <h3 className="properties-panel-title">{formData.label || 'Untitled'}</h3>
                        <p className="text-xs text-white/50">{getNodeTypeLabel(nodeType)}</p>
                    </div>
                </div>
                <button onClick={onClose} className="properties-panel-close">
                    <X className="w-4 h-4" />
                </button>
            </div>

            <div className="properties-panel-content">
                {fields.map((field) => (
                    <div key={field.key} className="properties-field">
                        <label className="properties-field-label">{field.label}</label>
                        {field.type === 'textarea' ? (
                            <textarea
                                value={formData[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                placeholder={field.placeholder}
                                className="properties-field-input"
                                rows={3}
                                style={{ resize: 'none' }}
                            />
                        ) : field.type === 'select' ? (
                            <select
                                value={formData[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="properties-field-select"
                            >
                                <option value="">Select...</option>
                                {field.options?.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <input
                                type="text"
                                value={formData[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                placeholder={field.placeholder}
                                className="properties-field-input"
                            />
                        )}
                    </div>
                ))}
            </div>

            <div className="properties-actions">
                {nodeType !== 'end' && onNodeTest && (
                    <button onClick={handleTest} className="properties-btn properties-btn-primary">
                        <Play className="w-4 h-4 mr-2" />
                        Test
                    </button>
                )}
                <button onClick={handleDelete} className="properties-btn properties-btn-danger">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                </button>
            </div>
        </div>
    );
};

export default PropertiesPanel;
