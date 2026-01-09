import { Agent } from "@/types/api";

export const MockApi = {
    deleteAgent: async (id: string): Promise<boolean> => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));
        console.log(`[MockApi] Deleted agent ${id}`);
        return true;
    },

    shareAgent: async (id: string) => {
        await new Promise(resolve => setTimeout(resolve, 600));
        const shareId = Math.random().toString(36).substring(7);
        const link = `${window.location.origin}/share/${shareId}`;
        console.log(`[MockApi] Shared agent ${id} at ${link}`);
        return { shareId, link };
    },

    getAgentDetails: async (id: string, allAgents: Agent[]): Promise<Agent | null> => {
        await new Promise(resolve => setTimeout(resolve, 400));
        return allAgents.find(a => a.id === id) || null;
    },

    getKnowledgeBaseFiles: async (workspaceId: string): Promise<any[]> => {
        await new Promise(resolve => setTimeout(resolve, 600));
        return [
            { id: '1', name: 'Project Requirements.pdf', size: 1024 * 1024 * 2.5, type: 'pdf', uploadedAt: '2024-03-10' },
            { id: '2', name: 'API Documentation.docx', size: 1024 * 500, type: 'docx', uploadedAt: '2024-03-12' },
            { id: '3', name: 'Meeting Notes.txt', size: 1024 * 15, type: 'txt', uploadedAt: '2024-03-15' },
        ];
    },

    uploadKnowledgeBaseFile: async (workspaceId: string, file: File): Promise<any> => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        return {
            id: Math.random().toString(36).substring(7),
            name: file.name,
            size: file.size,
            type: file.name.split('.').pop(),
            uploadedAt: new Date().toISOString().split('T')[0]
        };
    },

    deleteKnowledgeBaseFile: async (id: string): Promise<boolean> => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return true;
    }
};
