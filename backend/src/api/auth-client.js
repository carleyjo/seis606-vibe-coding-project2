async function request(path, method, data) {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined
  });
  const result = await readResponse(response);
  if (!response.ok) throw new Error(result.error || "Authentication request failed.");
  return result;
}

async function readResponse(response) {
  try {
    return await response.json();
  } catch {
    throw new Error("The authentication server returned an invalid response.");
  }
}

export async function getCurrentUser() {
  const response = await fetch("/api/auth/me", {
    credentials: "same-origin",
    cache: "no-store"
  });
  const result = await readResponse(response);
  if (!response.ok) throw new Error(result.error || "Could not check the current account.");
  return result.user || null;
}

export async function login(email, password) {
  const result = await request("/api/auth/login", "POST", { email, password });
  return result.user;
}

export async function register(email, password, fullName) {
  const result = await request("/api/auth/register", "POST", { email, password, fullName });
  return result.user;
}

export async function logout() {
  await request("/api/auth/logout", "POST");
}
