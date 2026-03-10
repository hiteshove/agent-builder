'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useSearchParams } from 'next/navigation';
import { RootState } from '@/store';
import {
    addConnector,
    deleteConnector,
    setConnectorStatus,
    Connector
} from '@/store/slices/connectorSlice';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    HardDrive,
    Github,
    FileText,
    MessageSquare,
    Cloud,
    Database,
    Users,
    ListChecks,
    Workflow,
    Trello,
    Link as LinkIcon,
    Search,
    MoreHorizontal,
    Plug,
    Trash2,
    Power,
    X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AVAILABLE_CONNECTORS, ConnectorDefinition } from '@/constants/connectors';

const BRAND_COLORS: Record<string, string> = {
    'google_drive': '#4285F4', // Google Blue
    'github': '#181717',       // GitHub Black
    'notion': '#000000',       // Notion Black
    'slack': '#4A154B',        // Slack Purple
    'jira': '#0052CC',         // Jira Blue
    'aws': '#FF9900',          // AWS Orange
    'n8n': '#FF6D5A',          // n8n Orange/Red
    'salesforce': '#00A1E0',   // Salesforce Blue
    'hubspot': '#FF7A59',      // HubSpot Orange
    'linear': '#5E6AD2',       // Linear Blurple
};

const IconMap: Record<string, React.ComponentType<any>> = {
    'HardDrive': HardDrive,
    'Github': Github,
    'FileText': FileText,
    'MessageSquare': MessageSquare,
    'Cloud': Cloud,
    'Database': Database,
    'Users': Users,
    'ListChecks': ListChecks,
    'Workflow': Workflow,
    'Trello': Trello,
};

