import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { tokenService } from '../services/TokenService';
import { endSession, getUserInfo, refreshAccessToken, setTokenExpirationCallback, startSession } from '../services/api';
import { useUser } from './UserContext';

const REFRESH_MARGIN_MS = 5 * 60 * 1000;

interface AuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (code: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const { setUser } = useUser();
  const initializationDone = useRef(false);

  const logout = useCallback(() => {
    console.log('Logging out user');
    endSession();
    tokenService.removeToken();
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  }, [setUser]);

  // Initialize authentication state from localStorage - run only once
  useEffect(() => {
    if (initializationDone.current) return;

    const initializeAuth = async () => {
      const storedToken = tokenService.getToken();

      if (!storedToken) {
        setIsAuthenticated(false);
        setIsInitializing(false);
        initializationDone.current = true;
        return;
      }

      // Token exists in localStorage, assume it's valid initially
      setToken(storedToken);
      setIsAuthenticated(true);

      // Try to fetch user info to populate user context - only if user context is empty
      try {
        const userInfo = await getUserInfo();
        setUser(userInfo);
      } catch (error) {
        console.warn('Failed to fetch user info on initialization:', error);
        // Don't logout here - let the API interceptor handle actual token expiration
      } finally {
        setIsInitializing(false);
        initializationDone.current = true;
      }
    };

    initializeAuth();
  }, []); // Empty dependency array - run only once

  // Set up token expiration callback - run only once
  useEffect(() => {
    setTokenExpirationCallback(() => {
      console.log('Token expired detected by API interceptor, triggering logout');
      logout();
    });
  }, [logout]);

  // a sleeping tab misses the timer; its next request gets a 401 and refreshes then
  useEffect(() => {
    if (!isAuthenticated) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const schedule = () => {
      const delay = Math.max(0, tokenService.getExpiresAt() - Date.now() - REFRESH_MARGIN_MS);
      timer = setTimeout(async () => {
        if (await refreshAccessToken() && !cancelled) schedule();
      }, delay);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isAuthenticated]);

  const login = useCallback(async (code: string) => {
    try {
      await startSession(code);
      setToken(tokenService.getToken());
      setIsAuthenticated(true);
      setUser(await getUserInfo());
    } catch (error) {
      console.error('Failed to sign in:', error);
      logout();
    }
  }, [setUser, logout]);

  const value = {
    token,
    isAuthenticated,
    isInitializing,
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
