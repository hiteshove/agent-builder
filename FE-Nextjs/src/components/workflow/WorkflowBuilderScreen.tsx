'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
    ReactFlow,
    ReactFlowProvider,
    Background,
    Controls,
    MiniMap,
    applyNodeChanges,
    applyEdgeChanges,
    addEdge,
    Node,
    Edge,
    NodeChange,
    EdgeChange,
    Connection,
    useReactFlow,
    BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './workflow-builder.css';

import { ArrowLeft, Save, Play, Settings, Loader2, GitBranch } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getMockWorkflowInitialEdges, getMockWorkflowInitialNodes } from '@/lib/mock-data/workflow';

import { NodePanel } from './NodePanel';
import { PropertiesPanel } from './PropertiesPanel';
import { customNodeTypes } from './custom-nodes';
import type { Workflow } from './Workflows';

export type BuilderMode = 'create' | 'edit' | 'run';

interface WorkflowSaveData {
    name?: string;
    nodes?: number;
    status?: 'active' | 'inactive' | 'draft';
}

interface WorkflowBuilderScreenProps {
    workflow?: Workflow | null;
    mode: BuilderMode;
    onBack: () => void;
    onSave?: (workflow: WorkflowSaveData, nodes: Node[], edges: Edge[]) => void;
    onOpenSettings?: () => void;
    initialNodes?: Node[];
    initialEdges?: Edge[];
}

const FlowCanvas: React.FC<{
    mode: BuilderMode;
    workflow?: Workflow | null;
    onNodeSelect: (node: Node | null) => void;
    nodes: Node[];
    edges: Edge[];
    setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
    setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
    showMinimap?: boolean;
    showGrid?: boolean;
    snapToGrid?: boolean;
    gridSize?: number;
}> = ({ mode, onNodeSelect, nodes, edges, setNodes, setEdges, showMinimap = true, showGrid = true, snapToGrid = true, gridSize = 20 }) => {
    const { screenToFlowPosition } = useReactFlow();
    const [isAnimating, setIsAnimating] = useState(mode === 'run');

    useEffect(() => {
        if (mode === 'run') {
            setIsAnimating(true);
            setEdges(eds => eds.map(e => ({ ...e, animated: true })));
        } else {
            setIsAnimating(false);
            setEdges(eds => eds.map(e => ({ ...e, animated: false })));
        }
    }, [mode, setEdges]);

    const onNodesChange = useCallback(
        (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
        [setNodes]
    );

    const onEdgesChange = useCallback(
        (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
        [setEdges]
    );

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: isAnimating }, eds)),
        [setEdges, isAnimating]
    );

    const onNodeClick = useCallback(
        (_: React.MouseEvent, node: Node) => {
            onNodeSelect(node);
        },
        [onNodeSelect]
    );

    const onPaneClick = useCallback(() => {
        onNodeSelect(null);
    }, [onNodeSelect]);

    const onDragOver = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault();

            const data = event.dataTransfer.getData('application/reactflow');
            if (!data) return;

            const { type, label } = JSON.parse(data);

            const position = screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            });

            const newNode: Node = {
                id: `${type}-${Date.now()}`,
                type,
                position,
                data: { label, description: '' },
            };

            setNodes((nds) => nds.concat(newNode));
        },
        [screenToFlowPosition, setNodes]
    );

    const nodeColor = (node: Node) => {
        switch (node.type) {
            case 'trigger': return '#10b981';
            case 'action': return '#3b82f6';
            case 'logic': return '#f59e0b';
            case 'integration': return '#8b5cf6';
            case 'end': return '#6b7280';
            default: return '#6366f1';
        }
    };

    return (
        <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onDragOver={onDragOver}
            onDrop={onDrop}
            nodeTypes={customNodeTypes}
            fitView
            attributionPosition="bottom-left"
            className="workflow-canvas"
            connectionLineStyle={{ stroke: '#10b981', strokeWidth: 3 }}
            connectionRadius={30}
            snapToGrid={snapToGrid}
            snapGrid={[gridSize, gridSize]}
            defaultEdgeOptions={{
                type: 'smoothstep',
                style: { stroke: '#6366f1', strokeWidth: 3 },
            }}
        >
            {showGrid && (
                <Background variant={BackgroundVariant.Dots} gap={gridSize} size={1} color="#2d2d44" />
            )}
            <Controls />
            {showMinimap && (
                <MiniMap
                    nodeColor={nodeColor}
                    maskColor="rgba(99, 102, 241, 0.1)"
                    style={{ background: '#1e1e2d' }}
                />
            )}

            {nodes.length === 1 && mode === 'create' && (
                <div className="canvas-empty-state">
                    <div className="canvas-empty-icon">
                        <GitBranch className="w-8 h-8" />
                    </div>
                    <h3 className="canvas-empty-title">Design your workflow</h3>
                    <p className="canvas-empty-description">
                        Drag nodes from the left panel onto the canvas, then connect them to create your automation.
                    </p>
                </div>
            )}
        </ReactFlow>
    );
};

