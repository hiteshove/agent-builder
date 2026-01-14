'use client';

import { useState, useCallback, useEffect, type ReactNode } from 'react';
import { 
  ReactFlow, 
  ReactFlowProvider,
  Background, 
  Controls, 
  applyNodeChanges, 
  applyEdgeChanges, 
  addEdge, 
  Node, 
  Edge, 
  NodeChange, 
  EdgeChange, 
  Connection,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Zap, GitBranch, PlayCircle, Flag } from 'lucide-react';
import { WorkflowSidebar } from './WorkflowSidebar';
import { triggers, actions, logic } from './constants';

const getRandomElement = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

const getLabelWithIcon = (text: string, category: 'trigger' | 'action' | 'logic' | 'end'): ReactNode => {
  const Icon =
    category === 'trigger' ? Zap :
    category === 'logic' ? GitBranch :
    category === 'action' ? PlayCircle :
    Flag;
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <Icon className="w-4 h-4 text-slate-600" />
      <span className="font-medium">{text}</span>
    </div>
  );
};

const generateRandomFlow = () => {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  let nodeId = 1;

  // 1. Start Node (Trigger)
  const startNodeId = `n${nodeId++}`;
  const startLabel = getRandomElement(triggers);
  nodes.push({
    id: startNodeId,
    position: { x: 50, y: 200 },
    data: { label: getLabelWithIcon(startLabel, 'trigger') },
    type: 'input',
    style: { background: '#ecfdf5', border: '1px solid #10b981', fontWeight: 'bold' }
  });

  // 2. Generate 2-4 Middle Layers
  const numLayers = Math.floor(Math.random() * 3) + 2; // 2 to 4 layers
  let previousLayerIds = [startNodeId];

  for (let layer = 0; layer < numLayers; layer++) {
    const numNodesInLayer = Math.floor(Math.random() * 2) + 1; // 1 to 2 nodes per layer
    const currentLayerIds: string[] = [];
    
    for (let i = 0; i < numNodesInLayer; i++) {
      const id = `n${nodeId++}`;
      const isLogic = Math.random() > 0.6;
      const label = isLogic ? getRandomElement(logic) : getRandomElement(actions);
      
      nodes.push({
        id,
        position: { x: 250 * (layer + 1) + 50, y: 100 * i + 150 + (Math.random() * 50) },
        data: { label: getLabelWithIcon(label, isLogic ? 'logic' : 'action') },
        style: isLogic 
          ? { background: '#fffbeb', border: '1px solid #f59e0b' }
          : { background: '#fff', border: '1px solid #e2e8f0' }
      });
      currentLayerIds.push(id);

      // Connect from previous layer
      const randomParent = previousLayerIds[Math.floor(Math.random() * previousLayerIds.length)];
      edges.push({
        id: `e${randomParent}-${id}`,
        source: randomParent,
        target: id,
        animated: true,
        style: { stroke: '#94a3b8' },
      });
    }
    
    previousLayerIds.forEach(parentId => {
      const hasChild = edges.some(e => e.source === parentId);
      if (!hasChild) {
        const randomChild = currentLayerIds[Math.floor(Math.random() * currentLayerIds.length)];
        edges.push({
          id: `e${parentId}-${randomChild}`,
          source: parentId,
          target: randomChild,
          animated: true,
          style: { stroke: '#94a3b8' },
        });
      }
    });

    previousLayerIds = currentLayerIds;
  }

  // 3. End Node(s)
  const endNodeId = `n${nodeId++}`;
  nodes.push({
    id: endNodeId,
    position: { x: 250 * (numLayers + 1) + 50, y: 200 },
    data: { label: getLabelWithIcon('End Flow', 'end') },
    type: 'output',
    style: { background: '#f1f5f9', border: '1px solid #64748b', width: 100 }
  });

  previousLayerIds.forEach(parentId => {
    edges.push({
      id: `e${parentId}-${endNodeId}`,
      source: parentId,
      target: endNodeId,
      animated: true,
      style: { stroke: '#94a3b8' },
    });
  });

  return { nodes, edges };
};

const Flow = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const { screenToFlowPosition } = useReactFlow();

  useEffect(() => {
    const { nodes: initialNodes, edges: initialEdges } = generateRandomFlow();
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
    [],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
    [],
  );
  const onConnect = useCallback(
    (params: Connection) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
    [],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const data = event.dataTransfer.getData('application/reactflow');
      if (!data) return;

      const { label, category } = JSON.parse(data);

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node = {
        id: `n${Date.now()}`,
        position,
        data: { label: getLabelWithIcon(label, category) },
        type: category === 'trigger' ? 'input' : category === 'end' ? 'output' : 'default',
        style: category === 'trigger' 
          ? { background: '#ecfdf5', border: '1px solid #10b981', fontWeight: 'bold' }
          : category === 'logic'
          ? { background: '#fffbeb', border: '1px solid #f59e0b' }
          : { background: '#fff', border: '1px solid #e2e8f0' }
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes],
  );

  return (
    <div className="flex w-full h-full">
      <div className="flex-1 h-full relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDragOver={onDragOver}
          onDrop={onDrop}
          fitView
          attributionPosition="bottom-right"
        >
          <Background color="#94a3b8" gap={16} size={1} />
          <Controls />
        </ReactFlow>
      </div>
      <WorkflowSidebar />
    </div>
  );
};

export const WorkflowEditor = () => {
  return (
    <ReactFlowProvider>
        <div className="w-full h-full border border-gray-200 rounded-lg overflow-hidden bg-slate-50">
            <Flow />
        </div>
    </ReactFlowProvider>
  );
};
