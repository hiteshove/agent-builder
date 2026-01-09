import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Lock,
  Mail,
  Github,
  Chrome,
  ArrowRight,
  Command,
  ChevronLeft,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface AuthPageProps {
  onLogin?: (user: any) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false,
        });

        if (result?.error) {
          throw new Error(result.error);
        }

        toast.success("Welcome back!");
        router.push('/chat');
      } else {
        const response = await api.register({
          email,
          password,
          name: email.split('@')[0]
        });

        if (response.error) {
          throw new Error(response.error);
        }

        toast.success("Account created! Logging you in...");

        // Auto login after register
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false,
        });

        if (result?.error) {
          console.error("Auto login failed:", result.error);
        }
        router.push('/chat');
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
      console.error("Auth error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'github' | 'google') => {
    try {
      await signIn(provider, { callbackUrl: '/chat' });
    } catch (err: any) {
      toast.error(`Failed to sign in with ${provider}`);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#FCFCFC] relative overflow-hidden font-sans">
      {/* Aurora Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{
            rotate: [0, 360],
          }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          className="absolute inset-[-50%] opacity-[0.05] bg-[conic-gradient(from_0deg,red,orange,yellow,green,blue,indigo,violet,red)] blur-[120px]"
        />
        <motion.div
          animate={{
            x: ['-20%', '20%', '-20%'],
            opacity: [0.08, 0.12, 0.08],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-0 w-[120%] h-[60%] bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent blur-[100px]"
        />
        <motion.div
          animate={{
            x: ['20%', '-20%', '20%'],
            opacity: [0.06, 0.1, 0.06],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] left-0 w-[120%] h-[60%] bg-gradient-to-r from-transparent via-indigo-300/20 to-transparent blur-[120px]"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[420px] p-8 z-10"
      >
        {/* Branding */}
        <div className="flex flex-col items-center mb-10">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="w-14 h-14 bg-white rounded-[20px] shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-center mb-6"
          >
            <Command className="w-7 h-7 text-black" />
          </motion.div>
          <h1 className="text-[32px] font-semibold tracking-tight text-zinc-900 mb-2">
            {isLogin ? "Welcome back" : "Create account"}
          </h1>
          <p className="text-zinc-400 text-center font-medium">
            {isLogin
              ? "Sign in to continue to Intelegencia"
              : "Join the future of specialized AI agents"}
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white/70 backdrop-blur-2xl rounded-[32px] border border-black/[0.05] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[13px] font-bold text-zinc-500 uppercase tracking-widest px-1">Email address</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-black transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F9F9FB] border border-black/[0.03] focus:border-black/10 focus:ring-4 focus:ring-black/[0.02] outline-none rounded-2xl py-4 pl-11 pr-4 text-[15px] font-medium transition-all"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between px-1">
                <label className="text-[13px] font-bold text-zinc-500 uppercase tracking-widest">Password</label>
                {isLogin && (
                  <button type="button" className="text-[12px] font-bold text-zinc-400 hover:text-black transition-colors">Forgot?</button>
                )}
              </div>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-black transition-colors">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F9F9FB] border border-black/[0.03] focus:border-black/10 focus:ring-4 focus:ring-black/[0.02] outline-none rounded-2xl py-4 pl-11 pr-4 text-[15px] font-medium transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              disabled={isLoading}
              className="w-full h-14 bg-[#0D0D15] text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 shadow-xl shadow-black/10"
            >
              {isLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : (
                <>
                  <span>{isLogin ? "Sign in" : "Create account"}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4">
            <div className="h-[1px] flex-1 bg-black/[0.05]" />
            <span className="text-[12px] font-bold text-zinc-300 uppercase tracking-widest">Or continue with</span>
            <div className="h-[1px] flex-1 bg-black/[0.05]" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handleOAuth('github')}
              className="h-14 bg-white border border-black/[0.05] rounded-2xl flex items-center justify-center gap-3 hover:bg-zinc-50 transition-all active:scale-[0.98] shadow-sm"
            >
              <Github className="w-5 h-5" />
              <span className="text-[14px] font-bold">GitHub</span>
            </button>
            <button
              onClick={() => handleOAuth('google')}
              className="h-14 bg-white border border-black/[0.05] rounded-2xl flex items-center justify-center gap-3 hover:bg-zinc-50 transition-all active:scale-[0.98] shadow-sm"
            >
              <Chrome className="w-5 h-5" />
              <span className="text-[14px] font-bold">Google</span>
            </button>
          </div>
        </div>

        {/* Toggle Login/Sign Up */}
        <div className="mt-10 text-center">
          <p className="text-zinc-400 font-medium">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-black font-bold hover:underline underline-offset-4"
            >
              {isLogin ? "Sign up now" : "Sign in instead"}
            </button>
          </p>
        </div>

        {/* Back to Home Link (Optional/Visual) */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-zinc-400 hover:text-black transition-colors text-sm font-medium group"
          >
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to explore</span>
          </button>
        </div>
      </motion.div>

      {/* Decorative Aurora Sparkle */}
      <div className="absolute top-20 right-20 pointer-events-none opacity-20">
        <Sparkles className="w-24 h-24 text-cyan-400/30 blur-xl" />
      </div>
    </div>
  );
};