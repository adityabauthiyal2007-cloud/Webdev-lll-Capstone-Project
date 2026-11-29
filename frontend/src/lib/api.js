const SESSION_KEY = "societyhub-session";

function readSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null; }
  catch { return null; }
}

export function saveSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent("societyhub:session", { detail: session }));
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent("societyhub:session", { detail: null }));
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.msg || "The request could not be completed.");
    error.status = response.status;
    error.details = data.details;
    throw error;
  }
  return data;
}

export async function api(path, options = {}) {
  const { method = "GET", body, auth = true, retry = true } = options;
  const current = readSession();
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && current?.accessToken) headers.Authorization = "Bearer " + current.accessToken;

  const response = await fetch(path, {
    method,
    headers,
    credentials: "include",
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && auth && retry && current?.accessToken && path !== "/api/auth/refresh") {
    try {
      const refreshResponse = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
      const refreshed = await parseResponse(refreshResponse);
      saveSession({ ...current, accessToken: refreshed.accessToken, user: refreshed.user });
      return api(path, { ...options, retry: false });
    } catch (error) {
      clearSession();
      throw error;
    }
  }

  return parseResponse(response);
}

export { SESSION_KEY };
