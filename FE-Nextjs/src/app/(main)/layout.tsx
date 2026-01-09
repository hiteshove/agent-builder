'use client';

import { MainLayoutShell } from '@/components/layout/MainLayoutShell';

export default function Layout({ children }: { children: React.ReactNode }) {
    return <MainLayoutShell>{children}</MainLayoutShell>;
}
