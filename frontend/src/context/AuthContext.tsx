import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as authService from '../services/authService';
import type { User } from '../types/auth';
import { AuthContext } from './auth-context';
import type { AuthContextValue } from './auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);
  const authChanged = useRef(false);

  useEffect(() => {
    let cancelled = false;
    authService.getCurrentUser()
      .then((user) => {
        if (!cancelled && !authChanged.current) {
          setCurrentUser(user);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setInitializationError(
            error instanceof Error ? error.message : 'Unable to restore the server session.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isInitializing,
      initializationError,
      async login(request) {
        const user = await authService.login(request);
        authChanged.current = true;
        setCurrentUser(user);
        setInitializationError(null);
        return user;
      },
      async logout() {
        await authService.logout();
        authChanged.current = true;
        setCurrentUser(null);
      },
      async register(request) {
        const user = await authService.register(request);
        authChanged.current = true;
        setCurrentUser(user);
        setInitializationError(null);
        return user;
      },
      async updateProfile(fullName) {
        if (!currentUser) {
          throw new Error('You must be logged in to edit your profile.');
        }
        const user = await authService.updateProfile(fullName);
        authChanged.current = true;
        setCurrentUser(user);
        return user;
      },
    }),
    [currentUser, initializationError, isInitializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
