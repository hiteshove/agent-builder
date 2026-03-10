import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import './globals.css';
// import 'antd/dist/reset.css';
import { StoreProvider } from "@/store/provider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ToastProvider } from "@/components/Toast";
import { AuthInitializer } from "@/components/auth/AuthInitializer";
import { NextAuthProvider } from "@/components/NextAuthProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agent Builder",
  description: "Build and manage AI agents with ease",
  keywords: ["AI", "Agents", "Automation", "Workspace","Agent Builder"],
  authors: [{ name: "Agent Builder Team" }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`} suppressHydrationWarning>
        <ErrorBoundary>
          <ToastProvider>
            <NextAuthProvider>
              <StoreProvider>
                <ThemeProvider>
                  <AuthInitializer>
                    {children}
                  </AuthInitializer>
                </ThemeProvider>
              </StoreProvider>
            </NextAuthProvider>
          </ToastProvider>
        </ErrorBoundary>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}

