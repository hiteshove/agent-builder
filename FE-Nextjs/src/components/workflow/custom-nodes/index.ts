// Custom workflow node components
export { default as TriggerNode } from './TriggerNode';
export { default as ActionNode } from './ActionNode';
export { default as LogicNode } from './LogicNode';
export { default as IntegrationNode } from './IntegrationNode';
export { default as EndNode } from './EndNode';

// Node types for ReactFlow
export const customNodeTypes = {
    trigger: TriggerNode,
    action: ActionNode,
    logic: LogicNode,
    integration: IntegrationNode,
    end: EndNode,
};

// Re-export data types
export type { TriggerNodeData } from './TriggerNode';
export type { ActionNodeData } from './ActionNode';
export type { LogicNodeData } from './LogicNode';
export type { IntegrationNodeData } from './IntegrationNode';
export type { EndNodeData } from './EndNode';

// Import the components for the nodeTypes object
import TriggerNode from './TriggerNode';
import ActionNode from './ActionNode';
import LogicNode from './LogicNode';
import IntegrationNode from './IntegrationNode';
import EndNode from './EndNode';
