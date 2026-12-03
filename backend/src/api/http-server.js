import { Buffer } from "node:buffer";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { createTravelApp } from "../app/bootstrap.js";
import { API_ERROR_CODES, errorResponse } from "./contracts.js";

const root = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const contentTypes = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".sql": "application/sql",
  ".wasm": "application/wasm"
};
const SESSION_COOKIE = "travelbuddy_session";
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const MAX_BODY_BYTES = 16 * 1024;

export function createTravelBuddyServer(authStore, travelApp = createTravelApp()) {
  if (!authStore) throw new Error("An authentication store is required.");
  return createServer((request, response) => {
    void handleRequest(request, response, authStore, travelApp);
  });
}

async function handleRequest(request, response, authStore, travelApp) {
  try {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname.startsWith("/api/attractions/")) {
      await handleAttractionRequest(request, response, url.pathname, travelApp);
    } else if (url.pathname.startsWith("/api/auth/")) {
      await handleAuthRequest(request, response, url.pathname, authStore);
    } else {
      await serveStaticFile(request, response, url.pathname);
    }
  } catch (error) {
    process.stderr.write(`Request failed: ${error.stack || error.message}\n`);
    if (response.headersSent) {
      response.destroy();
    } else {
      sendJson(response, 500, { error: "The request could not be completed." });
    }
  }
}

async function handleAttractionRequest(request, response, pathname, travelApp) {
  if (pathname !== "/api/attractions/search") {
    sendJson(response, 404, { error: "Not found." });
    return;
  }
  if (request.method !== "POST") {
    sendJson(response, 405, { error: "Method not allowed." }, { Allow: "POST" });
    return;
  }

  try {
    const search = await travelApp.search(await readJsonBody(request));
    sendJson(response, 200, search);
  } catch (error) {
    const statusCode = Number.isInteger(error.statusCode)
      ? error.statusCode
      : error.code === API_ERROR_CODES.INVALID_INPUT ? 400 : 502;
    if (statusCode >= 500) {
      process.stderr.write(`Attraction search failed: ${error.stack || error.message}\n`);
    }
    const code = error.code === API_ERROR_CODES.INVALID_INPUT || statusCode < 500
      ? API_ERROR_CODES.INVALID_INPUT
      : API_ERROR_CODES.SOURCE_UNAVAILABLE;
    sendJson(response, statusCode, errorResponse(code, error.message, []));
  }
}

async function handleAuthRequest(request, response, pathname, authStore) {
  try {
    if (pathname === "/api/auth/me" && request.method === "GET") {
      const user = authStore.getSession(readSessionToken(request));
      if (!user) {
        sendJson(response, 200, { user: null });
        return;
      }
      sendJson(response, 200, { user });
      return;
    }

    if (pathname === "/api/auth/logout" && request.method === "POST") {
      const token = readSessionToken(request);
      authStore.deleteSession(token);
      sendJson(response, 200, { ok: true }, { "Set-Cookie": expiredSessionCookie() });
      return;
    }

    if (pathname === "/api/auth/profile") {
      if (request.method !== "PATCH") {
        sendJson(response, 405, { error: "Method not allowed." }, { Allow: "PATCH" });
        return;
      }
      const currentUser = authStore.getSession(readSessionToken(request));
      if (!currentUser) throw createHttpError(401, "Authentication is required.");
      const body = await readJsonBody(request);
      const user = await authStore.updateProfile(currentUser.id, body.fullName);
      sendJson(response, 200, { user });
      return;
    }

    if (pathname !== "/api/auth/register" && pathname !== "/api/auth/login") {
      sendJson(response, 404, { error: "Not found." });
      return;
    }
    if (request.method !== "POST") {
      sendJson(response, 405, { error: "Method not allowed." }, { Allow: "POST" });
      return;
    }

    const body = await readJsonBody(request);
    const user = pathname === "/api/auth/register"
      ? await authStore.register(body.email, body.password, body.fullName)
      : await authStore.login(body.email, body.password);
    const token = authStore.createSession(user.id);
    sendJson(
      response,
      pathname === "/api/auth/register" ? 201 : 200,
      { user },
      { "Set-Cookie": sessionCookie(token) }
    );
  } catch (error) {
    const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    if (statusCode >= 500) {
      process.stderr.write(`Authentication request failed: ${error.stack || error.message}\n`);
    }
    sendJson(response, statusCode, {
      error: statusCode >= 500 ? "The authentication request could not be completed." : error.message
    });
  }
}

async function readJsonBody(request) {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    throw createHttpError(415, "Send account details as JSON.");
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw createHttpError(413, "Request body is too large.");
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw createHttpError(400, "Request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw createHttpError(400, "Request body must be a JSON object.");
  }
  return body;
}

function readSessionToken(request) {
  const cookies = request.headers.cookie || "";
  const cookie = cookies.split(";").map(value => value.trim())
    .find(value => value.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(SESSION_COOKIE.length + 1);
  return token && /^[A-Za-z0-9_-]+$/.test(token) ? token : null;
}

function sessionCookie(token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`;
}

function expiredSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function sendJson(response, statusCode, body, headers = {}) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers
  });
  response.end(JSON.stringify(body));
}

async function serveStaticFile(request, response, pathname) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = resolve(root, `.${requestedPath}`);
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(body);
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "EISDIR") throw error;
    response.writeHead(404);
    response.end("Not found");
  }
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}
