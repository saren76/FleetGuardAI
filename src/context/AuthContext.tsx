import React, { createContext, useContext, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthUser {
  name: string;
  email: string;
  company: string;
  mode: 'login' | 'signup' | 'demo';
}

interface AuthContextType {
  user: AuthUser | null;
  login: (params: { email: string; password: string; remember: boolean }) => Promise<void>;
  signup: (params: {
    name: string;
    company: string;
    email: string;
    password: string;
  }) => Promise<void>;
  enterDemo: () => void;
  logout: () => Promise<void>;
}

const STORAGE_KEY = 'fleetguard_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readStoredUser(): AuthUser | null {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);

  const persistUser = (next: AuthUser, remember: boolean) => {
    setUser(next);
    try {
      const payload = JSON.stringify(next);
      if (remember) {
        localStorage.setItem(STORAGE_KEY, payload);
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, payload);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  };

  const login: AuthContextType['login'] = async ({
    email,
    password,
    remember,
  }) => {
    const localName = email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        throw new Error(error.message);
      }
      const meta = data.user?.user_metadata || {};
      persistUser(
        {
          name: (meta.full_name as string) || localName || 'Fleet Operator',
          email,
          company: (meta.company as string) || 'Bengaluru Operations Hub',
          mode: 'login',
        },
        remember
      );
      return;
    }

    persistUser(
      {
        name: localName || 'Fleet Operator',
        email,
        company: 'Bengaluru Operations Hub',
        mode: 'login',
      },
      remember
    );
  };

  const signup: AuthContextType['signup'] = async ({
    name,
    company,
    email,
    password,
  }) => {
    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, company },
        },
      });
      if (error) {
        throw new Error(error.message);
      }
    }

    persistUser(
      {
        name,
        email,
        company,
        mode: 'signup',
      },
      true
    );
  };

  const enterDemo = () => {
    persistUser(
      {
        name: 'Demo Operator',
        email: 'demo@fleetguard.ai',
        company: 'Bengaluru 5-Vehicle Demo',
        mode: 'demo',
      },
      false
    );
  };

  const logout = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, enterDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