export const WorkflowBuilderScreen: React.FC<WorkflowBuilderScreenProps> = ({
    workflow,
    mode,
    onBack,
    onSave,
    onOpenSettings,
    initialNodes,
    initialEdges,
}) => {
    const [selectedNode, setSelectedNode] = useState<Node | null>(null);
    const [showPropertiesPanel, setShowPropertiesPanel] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isRunning, setIsRunning] = useState(mode === 'run');
    const [workflowName, setWorkflowName] = useState(workflow?.name || 'New Workflow');

    const [nodes, setNodes] = useState<Node[]>(() => getMockWorkflowInitialNodes(mode, initialNodes));
    const [edges, setEdges] = useState<Edge[]>(() => getMockWorkflowInitialEdges(mode, initialEdges));

    const handleNodeSelect = useCallback((node: Node | null) => {
        setSelectedNode(node);
        setShowPropertiesPanel(!!node);
    }, []);

    const handleNodeUpdate = useCallback((nodeId: string, data: Record<string, unknown>) => {
        setNodes((nds) =>
            nds.map((node) =>
                node.id === nodeId
                    ? { ...node, data: { ...node.data, ...data } }
                    : node
            )
        );
    }, []);

    const handleNodeDelete = useCallback((nodeId: string) => {
        setNodes((nds) => nds.filter((node) => node.id !== nodeId));
        setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
        setSelectedNode(null);
        setShowPropertiesPanel(false);
        toast.success('Node deleted');
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 500));
            onSave?.({
                ...workflow,
                name: workflowName,
                nodes: nodes.length
            }, nodes, edges);
            toast.success('Workflow saved successfully!');
        } catch {
            toast.error('Failed to save workflow');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRun = async () => {
        setIsRunning(true);
        setEdges(eds => eds.map(e => ({ ...e, animated: true })));
        toast.success('Workflow execution started!');

        // Simulate running
        await new Promise(resolve => setTimeout(resolve, 3000));

        setIsRunning(false);
        setEdges(eds => eds.map(e => ({ ...e, animated: false })));
        toast.success('Workflow completed!');
    };

    const handleTestNode = (nodeId: string) => {
        toast.info(`Testing node: ${nodeId}`);
    };

    const getStatusBadge = () => {
        if (isRunning) return { label: 'Running', className: 'running' };
        if (mode === 'create') return { label: 'Draft', className: 'draft' };
        if (workflow?.status === 'active') return { label: 'Active', className: 'active' };
        return { label: 'Draft', className: 'draft' };
    };

    const status = getStatusBadge();

    return (
        <div className="flex flex-col h-screen bg-[#1a1a2e] overflow-hidden">
            {/* Header */}
            <header className="builder-header">
                <div className="builder-header-left">
                    <button onClick={onBack} className="builder-back-btn">
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="builder-title">
                        <input
                            type="text"
                            value={workflowName}
                            onChange={(e) => setWorkflowName(e.target.value)}
                            className="builder-title-main bg-transparent border-none outline-none focus:ring-0"
                            placeholder="Workflow name"
                        />
                        <span className="builder-title-sub">
                            {nodes.length} nodes • {edges.length} connections
                        </span>
                    </div>
                    <span className={cn('builder-status', status.className)}>
                        {isRunning && <Loader2 className="w-3 h-3 animate-spin mr-1" />}
                        {status.label}
                    </span>
                </div>

                <div className="builder-header-right">
                    <button
                        onClick={onOpenSettings}
                        className="builder-action-btn secondary"
                    >
                        <Settings className="w-4 h-4" />
                        Settings
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="builder-action-btn secondary"
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                        onClick={handleRun}
                        disabled={isRunning || nodes.length < 2}
                        className="builder-action-btn primary"
                    >
                        {isRunning ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Play className="w-4 h-4" />
                        )}
                        {isRunning ? 'Running...' : 'Run'}
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel - Node Library */}
                <NodePanel />

                {/* Canvas */}
                <div className="flex-1 relative">
                    <ReactFlowProvider>
                        <FlowCanvas
                            mode={mode}
                            workflow={workflow}
                            onNodeSelect={handleNodeSelect}
                            nodes={nodes}
                            edges={edges}
                            setNodes={setNodes}
                            setEdges={setEdges}
                        />
                    </ReactFlowProvider>
                </div>

                {/* Right Panel - Properties */}
                <AnimatePresence>
                    {showPropertiesPanel && (
                        <motion.div
                            initial={{ x: 320, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 320, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        >
                            <PropertiesPanel
                                selectedNode={selectedNode}
                                onClose={() => {
                                    setShowPropertiesPanel(false);
                                    setSelectedNode(null);
                                }}
                                onNodeUpdate={handleNodeUpdate}
                                onNodeDelete={handleNodeDelete}
                                onNodeTest={handleTestNode}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default WorkflowBuilderScreen;
