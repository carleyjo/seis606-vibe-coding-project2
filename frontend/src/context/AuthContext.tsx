import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as authService from '../services/authService';
import type { User } from '../types/auth';
import { AuthContext } from './auth-context';
import type { AuthContextValue } from './auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

function readInitialState(): { user: User | null; error: string | null } {
  try {
    return { user: authService.getCurrentUser(), error: null };
  } catch (error) {
    return {
      user: null,
      error: error instanceof Error ? error.message : 'Unable to restore the saved session.',
    };
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [initialState] = useState(readInitialState);
  const [currentUser, setCurrentUser] = useState<User | null>(initialState.user);
  const [initializationError, setInitializationError] = useState<string | null>(initialState.error);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      initializationError,
      async login(request) {
        const user = await authService.login(request);
        setCurrentUser(user);
        setInitializationError(null);
        return user;
      },
      logout() {
        authService.logout();
        setCurrentUser(null);
      },
      async register(request) {
        const user = await authService.register(request);
        setCurrentUser(user);
        setInitializationError(null);
        return user;
      },
      updateProfile(fullName) {
        if (!currentUser) {
          throw new Error('You must be logged in to edit your profile.');
        }
        const user = authService.updateProfile(currentUser.id, fullName);
        setCurrentUser(user);
        return user;
      },
    }),
    [currentUser, initializationError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
