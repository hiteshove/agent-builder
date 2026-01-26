'use client';

import { Settings } from '@/components/settings/Settings';
import { useSession, signOut } from 'next-auth/react';
import { api } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile } from '@/store/slices/userProfileSlice';
import { RootState } from '@/store';

export default function SettingsPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const dispatch = useDispatch();
    const userProfile = useSelector((state: RootState) => state.userProfile);

    const handleSignOut = async () => {
        api.logout();
        try {
            await signOut({ redirect: false });
        } catch {
            // Ignore NextAuth logout failures; app auth is cookie-based.
        }
        router.replace('/login');
        router.refresh();
    };

    const handleUpdateProfile = async (data: { displayName?: string; avatarUrl?: string | null }) => {
        // Dispatch Redux action to update profile state (persists to localStorage)
        dispatch(updateProfile({
            displayName: data.displayName,
            avatarUrl: data.avatarUrl,
        }));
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


