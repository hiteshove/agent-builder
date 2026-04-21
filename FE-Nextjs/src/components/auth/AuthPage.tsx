import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Chrome,
  ArrowRight,
  Command,
  MessageSquare,
  Mic,
  Bot,
  Building2,
  User as UserIcon,
  Check,
  Eye,
  EyeOff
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
  const [emailError, setEmailError] = useState('');
  const [isEmailTouched, setIsEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const dispatch = useAppDispatch();

  const validateEmail = (value: string): string => {
    const trimmedEmail = value.trim();

    if (!trimmedEmail) {
      return 'Email is required';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address';
    }

    return '';
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setIsEmailTouched(true);
    setEmailError(validateEmail(value));
  };

  const handleEmailBlur = () => {
    setIsEmailTouched(true);
    setEmailError(validateEmail(email));
  };

  const getFriendlyAuthErrorMessage = (
    rawError: string | undefined,
    status: number | undefined,
    mode: 'login' | 'signup'
  ): string => {
    const normalizedError = (rawError || 'Something went wrong on our side. Please try again in a moment.');
    const normalizedErrorLower = normalizedError.toLowerCase();

    if (
      normalizedErrorLower.includes('password is not strong enough') ||
      normalizedErrorLower.includes('must contain') ||
      normalizedErrorLower.includes('uppercase') ||
      normalizedErrorLower.includes('lowercase') ||
      normalizedErrorLower.includes('number') ||
      normalizedErrorLower.includes('special')
    ) {
      return 'Password must include uppercase, lowercase, number, and special character.';
    }

    if (normalizedErrorLower.includes('password') && normalizedErrorLower.includes('8')) {
      return 'Password must be at least 8 characters long.';
    }

    if (status === 400) {
      return mode === 'login'
        ? 'Please check your email and password and try again.'
        : 'Please check your details and try again.';
    }

    if (status === 401) {
      return 'Incorrect email or password.';
    }

    if (status === 403) {
      return 'Your account is not allowed to access this workspace.';
    }

    if (status === 404 && mode === 'login') {
      return 'No account found with this email.';
    }

    if (status === 409) {
      return mode === 'signup'
        ? 'An account with this email already exists.'
        : 'This account already exists. Please sign in.';
    }

    if (status && status >= 500) {
      return 'Something went wrong on our side. Please try again in a moment.';
    }

    if (
      normalizedErrorLower.includes('network') ||
      normalizedErrorLower.includes('failed to fetch') ||
      normalizedErrorLower.includes('timeout')
    ) {
      return 'Unable to connect right now. Please check your internet and try again.';
    }

    if (normalizedErrorLower.includes('status code 400')) {
      return mode === 'login'
        ? 'Please check your email and password and try again.'
        : 'Please check your details and try again.';
    }

    if (normalizedErrorLower.includes('status code 401')) {
      return 'Incorrect email or password.';
    }

    if (normalizedErrorLower.includes('already exists')) {
      return 'An account with this email already exists.';
    }

    if (normalizedErrorLower.includes('must be an email')) {
      return 'Please enter a valid email address.';
    }

    if (normalizedErrorLower.includes('fullname') && normalizedErrorLower.includes('empty')) {
      return 'Please enter your full name.';
    }

    if (normalizedErrorLower.includes('companyname') && normalizedErrorLower.includes('empty')) {
      return 'Please enter your company name.';
    }

    if (normalizedErrorLower.includes('agreetoterms')) {
      return 'Please agree to the Terms of Service and Privacy Policy.';
    }

    if (normalizedErrorLower.includes('invalid credentials')) {
      return 'Incorrect email or password.';
    }

    if (rawError && !normalizedError.includes('request failed with status code')) {
      return rawError;
    }

    return mode === 'login'
      ? 'Unable to sign in right now. Please try again.'
      : 'Unable to create your account right now. Please try again.';
  };

  const getPasswordValidationError = (value: string): string => {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Z]/.test(value)) return 'Password must include at least one uppercase letter.';
    if (!/[a-z]/.test(value)) return 'Password must include at least one lowercase letter.';
    if (!/\d/.test(value)) return 'Password must include at least one number.';
    if (!/[^A-Za-z0-9]/.test(value)) return 'Password must include at least one special character.';
    return '';
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedEmail = email.trim();
    const currentEmailError = validateEmail(trimmedEmail);
    if (currentEmailError) {
      setIsEmailTouched(true);
      setEmailError(currentEmailError);
      toast.error(currentEmailError, { id: 'auth-toast' });
      return;
    }

    setEmailError('');

    // Validation for login
    if (isLogin) {
      if (!password) {
        toast.error("Please fill in all fields", { id: 'auth-toast' });
        return;
      }
    } else {
      // Validation for signup
      if (!password || !fullName.trim() || !companyName.trim()) {
        toast.error("Please fill in all fields", { id: 'auth-toast' });
        return;
      }
      const passwordError = getPasswordValidationError(password);
      if (passwordError) {
        toast.error(passwordError, { id: 'auth-toast' });
        return;
      }
      if (!agreeToTerms) {
        toast.error("Please agree to the terms and conditions", { id: 'auth-toast' });
        return;
      }
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await api.login({
          email: trimmedEmail,
          password,
        });

        if (result?.error) {
          toast.error(getFriendlyAuthErrorMessage(result.error, result.status, 'login'), { id: 'auth-toast' });
          return;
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
              companyRole: me.data.companyRole ?? null,
            })
          );
        }

        toast.success("Welcome back!", { id: 'auth-toast' });
        router.replace('/chat');
        router.refresh();
      } else {
        // Use the new signup endpoint with company creation
        const response = await api.signup({
          workEmail: trimmedEmail,
          password,
          fullName: fullName.trim(),
          companyName: companyName.trim(),
          agreeToTerms,
        });

        if (response.error) {
          toast.error(getFriendlyAuthErrorMessage(response.error, response.status, 'signup'), { id: 'auth-toast' });
          return;
        }

        toast.success("Account created successfully!", { id: 'auth-toast' });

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
              companyRole: me.data.companyRole ?? null,
            })
          );
        }
        router.replace('/chat');
        router.refresh();
      }
    } catch (err: unknown) {
      const fallbackMessage = isLogin
        ? 'Unable to sign in right now. Please try again.'
        : 'Unable to create your account right now. Please try again.';
      const technicalMessage = err instanceof Error ? err.message : undefined;
      toast.error(getFriendlyAuthErrorMessage(technicalMessage, undefined, isLogin ? 'login' : 'signup') || fallbackMessage, { id: 'auth-toast' });
      console.error("Auth error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'github' | 'google') => {
    try {
      await signIn(provider, { callbackUrl: '/chat' });
    } catch (_err: unknown) {
      toast.error(`Failed to sign in with ${provider}`, { id: 'auth-toast' });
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
            <div className={styles.aiPoweredAgents}>Agent Builder</div>
          </div>
          <div className={styles.container18} />

          <div className={styles.paragraph9}>
            Build micro agents using natural language and deploy them with one click.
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
            {/* Full Name Field - Only for signup */}
            {!isLogin && (
              <div className={styles.inputGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.labelText}>Full Name</label>
                </div>
                <div className={styles.inputWrapper}>
                  <UserIcon className={styles.inputIcon} />
                  <input
                    type="text"
                    className={styles.inputField}
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^a-zA-Z0-9\s.]/g, '');
                      setFullName(value);
                    }}
                  />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <label className={styles.labelText}>{isLogin ? "Email address" : "Work Email"}</label>
              </div>
              <div className={styles.inputWrapper}>
                <Mail className={styles.inputIcon} />
                <input
                  type="email"
                  className={`${styles.inputField} ${emailError ? styles.inputFieldError : ''}`}
                  placeholder={isLogin ? "name@company.com" : "you@company.com"}
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  onBlur={handleEmailBlur}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? 'auth-email-error' : undefined}
                />
              </div>
              {emailError && (
                <p id="auth-email-error" className={styles.fieldError} role="alert">
                  {emailError}
                </p>
              )}
            </div>

            {/* Company Name Field - Only for signup */}
            {!isLogin && (
              <div className={styles.inputGroup}>
                <div className={styles.labelRow}>
                  <label className={styles.labelText}>Company Name</label>
                </div>
                <div className={styles.inputWrapper}>
                  <Building2 className={styles.inputIcon} />
                  <input
                    type="text"
                    className={styles.inputField}
                    placeholder="Acme Inc."
                    value={companyName}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^a-zA-Z0-9\s.]/g, '');
                      setCompanyName(value);
                    }}
                  />
                </div>
              </div>
            )}

            {/* Password Field */}
            <div className={styles.inputGroup}>
              {/* <div className={styles.labelRow}>
                  <label className={styles.labelText}>Password</label>
                  {isLogin && (
                    <span className={styles.forgotPassword}>Forgot Password?</span>
                  )}
                </div> */}
              <div className={styles.inputWrapper}>
                <Lock className={styles.inputIcon} />
                <input
                  type={showPassword ? "text" : "password"}
                  className={styles.passwordField}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className={styles.eyeIcon}
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Terms Checkbox - Only for signup */}
            {!isLogin && (
              <div className={styles.checkboxGroup}>
                <button
                  type="button"
                  className={`${styles.checkbox} ${agreeToTerms ? styles.checked : ''}`}
                  onClick={() => setAgreeToTerms(!agreeToTerms)}
                >
                  {agreeToTerms && <Check size={14} />}
                </button>
                <span className={styles.checkboxLabel}>
                  I agree to the <a href="/terms" className={styles.linkText}>Terms of Service</a> and <a href="/privacy" className={styles.linkText}>Privacy Policy</a>
                </span>
              </div>
            )}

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
            {/* <div className={styles.divider}>
                <div className={styles.line} />
                <span>Or continue with</span>
                <div className={styles.line} />
              </div> */}

            {/* SSO Buttons */}
            {/* <div className={styles.ssoButtons}>
                <div className={styles.ssoButton} onClick={() => handleOAuth('google')}>
                  <Chrome size={20} />
                  <span className={styles.ssoText}>SSO</span>
                </div>
              </div> */}
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
            <span
              className={styles.linkText}
              onClick={() => {
                setIsLogin(!isLogin);
                if (isEmailTouched) {
                  setEmailError(validateEmail(email));
                }
              }}
            >
              {isLogin ? "Sign up for free" : "Sign in instead"}
            </span>
          </div>

        </div>
      </div>
    </div>
  );
};
