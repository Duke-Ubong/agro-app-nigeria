import React, { createContext, useContext, useState } from 'react';
import { User, UserRole } from '../types';
import { INITIAL_USERS } from '../data/mockData';

const CUSTOM_USER_STORAGE_KEY = 'agro_custom_user';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthLoading: boolean;
  setRole: (role: UserRole) => void;
  registerUserAccount: (newUser: User) => void;
  updateUser: (updates: Partial<User>) => void;
  loginRole: (role: UserRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to null on fresh visits so Intro and Role Selection display first
  const [user, setUser] = useState<User | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        const savedRole = localStorage.getItem('agro_user_role');
        const savedCustomRaw = localStorage.getItem(CUSTOM_USER_STORAGE_KEY);
        if (savedCustomRaw) {
          const parsedCustom = JSON.parse(savedCustomRaw) as User;
          if (parsedCustom && parsedCustom.id && (!savedRole || parsedCustom.role === savedRole)) {
            return parsedCustom;
          }
        }
        if (savedRole) {
          const match = INITIAL_USERS.find((u) => u.role === savedRole);
          if (match) return match;
        }
      }
    } catch (e) {
      // localStorage may fail in restricted sandboxes
    }
    return null;
  });
  const [isAuthLoading] = useState<boolean>(false);

  const setRole = (role: UserRole) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agro_user_role', role);
        localStorage.removeItem(CUSTOM_USER_STORAGE_KEY);
      }
    } catch (e) {}
    const match = INITIAL_USERS.find((u) => u.role === role);
    if (match) {
      setUser(match);
    } else {
      setUser((prev) => (prev ? { ...prev, role } : { ...INITIAL_USERS[0], role }));
    }
  };

  const registerUserAccount = (newUser: User) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agro_user_role', newUser.role);
        localStorage.setItem(CUSTOM_USER_STORAGE_KEY, JSON.stringify(newUser));
      }
    } catch (e) {}
    setUser(newUser);
  };

  const updateUser = (updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      try {
        if (typeof window !== 'undefined' && prev.id.startsWith('usr_reg_')) {
          localStorage.setItem(CUSTOM_USER_STORAGE_KEY, JSON.stringify(updated));
        }
      } catch (e) {}
      return updated;
    });
  };

  const loginRole = (role: UserRole) => {
    setRole(role);
  };

  const logout = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('agro_user_role');
        localStorage.removeItem(CUSTOM_USER_STORAGE_KEY);
      }
    } catch (e) {}
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'farmer',
        isAuthLoading,
        setRole,
        registerUserAccount,
        updateUser,
        loginRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
