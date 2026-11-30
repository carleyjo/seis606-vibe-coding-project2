import { createContext } from 'react';
import type { LoginRequest, RegisterRequest, User } from '../types/auth';

export interface AuthContextValue {
  currentUser: User | null;
  initializationError: string | null;
  login: (request: LoginRequest) => Promise<User>;
  logout: () => void;
  register: (request: RegisterRequest) => Promise<User>;
  updateProfile: (fullName: string) => User;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
