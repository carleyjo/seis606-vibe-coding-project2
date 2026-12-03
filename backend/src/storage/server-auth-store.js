import { Buffer } from "node:buffer";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scrypt as callbackScrypt,
  timingSafeEqual
} from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { promisify } from "node:util";

const scrypt = promisify(callbackScrypt);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_HASH_LENGTH = 64;
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const EMPTY_PASSWORD_SALT = Buffer.alloc(16);
const EMPTY_PASSWORD_HASH = Buffer.alloc(PASSWORD_HASH_LENGTH);

export async function createServerAuthStore({
  dataDirectory = getDefaultDataDirectory()
} = {}) {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  const masterKey = await loadOrCreateKey(join(dataDirectory, "auth.key"));
  const emailIndexKey = deriveKey(masterKey, "email-index");
  const emailEncryptionKey = deriveKey(masterKey, "email-encryption");
  const usersPath = join(dataDirectory, "accounts.json");
  let users = await readUsers(usersPath);
  const sessions = new Map();

  return {
    async register(email, password) {
      const normalizedEmail = normalizeEmail(email);
      validatePassword(password);
      const id = getEmailId(normalizedEmail, emailIndexKey);
      if (users.some(user => user.id === id)) {
        throw createAuthError(409, "An account with that email already exists.");
      }

      const salt = randomBytes(16);
      const passwordHash = await hashPassword(password, salt);
      const account = {
        id,
        email: encryptEmail(normalizedEmail, emailEncryptionKey),
        passwordSalt: salt.toString("base64url"),
        passwordHash: passwordHash.toString("base64url")
      };
      const nextUsers = [...users, account];
      await writeUsers(usersPath, nextUsers);
      users = nextUsers;
      return { id, email: normalizedEmail };
    },

    async login(email, password) {
      const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      const id = getEmailId(normalizedEmail, emailIndexKey);
      const user = users.find(item => item.id === id);
      const salt = user ? Buffer.from(user.passwordSalt, "base64url") : EMPTY_PASSWORD_SALT;
      const expectedHash = user
        ? Buffer.from(user.passwordHash, "base64url")
        : EMPTY_PASSWORD_HASH;
      const safePassword = typeof password === "string" && password.length <= 1024
        ? password
        : "";
      const passwordHash = await hashPassword(safePassword, salt);

      if (!user || !timingSafeEqual(passwordHash, expectedHash)) {
        throw createAuthError(401, "Email or password is incorrect.");
      }
      return { id: user.id, email: decryptEmail(user.email, emailEncryptionKey) };
    },

    createSession(userId) {
      if (!users.some(user => user.id === userId)) {
        throw new Error("Cannot create a session for an unknown account.");
      }
      const token = randomBytes(32).toString("base64url");
      sessions.set(token, {
        userId,
        expiresAt: Date.now() + SESSION_LIFETIME_MS
      });
      return token;
    },

    getSession(token) {
      if (typeof token !== "string") return null;
      const session = sessions.get(token);
      if (!session) return null;
      if (session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return null;
      }
      const user = users.find(item => item.id === session.userId);
      if (!user) return null;
      return { id: user.id, email: decryptEmail(user.email, emailEncryptionKey) };
    },

    deleteSession(token) {
      if (typeof token === "string") sessions.delete(token);
    }
  };
}

function getDefaultDataDirectory() {
  const dataRoot = process.env.LOCALAPPDATA
    || process.env.XDG_DATA_HOME
    || join(homedir(), ".local", "share");
  return join(dataRoot, "TravelBuddy");
}

async function loadOrCreateKey(keyPath) {
  try {
    return validateKey(await readFile(keyPath));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const key = randomBytes(32);
  try {
    await writeFile(keyPath, key, { flag: "wx", mode: 0o600 });
    return key;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return validateKey(await readFile(keyPath));
  }
}

function validateKey(key) {
  if (key.length !== 32) throw new Error("The local account-encryption key is invalid.");
  return key;
}

function deriveKey(masterKey, purpose) {
  return createHmac("sha256", masterKey).update(`travelbuddy:${purpose}`).digest();
}

async function readUsers(usersPath) {
  let contents;
  try {
    contents = await readFile(usersPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  let data;
  try {
    data = JSON.parse(contents);
  } catch {
    throw new Error("The local account database is invalid JSON.");
  }
  if (data.version !== 1 || !Array.isArray(data.users)) {
    throw new Error("The local account database has an unsupported format.");
  }
  return data.users;
}

async function writeUsers(usersPath, users) {
  const tempPath = `${usersPath}.${randomBytes(8).toString("hex")}.tmp`;
  await writeFile(tempPath, JSON.stringify({ version: 1, users }), {
    flag: "wx",
    mode: 0o600
  });
  await rename(tempPath, usersPath);
}

function normalizeEmail(email) {
  if (typeof email !== "string") {
    throw createAuthError(400, "Enter a valid email address.");
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw createAuthError(400, "Enter a valid email address.");
  }
  return normalizedEmail;
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH || password.length > 1024) {
    throw createAuthError(400, `Password must be between ${PASSWORD_MIN_LENGTH} and 1024 characters.`);
  }
}

function getEmailId(email, key) {
  return createHmac("sha256", key).update(email).digest("hex");
}

function encryptEmail(email, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(email, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
    ciphertext: ciphertext.toString("base64url")
  };
}

function decryptEmail(encryptedEmail, key) {
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(encryptedEmail.iv, "base64url"));
  decipher.setAuthTag(Buffer.from(encryptedEmail.tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedEmail.ciphertext, "base64url")),
    decipher.final()
  ]).toString("utf8");
}

function hashPassword(password, salt) {
  return scrypt(password, salt, PASSWORD_HASH_LENGTH, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
  });
}

function createAuthError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}
