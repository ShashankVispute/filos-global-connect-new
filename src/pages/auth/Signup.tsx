import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Mail, Lock, User, AtSign, Check, X, ShieldCheck } from 'lucide-react';
import { getAuthErrorMessage } from '@/lib/auth';
import { Checkbox } from '@/components/ui/checkbox';
import TermsModal from '@/components/auth/TermsModal';

const Signup = () => {
  const navigate = useNavigate();
  const { signUp, checkUsername , isAuthenticated } = useAuthContext();
  useEffect(() => { if (isAuthenticated) navigate('/', { replace: true }); }, [isAuthenticated, navigate]);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (username.length < 3) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }

    setCheckingUsername(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const available = await checkUsername(username);
      setUsernameAvailable(available);
      setCheckingUsername(false);
    }, 500);

    return () => clearTimeout(debounceRef.current);
  }, [username, checkUsername]);

  const passwordStrength = (() => {
    if (password.length === 0) return null;
    if (password.length < 6) return 'weak';
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return 'fair';
    return 'strong';
  })();

  const strengthClass =
    passwordStrength === 'weak'
      ? 'w-1/3 bg-destructive'
      : passwordStrength === 'fair'
        ? 'w-2/3 bg-accent'
        : 'w-full bg-primary';

  const strengthTextClass =
    passwordStrength === 'weak'
      ? 'text-destructive'
      : passwordStrength === 'fair'
        ? 'text-accent'
        : 'text-primary';

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName || !username || !email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    if (username.length < 3) {
      toast.error('Username must be at least 3 characters');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      toast.error('Username can only contain letters, numbers, and underscores');
      return;
    }

    if (usernameAvailable === false) {
      toast.error('Username is already taken');
      return;
    }

    if (password.length < 6) {
      toast.error('Weak password. Use at least 6 characters.');
      return;
    }

    if (!agreedToTerms) {
      toast.error('Please accept the Terms, Privacy & Permissions to create an account.');
      return;
    }

    setLoading(true);
    const { error } = await signUp(email, password, {
      full_name: fullName.trim(),
      username: username.trim().toLowerCase(),
    });
    setLoading(false);

    if (error) {
      console.error('Signup failed', error);
      toast.error(getAuthErrorMessage(error, 'Signup failed.'));
      return;
    }

    toast.success('Account created! Please check your email to verify.');
    navigate('/auth/login');
  };

  const handleGoogleSignIn = async () => {
    if (!agreedToTerms) {
      toast.error('Please accept the Terms, Privacy & Permissions before continuing.');
      return;
    }
    setGoogleLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/complete-profile`,
          queryParams: { access_type: 'offline', prompt: 'consent' },
        },
      });

      if (error) {
        console.error('Google sign-in failed', error);
        toast.error(getAuthErrorMessage(error, 'Google login failed.'));
      }
      // On success, Supabase redirects the browser — no need to navigate manually
    } catch (error) {
      console.error('Google sign-in failed', error);
      toast.error('Google login failed. Try again later.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-black tracking-tight text-foreground">filos</h1>
            <p className="text-muted-foreground text-sm">Create your account</p>
          </div>

          <Button
            variant="outline"
            className="w-full h-12 text-sm font-medium gap-3 rounded-xl border-border"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || loading}
          >
            {googleLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            )}
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-3 text-muted-foreground">or</span>
            </div>
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Your Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-12 pl-10 rounded-xl bg-secondary/50 border-0 focus-visible:ring-primary"
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Username</Label>
              <div className="relative">
                <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  className="h-12 pl-10 pr-10 rounded-xl bg-secondary/50 border-0 focus-visible:ring-primary"
                  autoComplete="username"
                />
                {username.length >= 3 && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {checkingUsername ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : usernameAvailable ? (
                      <Check className="h-4 w-4 text-primary" />
                    ) : usernameAvailable === false ? (
                      <X className="h-4 w-4 text-destructive" />
                    ) : null}
                  </div>
                )}
              </div>
              {username.length >= 3 && usernameAvailable === false && (
                <p className="text-xs text-destructive">Username is taken</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 pl-10 rounded-xl bg-secondary/50 border-0 focus-visible:ring-primary"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-10 pr-10 rounded-xl bg-secondary/50 border-0 focus-visible:ring-primary"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordStrength && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 rounded-full bg-secondary overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${strengthClass}`} />
                  </div>
                  <span className={`text-xs capitalize ${strengthTextClass}`}>{passwordStrength}</span>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3 space-y-2">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="agree-terms"
                  checked={agreedToTerms}
                  onCheckedChange={(v) => setAgreedToTerms(v === true)}
                  className="mt-0.5"
                />
                <label htmlFor="agree-terms" className="text-xs leading-relaxed text-muted-foreground cursor-pointer">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="text-primary font-semibold hover:underline"
                  >
                    Terms, Privacy Policy &amp; Permissions
                  </button>
                  .
                </label>
              </div>
              <p className="text-[11px] text-muted-foreground/85 pl-6 flex items-start gap-1.5">
                <ShieldCheck size={13} className="text-primary shrink-0 mt-0.5" />
                <span>
                  Data used: name, username, email &amp; profile media. Camera, microphone, and GPS location are only requested when you use those features.
                </span>
              </p>
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-xl font-semibold text-sm"
              disabled={loading || googleLoading || checkingUsername || usernameAvailable === false || !agreedToTerms}
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/auth/login" className="text-primary font-semibold hover:underline">
              Log In
            </Link>
          </p>
        </div>
      </div>
      <TermsModal open={termsOpen} onOpenChange={setTermsOpen} />
    </div>
  );
};

export default Signup;
