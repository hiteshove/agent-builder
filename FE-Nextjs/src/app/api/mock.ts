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
};
