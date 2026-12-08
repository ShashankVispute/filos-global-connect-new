import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { AtSign, Check, Loader2, User, X } from 'lucide-react';

const CompleteProfile = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, isAuthenticated, checkUsername } = useAuthContext();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      navigate('/auth/login', { replace: true });
      return;
    }

    const createdMs = user.created_at ? new Date(user.created_at).getTime() : 0;
    const lastSignInMs = user.last_sign_in_at ? new Date(user.last_sign_in_at).getTime() : createdMs;
    const isNewAccount = createdMs > 0 && Math.abs(lastSignInMs - createdMs) < 120_000 && Date.now() - createdMs < 600_000;
    const alreadyDone = localStorage.getItem(`filos_profile_setup_${user.id}`) === 'done';

    if (!isNewAccount || alreadyDone) {
      navigate('/', { replace: true });
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  useEffect(() => {
    if (profile) {
      setFullName((prev) => prev || profile.display_name || '');
      setUsername((prev) => prev || profile.username || '');
    } else if (user?.user_metadata) {
      setFullName((prev) => prev || user.user_metadata.full_name || user.user_metadata.name || '');
    }
  }, [profile, user]);

  useEffect(() => {
    const normalized = username.trim().toLowerCase();
    if (normalized.length < 3) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }

    if (profile?.username && normalized === profile.username.toLowerCase()) {
      setUsernameAvailable(true);
      setCheckingUsername(false);
      return;
    }

    setCheckingUsername(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const available = await checkUsername(normalized);
      setUsernameAvailable(available);
      setCheckingUsername(false);
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [username, profile?.username, checkUsername]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const cleanName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanName || !cleanUsername) {
      toast.error('Please enter both your full name and username.');
      return;
    }

    if (cleanUsername.length < 3 || !/^[a-z0-9_]+$/.test(cleanUsername)) {
      toast.error('Username must be at least 3 characters (letters, numbers, underscores only).');
      return;
    }

    if (usernameAvailable === false) {
      toast.error('That username is already taken.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: cleanName,
          username: cleanUsername,
        })
        .or(`user_id.eq.${user.id},id.eq.${user.id}`);

      if (error) {
        if (error.message?.toLowerCase().includes('unique')) {
          toast.error('That username is already taken.');
        } else {
          toast.error(error.message || 'Could not save profile.');
        }
        return;
      }

      localStorage.setItem(`filos_profile_setup_${user.id}`, 'done');
      toast.success('Profile ready! Welcome to Filos.');
      navigate('/', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-black tracking-tight text-foreground">filos</h1>
            <p className="text-sm text-muted-foreground">Choose your Full Name &amp; Username</p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Your Full Name"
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

            <Button
              type="submit"
              className="w-full h-12 rounded-xl font-semibold text-sm"
              disabled={saving || checkingUsername || usernameAvailable === false}
            >
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Continue to Filos'}
            </Button>

            <button
              type="button"
              onClick={() => {
                if (user) localStorage.setItem(`filos_profile_setup_${user.id}`, 'done');
                navigate('/', { replace: true });
              }}
              className="w-full text-center text-xs text-muted-foreground hover:text-foreground py-1"
            >
              Skip for now
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CompleteProfile;
