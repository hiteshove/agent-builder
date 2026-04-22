'use client';

import { Settings } from '@/components/settings/Settings';
import { useSession, signOut } from 'next-auth/react';
import { api } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile, clearProfile } from '@/store/slices/userProfileSlice';
import { clearAuth } from '@/store/authSlice';
import { clearWorkspaces } from '@/store/slices/workspaceSlice';
import { clearAgents } from '@/store/slices/agentSlice';
import { clearConnectors } from '@/store/slices/connectorSlice';
import { clearWorkflows } from '@/store/slices/workflowSlice';
import { RootState } from '@/store';
import { toast } from 'sonner';

export default function SettingsPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const dispatch = useDispatch();
    const userProfile = useSelector((state: RootState) => state.userProfile);

    const handleSignOut = async () => {
        // Clear all Redux state
        dispatch(clearAuth());
        dispatch(clearProfile());
        dispatch(clearWorkspaces());
        dispatch(clearAgents());
        dispatch(clearConnectors());
        dispatch(clearWorkflows());

        // Clear localStorage
        if (typeof window !== 'undefined') {
            localStorage.removeItem('userProfile');
            localStorage.removeItem('aiSettings');
            localStorage.removeItem('themePreferences');
        }

        // Clear auth cookie and API cache
        api.logout();

        try {
            await signOut({ redirect: false });
        } catch {
            // Ignore NextAuth logout failures; app auth is cookie-based.
        }
        router.replace('/login');
        router.refresh();
    };

    const handleUpdateProfile = async (data: { displayName?: string; avatarUrl?: string | null; avatarFile?: File | null }) => {
        try {
            const payload: { name?: string; profilePictureUrl?: string } = {};
            if (typeof data.displayName === 'string') {
                payload.name = data.displayName.trim();
            }
            if (data.avatarUrl !== undefined) {
                payload.profilePictureUrl = data.avatarUrl ?? '';
            }

            const response = await api.updateMe(payload);
            
            if (response.error) {
                toast.error(response.error || "Failed to update profile");
                return;
            }

            // Dispatch Redux action to update profile state (persists to localStorage)
            dispatch(updateProfile({
                displayName: response.data?.name ?? data.displayName,
                avatarUrl: response.data?.profilePictureUrl ?? (payload.profilePictureUrl === '' ? null : (data.avatarUrl ?? null)),
            }));
            
            toast.success("Profile updated successfully!");
        } catch (error) {
            console.error("Failed to update profile", error);
            toast.error("An unexpected error occurred while updating profile");
        }
    };

    return (
        <Settings
            user={userProfile}
            onSignOut={handleSignOut}
            onBack={() => router.back()}
            onUpdateProfile={handleUpdateProfile}
        />
    );
}


