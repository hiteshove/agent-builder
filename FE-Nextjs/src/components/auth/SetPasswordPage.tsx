'use client';

import React, { useState, useEffect, Suspense } from 'react';
import {
  Lock,
  ArrowRight,
  Command,
  MessageSquare,
  Mic,
  Bot,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppDispatch } from '@/store/hooks';
import { setUser } from '@/store/authSlice';
import { initializeFromSession } from '@/store/slices/userProfileSlice';
import styles from './AuthPage.module.css';
import { motion } from 'motion/react';

const SetPasswordContent: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setIsTokenValid(false);
      toast.error('Invalid or missing invite token');
    } else {
      setIsTokenValid(true);
    }
  }, [token]);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(pwd)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(pwd)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(pwd)) {
      return 'Password must contain at least one number';
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) {
      return 'Password must contain at least one special character';
    }
    return null;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!token) {
      toast.error('Invalid or missing invite token');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.setPasswordFromInvite({
        token,
        password,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      toast.success('Password set successfully!');

      const me = await api.getAboutMe();
      if (me.data) {
        dispatch(setUser(me.data));
        dispatch(
          initializeFromSession({
            name: me.data.name,
            email: me.data.email,
            image: null,
            plan: 'Free Plan',
            companyRole: me.data.companyRole ?? null,
          })
        );
      }

      router.replace('/chat');
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to set password';
      toast.error(message);
      console.error('Set password error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isTokenValid === false) {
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
              <div className={styles.aiPoweredAgents}>Agent Builder</div>
            </div>
            <div className={styles.container18} />
            
            <div className={styles.paragraph9}>
              Build micro agents using natural language and deploy them with one click.
            </div>

            <div className={styles.orbitSection}>
              <div className={styles.orbitCircle} />
              <div className={styles.orbitDot} />
              
              <div className={styles.agentsGroup}>
                <div className={styles.agentsText}>Agents</div>
              </div>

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
              <div className={styles.signIn}>Invalid Link</div>
              <div className={styles.enterYourCredentials}>
                This invite link is invalid or has expired. Please contact your administrator for a new invite.
              </div>
            </div>
            
            <div className={styles.formCard}>
              <button className={styles.submitButton} onClick={() => router.push('/login')}>
                <span>Go to Login</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            <div className={styles.aiPoweredAgents}>Agent Builder</div>
          </div>
          <div className={styles.container18} />
          
          <div className={styles.paragraph9}>
            Build micro agents using natural language and deploy them with one click.
          </div>

          <div className={styles.orbitSection}>
            <div className={styles.orbitCircle} />
            <div className={styles.orbitDot} />
            
            <div className={styles.agentsGroup}>
              <div className={styles.agentsText}>Agents</div>
            </div>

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
            <div className={styles.signIn}>Set Password</div>
            <div className={styles.enterYourCredentials}>
              Create a strong password to secure your account
            </div>
          </div>
          
          <div className={styles.formCard}>
            {/* Password Field */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <label className={styles.labelText}>Password</label>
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

            {/* Confirm Password Field */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <label className={styles.labelText}>Confirm Password</label>
              </div>
              <div className={styles.inputWrapper}>
                <Lock className={styles.inputIcon} />
                <input 
                  type="password" 
                  className={styles.inputField}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button className={styles.submitButton} onClick={() => handleSubmit()}>
              {isLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : (
                <>
                  <span>Set Password</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SetPasswordPage: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className={styles.enhanceLoginFormDesign}>
          <div className={styles.rightloginsection}>
            <div className={styles.loginContentWrapper}>
              <p>Loading...</p>
            </div>
          </div>
        </div>
      }
    >
      <SetPasswordContent />
    </Suspense>
  );
};
