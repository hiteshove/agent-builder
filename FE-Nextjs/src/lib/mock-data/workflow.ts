import type { Edge, Node } from '@xyflow/react';

export function getMockWorkflowInitialNodes(mode: 'create' | 'edit' | 'run', initialNodes?: Node[]): Node[] {
  if (initialNodes && initialNodes.length > 0) {
    return initialNodes;
  }

  if (mode === 'create') {
    return [
      {
        id: 'trigger-1',
        type: 'trigger',
        position: { x: 100, y: 200 },
        data: { label: 'Start', description: 'Workflow trigger' },
      },
    ];
  }

  return [
    {
      id: 'trigger-1',
      type: 'trigger',
      position: { x: 100, y: 200 },
      data: { label: 'Webhook', description: 'On new request' },
    },
    {
      id: 'action-1',
      type: 'action',
      position: { x: 400, y: 150 },
      data: { label: 'Validate Data', description: 'Check input format' },
    },
    {
      id: 'logic-1',
      type: 'logic',
      position: { x: 700, y: 200 },
      data: { label: 'Check Status', condition: 'status === "active"' },
    },
    {
      id: 'integration-1',
      type: 'integration',
      position: { x: 1000, y: 100 },
      data: { label: 'Slack Notify', service: 'Slack', endpoint: '/messages' },
    },
    {
      id: 'action-2',
      type: 'action',
      position: { x: 1000, y: 300 },
      data: { label: 'Log Error', description: 'Write to log' },
    },
    {
      id: 'end-1',
      type: 'end',
      position: { x: 1300, y: 200 },
      data: { label: 'Complete' },
    },
  ];
}

export function getMockWorkflowInitialEdges(mode: 'create' | 'edit' | 'run', initialEdges?: Edge[]): Edge[] {
  if (initialEdges && initialEdges.length > 0) {
    return initialEdges;
  }

  if (mode === 'create') {
    return [];
  }

  return [
    { id: 'e1', source: 'trigger-1', target: 'action-1', animated: false },
    { id: 'e2', source: 'action-1', target: 'logic-1', animated: false },
    { id: 'e3', source: 'logic-1', target: 'integration-1', sourceHandle: 'true', animated: true },
    { id: 'e4', source: 'logic-1', target: 'action-2', sourceHandle: 'false', animated: false },
    { id: 'e5', source: 'integration-1', target: 'end-1', animated: false },
    { id: 'e6', source: 'action-2', target: 'end-1', animated: false },
  ];
}
