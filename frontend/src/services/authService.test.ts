import { afterEach, describe, expect, it, vi } from 'vitest';
import { register, updateProfile } from './authService';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('backend authentication service', () => {
  it('sends registration fields accepted by the backend and uses the session cookie', async () => {
    const user = {
      id: 'opaque-account-id',
      email: 'traveler@example.com',
      fullName: 'Taylor Traveler',
      savedTripCount: 0,
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user }), { status: 201 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(register({
      fullName: user.fullName,
      email: user.email,
      password: 'a-secure-password',
      confirmPassword: 'a-secure-password',
    })).resolves.toEqual(user);

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/register', expect.objectContaining({
      method: 'POST',
      credentials: 'same-origin',
      body: JSON.stringify({
        fullName: user.fullName,
        email: user.email,
        password: 'a-secure-password',
      }),
    }));
  });

  it('updates the profile through the authenticated backend endpoint', async () => {
    const user = {
      id: 'opaque-account-id',
      email: 'traveler@example.com',
      fullName: 'Casey Traveler',
      savedTripCount: 0,
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(updateProfile(user.fullName)).resolves.toEqual(user);
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/profile', expect.objectContaining({
      method: 'PATCH',
      credentials: 'same-origin',
      body: JSON.stringify({ fullName: user.fullName }),
    }));
  });
});
