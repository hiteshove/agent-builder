export interface WorkspaceTemplate {
  id: string;
  name: string;
  category: TemplateCategoryKey;
  description: string;
  connectors: string[];
  thumbnailSrc?: string;
  accentColor?: string;
}

export type TemplateCategoryKey =
  | 'Customer Success'
  | 'Sales'
  | 'Support'
  | 'Marketing';

export interface TemplateCategoryMeta {
  key: TemplateCategoryKey;
  title: string;
  heroTitle: string;
  heroDescription: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategoryMeta[] = [
  {
    key: 'Customer Success',
    title: 'Customer Success Templates',
    heroTitle: 'Customer Success Agents',
    heroDescription:
      'Deliver delightful support experiences with agents crafted to resolve questions, surface knowledge, and close feedback loops fast.',
  },
  {
    key: 'Sales',
    title: 'Sales Templates',
    heroTitle: 'Sales Acceleration Agents',
    heroDescription:
      'Qualify leads, prep meetings, and follow up automatically with prebuilt playbooks designed for high-performing teams.',
  },
  {
    key: 'Support',
    title: 'Support Templates',
    heroTitle: 'Support Chatbots',
    heroDescription:
      'Kickstart your journey with prebuilt agents designed to handle FAQs, escalate complex issues, and delight customers 24/7.',
  },
  {
    key: 'Marketing',
    title: 'Marketing Templates',
    heroTitle: 'Marketing Specialists',
    heroDescription:
      'Launch campaigns faster with agents ready to repurpose content, analyze performance, and manage creative workflows.',
  },
];

export const WORKSPACE_TEMPLATES: WorkspaceTemplate[] = [
  {
    id: 'cs-001',
    name: 'Customer Onboarding Concierge',
    category: 'Customer Success',
    description: 'Guide users through onboarding milestones with proactive nudges and resource recommendations.',
    connectors: ['Google Sheets', 'Slack', 'Email'],
    accentColor: 'radial-gradient(ellipse 120% 120% at 80% 0%, #63b3ed 0%, #3182ce 100%)',
  },
  {
    id: 'cs-002',
    name: 'Account Health Monitor',
    category: 'Customer Success',
    description: 'Surface at-risk accounts automatically and recommend personalized outreach steps.',
    connectors: ['HubSpot', 'Zendesk', 'Email'],
    accentColor: 'linear-gradient(135deg, #d6f1ff 0%, #90cdf4 100%)',
  },
  {
    id: 'cs-003',
    name: 'Customer Feedback Router',
    category: 'Customer Success',
    description: 'Collect and categorize feedback across channels, routing insights to the right owners.',
    connectors: ['Typeform', 'Slack', 'Notion'],
  },
  {
    id: 'sales-001',
    name: 'Outbound Prospector',
    category: 'Sales',
    description: 'Generate targeted outreach sequences using CRM insights and recent firmographic data.',
    connectors: ['Salesforce', 'LinkedIn', 'Outreach'],
    accentColor: 'radial-gradient(circle at 70% 20%, #ffdd99 0%, #f6ad55 100%)',
  },
  {
    id: 'sales-002',
    name: 'Meeting Prep Assistant',
    category: 'Sales',
    description: 'Summarize upcoming calls with highlights, decision-maker research, and custom talking points.',
    connectors: ['HubSpot', 'Google Drive', 'Slack'],
  },
  {
    id: 'sales-003',
    name: 'Renewal Playbook',
    category: 'Sales',
    description: 'Proactively orchestrate renewal plays with deal health signals and collaborative tasks.',
    connectors: ['Salesforce', 'Jira', 'Email'],
  },
  {
    id: 'support-001',
    name: 'Support Chatbot',
    category: 'Support',
    description: 'Resolve FAQs instantly and escalate complex issues with rich context for human agents.',
    connectors: ['Zendesk', 'Confluence', 'Teams'],
    accentColor: 'radial-gradient(ellipse 127.76% 227.13% at 100% 10.67%, #0085FF 0%, #003465 100%)',
  },
  {
    id: 'support-002',
    name: 'Incident Triage Agent',
    category: 'Support',
    description: 'Detect, prioritize, and route incidents using multi-channel signals and customizable rules.',
    connectors: ['PagerDuty', 'Slack', 'ServiceNow'],
  },
  {
    id: 'support-003',
    name: 'Knowledge Base Curator',
    category: 'Support',
    description: 'Maintain up-to-date articles by suggesting improvements from support conversations.',
    connectors: ['Guru', 'Notion', 'Confluence'],
  },
  {
    id: 'marketing-001',
    name: 'Campaign Content Studio',
    category: 'Marketing',
    description: 'Repurpose top-performing assets, draft new copy, and localize messaging effortlessly.',
    connectors: ['Google Drive', 'Figma', 'Slack'],
    accentColor: 'radial-gradient(circle at 60% 0%, #fbb6ce 0%, #ed64a6 100%)',
  },
  {
    id: 'marketing-002',
    name: 'Social Listening Analyst',
    category: 'Marketing',
    description: 'Monitor brand mentions, sentiment, and competitor moves with automated summaries.',
    connectors: ['X', 'Slack', 'Notion'],
  },
  {
    id: 'marketing-003',
    name: 'Event Operations Manager',
    category: 'Marketing',
    description: 'Coordinate event logistics, track RSVPs, and send updates across stakeholders.',
    connectors: ['Airtable', 'Mailchimp', 'WhatsApp'],
  },
];

export const AVAILABLE_CONNECTORS = Array.from(
  new Set(WORKSPACE_TEMPLATES.flatMap((template) => template.connectors)),
).sort();

export const templatesByCategory = TEMPLATE_CATEGORIES.reduce(
  (acc, category) => ({
    ...acc,
    [category.key]: WORKSPACE_TEMPLATES.filter((template) => template.category === category.key),
  }),
  {} as Record<TemplateCategoryKey, WorkspaceTemplate[]>,
);
