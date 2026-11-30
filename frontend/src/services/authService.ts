import type { LoginRequest, RegisterRequest, User } from '../types/auth';

interface StoredUser extends User {
  passwordSalt: string;
  passwordHash: string;
}

const USERS_STORAGE_KEY = 'travelbuddy.users';
const SESSION_STORAGE_KEY = 'travelbuddy.session';
const PASSWORD_ITERATIONS = 120_000;

function readUsers(): StoredUser[] {
  const storedValue = localStorage.getItem(USERS_STORAGE_KEY);
  if (!storedValue) {
    return [];
  }

  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(storedValue);
  } catch {
    throw new Error('Saved account data is invalid. Clear TravelBuddy local storage to continue.');
  }

  if (
    !Array.isArray(parsedValue) ||
    !parsedValue.every(
      (user): user is StoredUser =>
        Boolean(user) &&
        typeof user === 'object' &&
        typeof user.id === 'string' &&
        typeof user.fullName === 'string' &&
        typeof user.email === 'string' &&
        typeof user.savedTripCount === 'number' &&
        typeof user.passwordSalt === 'string' &&
        typeof user.passwordHash === 'string',
    )
  ) {
    throw new Error('Saved account data is invalid. Clear TravelBuddy local storage to continue.');
  }

  return parsedValue;
}

function readSession(): User | null {
  const storedValue = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!storedValue) {
    return null;
  }

  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(storedValue);
  } catch {
    throw new Error('Saved session data is invalid. Clear TravelBuddy local storage to continue.');
  }

  if (
    !parsedValue ||
    typeof parsedValue !== 'object' ||
    typeof (parsedValue as User).id !== 'string' ||
    typeof (parsedValue as User).fullName !== 'string' ||
    typeof (parsedValue as User).email !== 'string' ||
    typeof (parsedValue as User).savedTripCount !== 'number'
  ) {
    throw new Error('Saved session data is invalid. Clear TravelBuddy local storage to continue.');
  }

  return parsedValue as User;
}

function encodeBytes(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function decodeBytes(value: string): Uint8Array<ArrayBuffer> {
  const decoded = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(decoded.length));
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

function requireCrypto(): Crypto {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure browser crypto is unavailable. Run TravelBuddy on localhost or HTTPS.');
  }

  return globalThis.crypto;
}

async function hashPassword(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const cryptoApi = requireCrypto();
  const key = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const hash = await cryptoApi.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PASSWORD_ITERATIONS },
    key,
    256,
  );

  return encodeBytes(new Uint8Array(hash));
}

function saveSession(user: User): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
}

export function getCurrentUser(): User | null {
  return readSession();
}

export async function register(request: RegisterRequest): Promise<User> {
  const fullName = request.fullName.trim();
  const email = request.email.trim().toLowerCase();

  if (!fullName || !email) {
    throw new Error('Enter your full name and email address.');
  }
  if (request.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  if (request.password !== request.confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  const users = readUsers();
  if (users.some((user) => user.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const cryptoApi = requireCrypto();
  const salt = new Uint8Array(new ArrayBuffer(16));
  cryptoApi.getRandomValues(salt);
  const user: StoredUser = {
    id: cryptoApi.randomUUID(),
    fullName,
    email,
    savedTripCount: 0,
    passwordSalt: encodeBytes(salt),
    passwordHash: await hashPassword(request.password, salt),
  };

  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([...users, user]));
  const publicUser: User = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    savedTripCount: user.savedTripCount,
  };
  saveSession(publicUser);

  return publicUser;
}

export async function login(request: LoginRequest): Promise<User> {
  const email = request.email.trim().toLowerCase();
  const storedUser = readUsers().find((user) => user.email === email);

  if (!storedUser) {
    throw new Error('Email or password is incorrect.');
  }

  const actualHash = await hashPassword(request.password, decodeBytes(storedUser.passwordSalt));
  if (actualHash !== storedUser.passwordHash) {
    throw new Error('Email or password is incorrect.');
  }

  const user: User = {
    id: storedUser.id,
    fullName: storedUser.fullName,
    email: storedUser.email,
    savedTripCount: storedUser.savedTripCount,
  };
  saveSession(user);
  return user;
}

export function logout(): void {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

export function updateProfile(userId: string, fullName: string): User {
  const normalizedName = fullName.trim();
  if (!normalizedName) {
    throw new Error('Full name cannot be empty.');
  }

  const users = readUsers();
  const userIndex = users.findIndex((user) => user.id === userId);
  if (userIndex === -1) {
    throw new Error('User account could not be found.');
  }

  const updatedStoredUser = { ...users[userIndex], fullName: normalizedName };
  users[userIndex] = updatedStoredUser;
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));

  const updatedUser: User = {
    id: updatedStoredUser.id,
    fullName: updatedStoredUser.fullName,
    email: updatedStoredUser.email,
    savedTripCount: updatedStoredUser.savedTripCount,
  };
  saveSession(updatedUser);
  return updatedUser;
}
