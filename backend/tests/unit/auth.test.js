import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServerAuthStore } from "../../src/storage/server-auth-store.js";

async function createTestStore(t) {
  const dataDirectory = await mkdtemp(join(tmpdir(), "travelbuddy-auth-"));
  t.after(() => rm(dataDirectory, { recursive: true, force: true }));
  return { dataDirectory, store: await createServerAuthStore({ dataDirectory }) };
}

test("stores encrypted email and salted password hash, and logs in case-insensitively", async t => {
  const { dataDirectory, store } = await createTestStore(t);
  const email = "Traveler@example.com";
  const password = "a-long-secure-password";

  const account = await store.register(email, password);
  const stored = await readFile(join(dataDirectory, "accounts.json"), "utf8");

  assert.equal(account.email, "traveler@example.com");
  assert.equal(stored.includes(email), false);
  assert.equal(stored.includes(password), false);
  assert.equal((await store.login("TRAVELER@example.com", password)).id, account.id);
  await assert.rejects(() => store.login(email, "incorrect-password"), /Email or password is incorrect/);
});

test("rejects duplicate email addresses and creates revocable sessions", async t => {
  const { store } = await createTestStore(t);
  const account = await store.register("traveler@example.com", "a-long-secure-password");

  await assert.rejects(
    () => store.register("TRAVELER@example.com", "another-secure-password"),
    /already exists/
  );
  const token = store.createSession(account.id);
  assert.equal(store.getSession(token).email, account.email);
  store.deleteSession(token);
  assert.equal(store.getSession(token), null);
});

test("persists accounts across store instances", async t => {
  const { dataDirectory, store } = await createTestStore(t);
  const account = await store.register("traveler@example.com", "a-long-secure-password");
  const restartedStore = await createServerAuthStore({ dataDirectory });

  assert.deepEqual(
    await restartedStore.login("traveler@example.com", "a-long-secure-password"),
    account
  );
});

test("updates and persists encrypted profile names", async t => {
  const { dataDirectory, store } = await createTestStore(t);
  const account = await store.register(
    "traveler@example.com",
    "a-long-secure-password",
    "Taylor Traveler"
  );
  const updated = await store.updateProfile(account.id, "Casey Traveler");
  const stored = await readFile(join(dataDirectory, "accounts.json"), "utf8");
  const restartedStore = await createServerAuthStore({ dataDirectory });

  assert.equal(updated.fullName, "Casey Traveler");
  assert.equal(stored.includes("Casey Traveler"), false);
  assert.equal((await restartedStore.login("traveler@example.com", "a-long-secure-password")).fullName, "Casey Traveler");
});
