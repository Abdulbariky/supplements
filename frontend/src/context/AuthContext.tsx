// ================================
// FIXED: src/context/AuthContext.tsx - Remove conflicting redirects
// ================================
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import apiClient, { User, handleApiError } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (userData: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (userData: Partial<User>) => Promise<void>;
  clearError: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// ✅ FIXED: Simplified guest-only hook without automatic redirects
export const useGuestOnly = () => {
  const { user, loading } = useAuth();
  return {
    isLoading: loading,
    shouldRedirect: !loading && !!user
  };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const clearError = () => setError(null);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('auth_token');
        if (token) {
          const userData = await apiClient.getCurrentUser();
          setUser(userData);
        }
      } catch (err) {
        console.error('Failed to initialize auth:', err);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('admin_token');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.login(credentials);

      const { access_token, user } = response;

      localStorage.setItem('auth_token', access_token);
      
      // Store admin token for admin users
      if (user.role === 'admin') {
        localStorage.setItem('admin_token', access_token);
      }

      setUser(user);
      
      // ✅ FIXED: Let individual pages handle their own redirects
      // Don't redirect automatically from AuthContext
      
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.register(userData);

      const { access_token, user } = response;

      localStorage.setItem('auth_token', access_token);
      
      if (user.role === 'admin') {
        localStorage.setItem('admin_token', access_token);
      }

      setUser(user);
      
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await apiClient.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('admin_token');
      setUser(null);
      router.push('/');
    }
  };

  const updateProfile = async (userData: Partial<User>): Promise<void> => {
    try {
      setLoading(true);
      const updatedUser = await apiClient.updateProfile(userData);
      setUser(updatedUser);
    } catch (err) {
      handleApiError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    isLoading: loading,
    error,
    login,
    register,
    logout,
    updateProfile,
    clearError,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;