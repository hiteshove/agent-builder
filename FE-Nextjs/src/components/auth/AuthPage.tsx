import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Chrome,
  ArrowRight,
  Command,
  MessageSquare,
  Mic,
  Bot
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useAppDispatch } from '@/store/hooks';
import { setUser } from '@/store/authSlice';
import { initializeFromSession } from '@/store/slices/userProfileSlice';
import styles from './AuthPage.module.css';
import { motion } from 'motion/react';

interface AuthPageProps {
  onLogin?: (user: unknown) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin: _onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const dispatch = useAppDispatch();

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await api.login({
          email,
          password,
        });

        if (result?.error) {
          throw new Error(result.error);
        }

        // Fetch user profile from backend
        const me = await api.getAboutMe();
        if (me.data) {
          dispatch(setUser(me.data));
          dispatch(
            initializeFromSession({
              name: me.data.name,
              email: me.data.email,
              image: null,
              plan: 'Free Plan',
            })
          );
        }

        toast.success("Welcome back!");
        router.replace('/chat');
        router.refresh();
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

        // Fetch user profile from backend
        const me = await api.getAboutMe();
        if (me.data) {
          dispatch(setUser(me.data));
          dispatch(
            initializeFromSession({
              name: me.data.name,
              email: me.data.email,
              image: null,
              plan: 'Free Plan',
            })
          );
        }
        router.replace('/chat');
        router.refresh();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      toast.error(message);
      console.error("Auth error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'github' | 'google') => {
    try {
      await signIn(provider, { callbackUrl: '/chat' });
    } catch (_err: unknown) {
      toast.error(`Failed to sign in with ${provider}`);
    }
  };

  return (
    <div className={styles.enhanceLoginFormDesign}>
      {/* Left Section */}
      <div className={styles.leftminimalsection}>
        <div className={styles.container11}>
          <div className={styles.container12} />
          <div className={styles.container13} />
          <div className={styles.container15} />
        </div>
        
        <div className={styles.container16}>
          <div className={styles.logoWrapper}>
             <Command size={48} className="text-slate-900" strokeWidth={1.5} />
          </div>
          <div className={styles.heading1}>
             <div className={styles.welcomeTo}>Welcome to</div>
             <div className={styles.aiPoweredAgents}>AI-Powered Agents</div>
          </div>
          <div className={styles.container18} />
          
          <div className={styles.paragraph9}>
            Experience intelligent call analysis with our modern platform
            designed to elevate agent performance.
          </div>

          <div className={styles.orbitSection}>
             {/* Orbit Circle */}
             <div className={styles.orbitCircle} />
             <div className={styles.orbitDot} />
             
             {/* Center Element */}
             <div className={styles.agentsGroup}>
               <div className={styles.agentsText}>Agents</div>
             </div>

             {/* Floating Badges */}
             <div className={`${styles.badge} ${styles.badgeChat}`}>
               <MessageSquare size={20} className="text-white" color='#C27AFF' />
               <span className={styles.voice}>Chat</span>
             </div>

             <div className={`${styles.badge} ${styles.badgeVoice}`}>
               <Mic size={20} className="text-white" color='#3B82F6' />
               <span className={styles.voice}>Voice</span>
             </div>

             <div className={`${styles.badge} ${styles.badgeAgentic}`}>
               <Bot size={20} className="text-white" color='#FB64B6' />
               <span className={styles.voice}>Agentic</span>
             </div>
          </div>
        </div>
      </div>
      
      {/* Right Section */}
      <div className={styles.rightloginsection}>
        <div className={styles.loginContentWrapper}>
          
          <div className={styles.headerSection}>
            <div className={styles.signIn}>{isLogin ? "Sign In" : "Sign Up"}</div>
            <div className={styles.enterYourCredentials}>
              {isLogin ? "Enter your credentials to access your account" : "Create an account to get started"}
            </div>
          </div>
          
          <div className={styles.formCard}>
              {/* Email Field */}
              <div className={styles.inputGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.labelText}>Email address</label>
                </div>
                <div className={styles.inputWrapper}>
                  <Mail className={styles.inputIcon} />
                  <input 
                    type="email" 
                    className={styles.inputField}
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className={styles.inputGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.labelText}>Password</label>
                  {isLogin && (
                    <span className={styles.forgotPassword}>Forgot Password?</span>
                  )}
                </div>
                <div className={styles.inputWrapper}>
                  <Lock className={styles.inputIcon} />
                  <input 
                    type="password" 
                    className={styles.inputField}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* Sign In Button */}
              <button className={styles.submitButton} onClick={() => handleSubmit()}>
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                  />
                ) : (
                  <>
                    <span>{isLogin ? "Sign in" : "Create account"}</span>
                    <ArrowRight size={20} />
                  </>
                )}
              </button>

              {/* Divider */}
              <div className={styles.divider}>
                <div className={styles.line} />
                <span>Or continue with</span>
                <div className={styles.line} />
              </div>

              {/* SSO Buttons */}
              <div className={styles.ssoButtons}>
                <div className={styles.ssoButton} onClick={() => handleOAuth('google')}>
                  <Chrome size={20} />
                  <span className={styles.ssoText}>SSO</span>
                </div>
              </div>
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
            <span className={styles.linkText} onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? "Sign up for free" : "Sign in instead"}
            </span>
          </div>

        </div>
      </div>
    </div>
  );
};
