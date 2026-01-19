'use client';

import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { updateSettings, resetSettings, WorkflowSettings } from '@/store/slices/workflowSlice';
import { toast } from 'sonner';

interface WorkflowSettingsDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

export const WorkflowSettingsDialog: React.FC<WorkflowSettingsDialogProps> = ({
    isOpen,
    onClose,
}) => {
    const dispatch = useAppDispatch();
    const settings = useAppSelector(state => state.workflow.settings);

    const handleSettingChange = <K extends keyof WorkflowSettings>(
        key: K,
        value: WorkflowSettings[K]
    ) => {
        dispatch(updateSettings({ [key]: value }));
    };

    const handleReset = () => {
        dispatch(resetSettings());
        toast.success('Settings reset to defaults');
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                    />

                    {/* Dialog */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="bg-[#1e1e2d] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/10">
                            {/* Header */}
                            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
                                <div>
                                    <h2 className="text-lg font-semibold text-white">
                                        Workflow Settings
                                    </h2>
                                    <p className="text-sm text-white/50 mt-0.5">
                                        Configure your workflow builder preferences
                                    </p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
                                >
                                    <X className="w-5 h-5 text-white/60" />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
                                {/* Auto Save */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-medium text-white">Auto Save</h3>
                                        <p className="text-xs text-white/50 mt-0.5">
                                            Automatically save your workflow
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleSettingChange('autoSave', !settings.autoSave)}
                                        className={`relative w-12 h-6 rounded-full transition-colors ${settings.autoSave ? 'bg-emerald-500' : 'bg-white/20'
                                            }`}
                                    >
                                        <span
                                            className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.autoSave ? 'left-7' : 'left-1'
                                                }`}
                                        />
                                    </button>
                                </div>

                                {settings.autoSave && (
                                    <div>
                                        <label className="text-sm font-medium text-white/70 block mb-2">
                                            Auto Save Interval (seconds)
                                        </label>
                                        <select
                                            value={settings.autoSaveInterval}
                                            onChange={(e) => handleSettingChange('autoSaveInterval', parseInt(e.target.value))}
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                                        >
                                            <option value={15}>15 seconds</option>
                                            <option value={30}>30 seconds</option>
                                            <option value={60}>1 minute</option>
                                            <option value={120}>2 minutes</option>
                                            <option value={300}>5 minutes</option>
                                        </select>
                                    </div>
                                )}

                                <div className="h-px bg-white/10" />

                                {/* Canvas Settings */}
                                <div>
                                    <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4">
                                        Canvas
                                    </h3>
                                    <div className="space-y-4">
                                        {/* Show Minimap */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-white">Show Minimap</span>
                                            <button
                                                onClick={() => handleSettingChange('showMinimap', !settings.showMinimap)}
                                                className={`relative w-12 h-6 rounded-full transition-colors ${settings.showMinimap ? 'bg-indigo-500' : 'bg-white/20'
                                                    }`}
                                            >
                                                <span
                                                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.showMinimap ? 'left-7' : 'left-1'
                                                        }`}
                                                />
                                            </button>
                                        </div>

                                        {/* Show Grid */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-white">Show Grid</span>
                                            <button
                                                onClick={() => handleSettingChange('showGrid', !settings.showGrid)}
                                                className={`relative w-12 h-6 rounded-full transition-colors ${settings.showGrid ? 'bg-indigo-500' : 'bg-white/20'
                                                    }`}
                                            >
                                                <span
                                                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.showGrid ? 'left-7' : 'left-1'
                                                        }`}
                                                />
                                            </button>
                                        </div>

                                        {/* Snap to Grid */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-white">Snap to Grid</span>
                                            <button
                                                onClick={() => handleSettingChange('snapToGrid', !settings.snapToGrid)}
                                                className={`relative w-12 h-6 rounded-full transition-colors ${settings.snapToGrid ? 'bg-indigo-500' : 'bg-white/20'
                                                    }`}
                                            >
                                                <span
                                                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.snapToGrid ? 'left-7' : 'left-1'
                                                        }`}
                                                />
                                            </button>
                                        </div>

                                        {/* Grid Size */}
                                        {settings.snapToGrid && (
                                            <div>
                                                <label className="text-sm font-medium text-white/70 block mb-2">
                                                    Grid Size (px)
                                                </label>
                                                <select
                                                    value={settings.gridSize}
                                                    onChange={(e) => handleSettingChange('gridSize', parseInt(e.target.value))}
                                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                                                >
                                                    <option value={10}>10px</option>
                                                    <option value={15}>15px</option>
                                                    <option value={20}>20px</option>
                                                    <option value={25}>25px</option>
                                                    <option value={30}>30px</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="h-px bg-white/10" />

                                {/* Edge Settings */}
                                <div>
                                    <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4">
                                        Connections
                                    </h3>
                                    <div className="space-y-4">
                                        {/* Edge Type */}
                                        <div>
                                            <label className="text-sm font-medium text-white/70 block mb-2">
                                                Connection Style
                                            </label>
                                            <select
                                                value={settings.defaultEdgeType}
                                                onChange={(e) => handleSettingChange('defaultEdgeType', e.target.value as 'smoothstep' | 'bezier' | 'straight')}
                                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                                            >
                                                <option value="smoothstep">Smooth Step</option>
                                                <option value="bezier">Curved (Bezier)</option>
                                                <option value="straight">Straight</option>
                                            </select>
                                        </div>

                                        {/* Animate Edges */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-white">Animate Connections</span>
                                            <button
                                                onClick={() => handleSettingChange('animateEdges', !settings.animateEdges)}
                                                className={`relative w-12 h-6 rounded-full transition-colors ${settings.animateEdges ? 'bg-indigo-500' : 'bg-white/20'
                                                    }`}
                                            >
                                                <span
                                                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.animateEdges ? 'left-7' : 'left-1'
                                                        }`}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-white/5">
                                <button
                                    onClick={handleReset}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white/60 hover:text-white transition-colors"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    Reset to defaults
                                </button>
                                <button
                                    onClick={onClose}
                                    className="px-6 py-2 bg-indigo-500 text-white text-sm font-semibold rounded-xl hover:bg-indigo-600 transition-colors"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default WorkflowSettingsDialog;
