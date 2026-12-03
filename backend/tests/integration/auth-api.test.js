import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createTravelBuddyServer } from "../../src/api/http-server.js";
import { createServerAuthStore } from "../../src/storage/server-auth-store.js";

test("registers, restores, logs in, and logs out using an HttpOnly session cookie", async t => {
  const dataDirectory = await mkdtemp(join(tmpdir(), "travelbuddy-auth-api-"));
  t.after(() => rm(dataDirectory, { recursive: true, force: true }));
  const authStore = await createServerAuthStore({ dataDirectory });
  const server = createTravelBuddyServer(authStore);
  server.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const registration = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Taylor Traveler",
      email: "traveler@example.com",
      password: "a-long-secure-password"
    })
  });
  assert.equal(registration.status, 201);
  const cookie = registration.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  const cookiePair = cookie.split(";")[0];
  const registeredUser = (await registration.json()).user;
  assert.equal(registeredUser.email, "traveler@example.com");
  assert.equal(registeredUser.fullName, "Taylor Traveler");

  const session = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair }
  });
  assert.equal((await session.json()).user.fullName, "Taylor Traveler");

  const profileUpdate = await fetch(`${baseUrl}/api/auth/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookiePair
    },
    body: JSON.stringify({ fullName: "Casey Traveler" })
  });
  assert.equal(profileUpdate.status, 200);
  assert.equal((await profileUpdate.json()).user.fullName, "Casey Traveler");

  const storedAccounts = await readFile(join(dataDirectory, "accounts.json"), "utf8");
  assert.equal(storedAccounts.includes("traveler@example.com"), false);
  assert.equal(storedAccounts.includes("Casey Traveler"), false);
  assert.equal(storedAccounts.includes("a-long-secure-password"), false);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: cookiePair }
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);

  const unauthenticated = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair }
  });
  assert.equal(unauthenticated.status, 200);
  assert.deepEqual(await unauthenticated.json(), { user: null });

  const unauthenticatedProfile = await fetch(`${baseUrl}/api/auth/profile`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fullName: "Unauthorized Update" })
  });
  assert.equal(unauthenticatedProfile.status, 401);

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "TRAVELER@example.com", password: "a-long-secure-password" })
  });
  assert.equal(login.status, 200);
  assert.equal((await login.json()).user.email, "traveler@example.com");
});

test("accepts six-character passwords and rejects shorter ones", async t => {
  const dataDirectory = await mkdtemp(join(tmpdir(), "travelbuddy-auth-api-"));
  t.after(() => rm(dataDirectory, { recursive: true, force: true }));
  const server = createTravelBuddyServer(await createServerAuthStore({ dataDirectory }));
  server.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const shortRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "traveler@example.com", password: "abcde" })
  });
  assert.equal(shortRegistration.status, 400);

  const validRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "traveler@example.com", password: "abcdef" })
  });
  assert.equal(validRegistration.status, 201);

  const failedLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "traveler@example.com", password: "incorrect-password" })
  });
  assert.equal(failedLogin.status, 401);
  assert.deepEqual(await failedLogin.json(), { error: "Email or password is incorrect." });
});
