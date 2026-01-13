export interface ConnectorDefinition {
    id: string;
    name: string;
    description: string;
    icon: string; // Lucide icon name or image path
    provider?: string;
    category?: 'storage' | 'dev' | 'productivity' | 'analytics' | 'other';
}

export const AVAILABLE_CONNECTORS: ConnectorDefinition[] = [
    {
        id: 'google_drive',
        name: 'Google Drive',
        description: 'Access and manage files in your Google Drive.',
        icon: 'HardDrive',
        category: 'storage',
    },
    {
        id: 'github',
        name: 'GitHub',
        description: 'Sync repositories, issues, and pull requests.',
        icon: 'Github',
        category: 'dev',
    },
    {
        id: 'notion',
        name: 'Notion',
        description: 'Integrate with your Notion workspace databases and pages.',
        icon: 'FileText',
        category: 'productivity',
    },
    {
        id: 'slack',
        name: 'Slack',
        description: 'Send messages and get notifications in Slack channels.',
        icon: 'MessageSquare',
        category: 'productivity',
    },
    {
        id: 'jira',
        name: 'Jira',
        description: 'Create and manage Jira issues and projects.',
        icon: 'Trello', // using Trello icon as proxy for Kanban/Jira
        category: 'productivity',
    },
    {
        id: 'aws',
        name: 'AWS',
        description: 'Manage AWS resources and view cloud watch metrics.',
        icon: 'Cloud',
        category: 'dev',
    },
    {
        id: 'n8n',
        name: 'n8n',
        description: 'Access and run your n8n workflows.',
        icon: 'Workflow',
        category: 'dev',
    },
    {
        id: 'salesforce',
        name: 'Salesforce',
        description: 'Connect to Salesforce CRM data and objects.',
        icon: 'Database',
        category: 'analytics',
    },
    {
        id: 'hubspot',
        name: 'HubSpot',
        description: 'Manage contacts and deals in HubSpot.',
        icon: 'Users',
        category: 'analytics',
    },
    {
        id: 'linear',
        name: 'Linear',
        description: 'Streamline software projects, sprints, and tasks.',
        icon: 'ListChecks',
        category: 'dev',
    }
];
