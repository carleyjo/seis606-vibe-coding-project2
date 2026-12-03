import { createContext } from 'react';
import type { LoginRequest, RegisterRequest, User } from '../types/auth';

export interface AuthContextValue {
  currentUser: User | null;
  isInitializing: boolean;
  initializationError: string | null;
  login: (request: LoginRequest) => Promise<User>;
  logout: () => Promise<void>;
  register: (request: RegisterRequest) => Promise<User>;
  updateProfile: (fullName: string) => Promise<User>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