export default function ConnectionsSettings() {
    const dispatch = useDispatch();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { connectors } = useSelector((state: RootState) => state.connector);
    const [isBrowseOpen, setIsBrowseOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const processingRef = useRef(false);

    // Handle OAuth redirection success
    useEffect(() => {
        const connector = searchParams.get('connector');
        const status = searchParams.get('status');

        if (connector === 'github' && status === 'success' && !processingRef.current) {
            processingRef.current = true;
            const githubConnector = connectors.find(c => c.id === 'github');
            if (githubConnector) {
                dispatch(setConnectorStatus({ id: 'github', isConnected: true }));
                // Clear the URL parameters but keep the tab
                router.replace('/settings?tab=connectors');
            }
        }
    }, [searchParams, connectors, dispatch, router]);

    const handleAddConnector = (connectorDef: ConnectorDefinition) => {
        const newConnector: Connector = {
            id: connectorDef.id,
            name: connectorDef.name,
            description: connectorDef.description,
            type: connectorDef.id as any,
            icon: connectorDef.icon,
            isConnected: false,
        };
        dispatch(addConnector(newConnector));
        setIsBrowseOpen(false);
    };

    const handleDelete = (id: string) => {
        if (confirm('Are you sure you want to remove this connector completely?')) {
            dispatch(deleteConnector(id));
        }
    };

    const handleDisconnect = (id: string) => {
        dispatch(setConnectorStatus({ id, isConnected: false }));
    };

    const handleConnect = (id: string) => {
        if (id === 'github') {
            // Initiate GitHub OAuth flow
            window.location.href = '/api/connectors/github';
            return;
        }
        // Simulate OAuth flow for other connectors
        dispatch(setConnectorStatus({ id, isConnected: true }));
    };

    const getIcon = (iconName: string, connectorId?: string) => {
        const IconComponent = IconMap[iconName] || LinkIcon;
        const brandColor = connectorId ? BRAND_COLORS[connectorId] : undefined;
        return (
            <IconComponent 
                className={cn("w-6 h-6", !brandColor && "text-[var(--text-primary)]")} 
                color={brandColor}
            />
        );
    };

    // Filter available connectors: Exclude those already added by the user
    // In a real app, you might just show them as "Installed" in the Browse modal
    const availableConnectors = AVAILABLE_CONNECTORS.filter(
        c => !connectors.some(existing => existing.id === c.id) &&
             (c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
              c.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-1">Connectors</h3>
                    <p className="text-[var(--text-muted)] text-sm">Allow Intelegencia to reference other apps and services for more context.</p>
                </div>
                <Button 
                    onClick={() => setIsBrowseOpen(true)} 
                    variant="outline"
                    className="rounded-xl border-[var(--border-secondary)] hover:bg-[var(--bg-tertiary)]"
                >
                    Browse connectors
                </Button>
            </div>

            <div className="space-y-3">
                {connectors.length > 0 ? (
                    connectors.map((connector) => (
                        <div
                            key={connector.id}
                            className="p-4 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border-secondary)] hover:border-[var(--border-focus)] transition-all flex items-center justify-between group"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                                    {getIcon(connector.icon, connector.id)}
                                </div>
                                <div>
                                    <h4 className="text-sm font-medium text-[var(--text-primary)]">{connector.name}</h4>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                {connector.isConnected ? (
                                    <span className="text-sm text-[var(--accent-primary)] font-medium bg-[var(--accent-primary)]/10 px-3 py-1 rounded-full border border-[var(--accent-primary)]/20">
                                        Connected
                                    </span>
                                ) : (
                                     <Button 
                                        size="sm" 
                                        onClick={() => handleConnect(connector.id)}
                                        className="text-sm font-semibold bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90 rounded-xl px-4 h-9 shadow-md transition-all border-none"
                                    >
                                        Connect
                                    </Button>
                                )}
                                
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]">
                                            <MoreHorizontal className="w-4 h-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48 bg-[var(--bg-card)] border-[var(--border-secondary)] rounded-xl shadow-xl">
                                        {connector.isConnected ? (
                                            <DropdownMenuItem onClick={() => handleDisconnect(connector.id)} className="text-[var(--text-primary)] focus:bg-[var(--bg-tertiary)] rounded-lg cursor-pointer">
                                                <Power className="mr-2 h-4 w-4" />
                                                Disconnect
                                            </DropdownMenuItem>
                                        ) : (
                                            <DropdownMenuItem onClick={() => handleConnect(connector.id)} className="text-[var(--text-primary)] focus:bg-[var(--bg-tertiary)] rounded-lg cursor-pointer">
                                                <Plug className="mr-2 h-4 w-4" />
                                                Connect
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuSeparator className="bg-[var(--border-secondary)]" />
                                        <DropdownMenuItem onClick={() => handleDelete(connector.id)} className="text-red-500 focus:text-red-600 focus:bg-red-50 rounded-lg cursor-pointer">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Remove from list
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-16 rounded-[24px] border border-dashed border-[var(--border-secondary)] bg-[var(--bg-tertiary)]/30">
                        <Plug className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">No connectors added</h3>
                        <p className="text-[var(--text-muted)] text-sm mb-6 max-w-sm mx-auto">Connect your favorite tools to unlock more capabilities for your agents.</p>
                        <Button 
                            onClick={() => setIsBrowseOpen(true)}
                            className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] rounded-xl px-6"
                        >
                            Browse connectors
                        </Button>
                    </div>
                )}
            </div>

            {/* Browse Connectors Modal */}
            <Dialog open={isBrowseOpen} onOpenChange={setIsBrowseOpen}>
                <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0 bg-[var(--bg-primary)] border-[var(--border-primary)] overflow-hidden rounded-[24px]">
                    <DialogHeader className="p-6 pb-2 shrink-0 border-b border-[var(--border-secondary)] bg-[var(--bg-secondary)]/50 backdrop-blur-sm z-10">
                        <DialogTitle className="text-2xl font-semibold text-[var(--text-primary)] flex items-center justify-between">
                            Connectors
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => setIsBrowseOpen(false)}
                                className="rounded-full hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)]"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </DialogTitle>
                        <DialogDescription className="text-[var(--text-muted)] pb-4">
                            Connectors allow Intelegencia to access data from other apps and services to enhance your agents capabilities.
                        </DialogDescription>

                        <div className="relative mt-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                            <Input 
                                placeholder="Search connectors..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 h-10 bg-[var(--bg-tertiary)] border-transparent focus:bg-[var(--bg-card)] focus:border-[var(--border-focus)] rounded-xl transition-all"
                            />
                        </div>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto p-6 bg-[var(--bg-primary)]">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {availableConnectors.map((connector) => (
                                <button
                                    key={connector.id}
                                    onClick={() => handleAddConnector(connector)}
                                    className="flex flex-col items-start gap-4 p-5 rounded-[20px] bg-[var(--bg-tertiary)]/50 border border-[var(--border-secondary)] hover:bg-[var(--bg-tertiary)] hover:border-[var(--border-focus)] transition-all text-left group"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-card)] border border-[var(--text-primary)] flex items-center justify-center shadow-sm group-hover:shadow-md transition-all">
                                        {getIcon(connector.icon, connector.id)}
                                    </div>
                                    <div className="space-y-1">
                                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">{connector.name}</h4>
                                        <p className="text-xs text-[var(--text-muted)] line-clamp-2">{connector.description}</p>
                                    </div>
                                </button>
                            ))}
                            
                            {availableConnectors.length === 0 && (
                                <div className="col-span-full py-12 text-center text-[var(--text-muted)]">
                                    <p>No connectors found matching &quot;{searchQuery}&quot;</p>
                                </div>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
