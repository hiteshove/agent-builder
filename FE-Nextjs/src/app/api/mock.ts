import { Agent } from "@/types/api";

const mockFiles: any[] = [];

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
        return [...mockFiles];
    },

    uploadKnowledgeBaseFile: async (workspaceId: string, file: File, parentId?: string): Promise<any> => {
        await new Promise(resolve => setTimeout(resolve, 500));

        // Create a blob URL for local file preview
        const blobUrl = URL.createObjectURL(file);

        const newFile = {
            id: Math.random().toString(36).substring(7),
            name: file.name,
            size: file.size,
            type: file.name.split('.').pop() || 'file',
            uploadedAt: new Date().toISOString().split('T')[0],
            parentId: parentId || null,
            url: blobUrl, // Store blob URL for preview
            mimeType: file.type, // Store MIME type for proper handling
        };
        mockFiles.push(newFile);
        return newFile;
    },

    createFolder: async (workspaceId: string, name: string, parentId?: string): Promise<any> => {
        await new Promise(resolve => setTimeout(resolve, 600));
        const newFolder = {
            id: Math.random().toString(36).substring(7),
            name: name,
            size: 0,
            type: 'folder',
            uploadedAt: new Date().toISOString().split('T')[0],
            parentId: parentId || null
        };
        mockFiles.push(newFolder);
        return newFolder;
    },

    renameKnowledgeBaseFile: async (id: string, newName: string): Promise<any> => {
        await new Promise(resolve => setTimeout(resolve, 600));
        const file = mockFiles.find(f => f.id === id);
        if (file) {
            file.name = newName;
            return file;
        }
        throw new Error("File not found");
    },

    deleteKnowledgeBaseFile: async (id: string): Promise<boolean> => {
        await new Promise(resolve => setTimeout(resolve, 500));
        const index = mockFiles.findIndex(f => f.id === id);
        if (index !== -1) {
            mockFiles.splice(index, 1);
            return true;
        }
        return false;
    },

    moveKnowledgeBaseFile: async (id: string, newParentId: string | null): Promise<any> => {
        await new Promise(resolve => setTimeout(resolve, 300));
        const file = mockFiles.find(f => f.id === id);
        if (file) {
            file.parentId = newParentId;
            return file;
        }
        throw new Error("File not found");
    }
};
