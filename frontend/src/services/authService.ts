import type { LoginRequest, RegisterRequest, User } from '../types/auth';

interface CurrentUserResponse {
  user: User | null;
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const user = value as Partial<User>;
  return (
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.fullName === 'string' &&
    typeof user.savedTripCount === 'number'
  );
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error('The authentication server returned an invalid response.');
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) {
    return fallback;
  }
  const error = payload.error;
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
}

async function request(path: string, method: string, body?: object): Promise<unknown> {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await readResponse(response);
  if (!response.ok) {
    throw new Error(getErrorMessage(payload, 'Authentication request failed.'));
  }
  return payload;
}

function parseUserResponse(payload: unknown): User {
  if (!payload || typeof payload !== 'object' || !('user' in payload) || !isUser(payload.user)) {
    throw new Error('The authentication server returned an invalid user.');
  }
  return payload.user;
}

export async function getCurrentUser(): Promise<User | null> {
  const payload = await request('/api/auth/me', 'GET');
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('user' in payload) ||
    (payload.user !== null && !isUser(payload.user))
  ) {
    throw new Error('The authentication server returned an invalid session.');
  }
  return (payload as CurrentUserResponse).user;
}

export async function login(requestData: LoginRequest): Promise<User> {
  return parseUserResponse(await request('/api/auth/login', 'POST', requestData));
}

export async function register(requestData: RegisterRequest): Promise<User> {
  const { fullName, email, password } = requestData;
  return parseUserResponse(await request('/api/auth/register', 'POST', { fullName, email, password }));
}

export async function logout(): Promise<void> {
  await request('/api/auth/logout', 'POST');
}

export async function updateProfile(fullName: string): Promise<User> {
  return parseUserResponse(await request('/api/auth/profile', 'PATCH', { fullName }));
}
