import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string;
  phone: string;
  updated_at: string;
  is_admin?: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  isMockMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateProfile: (profileUpdates: Partial<Profile>) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const isMockMode = !isSupabaseConfigured;

  // Fetch or mock profile
  const fetchProfile = async (userId: string) => {
    if (isMockMode) {
      const storedProfile = localStorage.getItem(`mock_profile_${userId}`);
      const storedUser = localStorage.getItem('mock_user');
      const email = storedUser ? JSON.parse(storedUser).email : '';
      const isAdmin = email ? email.toLowerCase().includes('admin') : false;

      if (storedProfile) {
        const parsed = JSON.parse(storedProfile);
        parsed.is_admin = isAdmin;
        setProfile(parsed);
      } else {
        const newMockProfile: Profile = {
          id: userId,
          full_name: 'Alex Rider',
          avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
          phone: '+1 (555) 019-9000',
          updated_at: new Date().toISOString(),
          is_admin: isAdmin,
        };
        localStorage.setItem(`mock_profile_${userId}`, JSON.stringify(newMockProfile));
        setProfile(newMockProfile);
      }
      return;
    }

    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If profile doesn't exist, let's insert a basic one
        if (error.code === 'PGRST116') {
          const newProfile = {
            id: userId,
            full_name: user?.user_metadata?.full_name || 'Valued Driver',
            avatar_url: '',
            phone: '',
            updated_at: new Date().toISOString(),
            is_admin: false,
          };
          await supabase.from('profiles').insert(newProfile);
          setProfile(newProfile);
        } else {
          console.error('Error fetching profile:', error);
        }
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  useEffect(() => {
    if (isMockMode) {
      const savedUser = localStorage.getItem('mock_user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser) as User;
        setUser(parsedUser);
        fetchProfile(parsedUser.id);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (isMockMode) {
      // Mock login validation
      if (!email.includes('@') || password.length < 6) {
        return { error: new Error('Invalid email or password (min 6 characters).') };
      }
      const mockUser: Partial<User> = {
        id: 'mock-user-id-12345',
        email,
        user_metadata: { full_name: 'Alex Rider' },
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('mock_user', JSON.stringify(mockUser));
      setUser(mockUser as User);
      await fetchProfile(mockUser.id!);
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase client uninitialized') };

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (isMockMode) {
      if (!email.includes('@') || password.length < 6) {
        return { error: new Error('Invalid credentials. Password must be >= 6 chars.') };
      }
      const mockUser: Partial<User> = {
        id: 'mock-user-id-12345',
        email,
        user_metadata: { full_name: fullName },
        created_at: new Date().toISOString(),
      };
      localStorage.setItem('mock_user', JSON.stringify(mockUser));
      setUser(mockUser as User);
      
      const newMockProfile: Profile = {
        id: mockUser.id!,
        full_name: fullName,
        avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
        phone: '',
        updated_at: new Date().toISOString(),
        is_admin: email.toLowerCase().includes('admin'),
      };
      localStorage.setItem(`mock_profile_${mockUser.id}`, JSON.stringify(newMockProfile));
      setProfile(newMockProfile);
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase client uninitialized') };

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    return { error };
  };

  const signOut = async () => {
    if (isMockMode) {
      localStorage.removeItem('mock_user');
      setUser(null);
      setProfile(null);
      return;
    }

    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const updateProfile = async (profileUpdates: Partial<Profile>) => {
    if (isMockMode) {
      if (!user) return { error: new Error('Not logged in') };
      const updated = {
        ...profile,
        ...profileUpdates,
        updated_at: new Date().toISOString(),
      } as Profile;
      setProfile(updated);
      localStorage.setItem(`mock_profile_${user.id}`, JSON.stringify(updated));
      return { error: null };
    }

    if (!supabase || !user) return { error: new Error('Uninitialized') };

    const { error } = await supabase
      .from('profiles')
      .update(profileUpdates)
      .eq('id', user.id);

    if (!error && profile) {
      setProfile({ ...profile, ...profileUpdates } as Profile);
    }
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        isMockMode,
        signIn,
        signUp,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
