import React from 'react';
import { Zap, GitBranch, PlayCircle, GripVertical } from 'lucide-react';
import { triggers, actions, logic } from './constants';

const SidebarItem = ({ label, category }: { label: string, category: 'trigger' | 'action' | 'logic' }) => {
  const Icon = category === 'trigger' ? Zap : category === 'logic' ? GitBranch : PlayCircle;
  const colorClass = category === 'trigger' ? 'text-emerald-600 bg-emerald-50 border-emerald-200' :
                     category === 'logic' ? 'text-amber-600 bg-amber-50 border-amber-200' :
                     'text-slate-600 bg-slate-50 border-slate-200';

  const onDragStart = (event: React.DragEvent, nodeType: string, label: string) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify({ type: nodeType, label, category }));
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border cursor-grab hover:shadow-sm transition-all ${colorClass}`}
      draggable
      onDragStart={(e) => onDragStart(e, 'default', label)}
    >
        <GripVertical className="w-4 h-4 text-gray-400" />
        <div className="flex items-center gap-2">
            <Icon className="w-4 h-4" />
            <span className="text-sm font-medium">{label}</span>
        </div>
    </div>
  );
};

export const WorkflowSidebar = () => {
  return (
    <aside className="w-80 bg-white border-l border-gray-200 flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Components</h2>
            <p className="text-xs text-gray-500 mt-1">Drag and drop to add to workflow</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Triggers</div>
                <div className="space-y-2">
                    {triggers.map((t) => (
                        <SidebarItem key={t} label={t} category="trigger" />
                    ))}
                </div>
            </div>

            <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Actions</div>
                <div className="space-y-2">
                    {actions.map((t) => (
                        <SidebarItem key={t} label={t} category="action" />
                    ))}
                </div>
            </div>

            <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Logic</div>
                <div className="space-y-2">
                    {logic.map((t) => (
                        <SidebarItem key={t} label={t} category="logic" />
                    ))}
                </div>
            </div>
        </div>
    </aside>
  );
};
