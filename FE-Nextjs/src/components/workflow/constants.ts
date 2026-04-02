// WorkflowBuilder Constants and Types

export const toneOfVoiceOptions = [
    'Professional & Formal',
    'Friendly & Casual',
    'Technical & Precise',
    'Empathetic & Supportive',
    'Energetic & Enthusiastic',
    'Calm & Reassuring',
    'Witty & Humorous',
    'Direct & Concise',
];

export const dataSourceOptions = [
    { id: 'local', name: 'Knowledge Base', icon: 'database', connected: true },
    { id: 'google-drive', name: 'Google Drive', icon: 'hard-drive', connected: true },
    { id: 'github', name: 'GitHub Repositories', icon: 'github', connected: true },
    { id: 'notion', name: 'Notion Workspace', icon: 'file-text', connected: false },
    { id: 'confluence', name: 'Confluence Docs', icon: 'book-open', connected: false },
    { id: 'sharepoint', name: 'SharePoint Files', icon: 'folder', connected: false },
    { id: 'dropbox', name: 'Dropbox Storage', icon: 'box', connected: false },
    { id: 's3', name: 'AWS S3 Bucket', icon: 'cloud', connected: false },
];

export const localKnowledgeBaseFiles = [
    { id: 'kb-1', name: 'Product Documentation.pdf', size: '2.4 MB' },
    { id: 'kb-2', name: 'FAQs.md', size: '156 KB' },
    { id: 'kb-3', name: 'Support Guidelines.docx', size: '890 KB' },
    { id: 'kb-4', name: 'API Reference.json', size: '1.2 MB' },
    { id: 'kb-5', name: 'Training Data.csv', size: '5.6 MB' },
    { id: 'kb-6', name: 'Company Policies.pdf', size: '340 KB' },
];

export const syncFrequencyOptions = [
    'Real-time',
    'Every 15 minutes',
    'Every hour',
    'Every 6 hours',
    'Every 12 hours',
    'Daily',
    'Weekly',
];

export const decisionTreeOptions = [
    'RAG',
    'Page Index',
    'Priority-based Routing',
    'Sentiment Analysis',
    'Intent Classification',
    'Keyword Matching',
    'Rule-based Logic',
    'AI Auto-routing',
    'Escalation Ladder',
];

export const outputFormatOptions = {
    voice: 'Voice Assistant',
    chat: 'Chat Widget',
    iframe: 'Embedded Iframe',
    api: 'API Endpoint',
    dashboard: 'Admin Dashboard'
};

export interface StepConfig {
    id: number;
    title: string;
    description: string;
    guidance: string;
    fieldNames: string[];
    bestExample: string;
}

export const workflowSteps: StepConfig[] = [
    {
        id: 1,
        title: 'Identity & persona',
        description: 'Define who your agent is and its core personality.',
        guidance: 'A clear persona helps the AI stay consistent in its tone and decision-making style.',
        fieldNames: ['Agent name', 'description', 'Tone of voice'],
        bestExample: 'Agent Name: Zenith Strategy | description: High-level corporate consultant | Tone: Professional'
    },
    {
        id: 2,
        title: 'Knowledge base',
        description: 'Connect your data sources.',
        guidance: 'Link your workspace documents to give the agent specialized context.',
        fieldNames: ['Data source', 'Source URL', 'Sync frequency'],
        bestExample: 'Source: Google Drive | URL: /docs/support | Sync: Every hour'
    },
    {
        id: 3,
        title: 'Logic & tools',
        description: 'Configure reasoning steps and external tool access.',
        guidance: 'Define how the agent should think and what actions it can take.',
        fieldNames: ['Decision tree', 'Api connectors', 'Safety guardrails'],
        bestExample: 'Decision Tree: Priority-based routing | Tools: Stripe API, Slack'
    },
    {
        id: 4,
        title: 'Output channels',
        description: 'Finalize deployment and integration parameters.',
        guidance: 'Choose where your agent will live and how users will interact with it.',
        fieldNames: ['Output format', 'Webhook config'],
        bestExample: 'Format: Chat Widget | Webhook: https://api.slack.com/...'
    }
];

// Workflow Node Types
export const triggers = ['New Lead', 'Form Submitted', 'Schedule Trigger', 'Webhook Received', 'Email Received'];
export const actions = ['Send Email', 'Update CRM', 'Create Ticket', 'Slack Notification', 'Delay 1h', 'HTTP Request', 'Generate Report'];
export const logic = ['Condition', 'Filter Data', 'Split Path', 'Merge'];
